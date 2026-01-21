"""
PPT Planning模块
用于beta模板的智能布局规划功能

Pipeline:
1. LLM 根据 outline + input 生成初始样式分配
2. 函数校验样式分配是否合规
3. 若不合规，LLM 反思修正（保持对话上下文，不重复传大纲原文）
4. 循环校验直到合规或达到最大轮次
5. 映射样式到提示词，返回结果

兜底方案：
- generate_initial_layout 失败 → 使用默认样式分配
- call_llm_reflection 失败 → 返回原样式继续
- 达到最大轮次 → 使用当前样式
- planning 主函数异常 → 返回空列表，由 ppt.py 使用 default_prompt
"""
import json
import yaml
import logging
import time
import asyncio
from pathlib import Path
from typing import List, Tuple, Dict, Optional, Callable, Any
from collections import Counter
from jinja2 import Template

from app.utils.logger import log_llm_request, log_llm_response

logger = logging.getLogger(__name__)

# ==================== 常量定义 ====================

# 可用样式集合
STYLES = {
    "二栏页",
    "三栏页",
    "四栏页",
    "图表页",
    "表格页",
    "时序演进页"
}

# 样式变体配置：二栏/三栏/四栏各有两种变体，其他样式只有一种
STYLE_VARIANTS: Dict[str, List[str]] = {
    "二栏页": ["二栏页-1", "二栏页-2"],
    "三栏页": ["三栏页-1", "三栏页-2"],
    "四栏页": ["四栏页-1", "四栏页-2"],
    "图表页": ["图表页"],
    "表格页": ["表格页"],
    "时序演进页": ["时序演进页"]
}

# 样式提示词缓存
_style_prompts_cache: Optional[Dict[str, str]] = None
_fallback_prompt_cache: Optional[str] = None


# ==================== 样式提示词管理 ====================

def get_style_prompts_from_yaml() -> Dict[str, str]:
    """
    从 ppt.yaml 读取样式提示词
    
    Returns:
        Dict[str, str]: 样式变体名 -> 提示词的映射
    """
    global _style_prompts_cache
    
    if _style_prompts_cache is not None:
        return _style_prompts_cache
    
    try:
        yaml_path = Path(__file__).resolve().parent / "prompts" / "templates" / "beta" / "ppt.yaml"
        config = yaml.safe_load(yaml_path.read_text(encoding="utf-8"))
        prompts: Dict[str, str] = config.get("style_prompts", {})
        _style_prompts_cache = prompts
        logger.info(f"[PLANNING] 从 ppt.yaml 加载了 {len(prompts)} 个样式提示词")
        return prompts
    except Exception as e:
        logger.error(f"[PLANNING] 读取样式提示词失败: {str(e)}", exc_info=True)
        return {}


def get_default_prompt_from_yaml() -> str:
    """从 ppt.yaml 读取默认提示词"""
    try:
        yaml_path = Path(__file__).resolve().parent / "prompts" / "templates" / "beta" / "ppt.yaml"
        config = yaml.safe_load(yaml_path.read_text(encoding="utf-8"))
        return config.get("default_prompt", "")
    except Exception as e:
        logger.error(f"[PLANNING] 读取默认提示词失败: {str(e)}", exc_info=True)
        return ""


def assign_style_prompts(layout: List[str]) -> List[str]:
    """
    根据样式列表分配提示词（交替分配变体）
    
    规则：
    - 二栏页/三栏页/四栏页 有两种变体，交替使用
    - 其他样式只有一种变体
    
    示例：
    - 输入: ["二栏页", "三栏页", "二栏页", "图表页", "二栏页"]
    - 输出: [二栏页-1提示词, 三栏页-1提示词, 二栏页-2提示词, 图表页提示词, 二栏页-1提示词]
    
    Args:
        layout: 样式名称列表
    
    Returns:
        List[str]: 对应的提示词列表
    """
    style_prompts = get_style_prompts_from_yaml()
    default_prompt = get_default_prompt_from_yaml()
    
    # 记录每种样式的使用次数（用于交替分配变体）
    style_count: Dict[str, int] = {}
    prompts: List[str] = []
    
    for style in layout:
        # 获取当前样式的使用次数
        count = style_count.get(style, 0)
        
        # 获取该样式的变体列表
        variants = STYLE_VARIANTS.get(style, [style])
        
        # 交替选择变体
        variant_key = variants[count % len(variants)]
        
        # 获取对应的提示词
        prompt = style_prompts.get(variant_key, default_prompt)
        prompts.append(prompt)
        
        # 更新使用次数
        style_count[style] = count + 1
    
    return prompts


def get_fallback_prompt() -> str:
    """
    生成兜底提示词（当 planning 失败时使用）
    
    组成：
    1. ppt.yaml 的 system 基础规范
    2. ppt.yaml 的图标/图表/图片使用规范
    3. planning.yaml 的 system（样式选择指导）
    4. ppt.yaml 的所有 style_prompts（各样式的具体布局规则）
    
    Returns:
        str: 完整的兜底提示词
    """
    global _fallback_prompt_cache
    
    if _fallback_prompt_cache is not None:
        return _fallback_prompt_cache
    
    try:
        # 1. 读取 ppt.yaml 配置
        yaml_path = Path(__file__).resolve().parent / "prompts" / "templates" / "beta" / "ppt.yaml"
        config = yaml.safe_load(yaml_path.read_text(encoding="utf-8"))
        
        # 基础规范
        ppt_system = config.get("system", "")
        
        # 2. 读取 ppt.yaml 的所有样式提示词
        style_prompts = get_style_prompts_from_yaml()
        all_style_prompts = "\n\n".join([
            f"### {key}\n{value}" 
            for key, value in style_prompts.items()
        ])
        
        # 3. 合并部分 planning.yaml 的 system（样式选择指导），组合完整的兜底提示词
        _fallback_prompt_cache = f"""{ppt_system}

## 布局选择指导
  ## 可用样式（共6种）
  | 样式名称 | 适用场景 |
  |---------|---------|
  | 二栏页 | 对比分析、两类并列内容、优缺点对比 |
  | 三栏页 | 三个并列要点、三阶段流程、三方面特点 |
  | 四栏页 | 四个简短要点、矩阵展示、SWOT分析 |
  | 图表页 | 数据可视化、趋势分析、占比展示、统计图表 |
  | 表格页 | 结构化数据对比、参数清单、规格对照 |
  | 时序演进页 | 时间线、发展阶段、里程碑、演进过程 |

  ## 分配规则（必须严格遵守）
  1. 每种样式最多使用 3 次
  2. 当总页数 ≥ 8 时，每种样式至少使用 1 次
  3. 样式使用次数的最大值与最小值之差不超过 2（保持均衡）
  4. 避免连续 3 页使用相同样式（保持多样性）

## 各样式布局规范
{all_style_prompts}
"""
        logger.info(f"[PLANNING] 生成兜底提示词成功，长度: {len(_fallback_prompt_cache)}")
        return _fallback_prompt_cache
        
    except Exception as e:
        logger.error(f"[PLANNING] 生成兜底提示词失败: {str(e)}", exc_info=True)
        return get_default_prompt_from_yaml()

# Planning 支持的模型列表
PLANNING_SUPPORTED_MODELS = [
    "Pro/deepseek-ai/DeepSeek-V3.2-Exp",
    "Pro/deepseek-ai/DeepSeek-V3.1-Terminus",
    "DeepSeek-V3", "DeepSeek-R1", "qwen3_coder", "Qwen3-235B_sort1"
]
# DEFAULT_PLANNING_MODEL = "Pro/deepseek-ai/DeepSeek-V3.2-Exp"
DEFAULT_PLANNING_MODEL = "Qwen3-235B_sort1"


# ==================== 模型选择 ====================

def select_model(model: str) -> str:
    """
    选择 planning 使用的模型
    
    规则：
    - 如果传入模型是 deepseek 或 qwen3-235b（不区分大小写），使用该模型
    - 其他情况默认使用 Qwen3-235B_sort1
    """
    model_lower = model.lower()
    
    if "deepseek" in model_lower:
        return "Pro/deepseek-ai/DeepSeek-V3.2-Exp"
    elif "qwen3-235" in model_lower:
        return "Qwen3-235B_sort1"
    else:
        logger.info(f"[PLANNING] 模型 {model} 不在支持列表，使用默认模型 {DEFAULT_PLANNING_MODEL}")
        return DEFAULT_PLANNING_MODEL


# ==================== 文件读取 ====================

def read_inputs(session_dir: str) -> Tuple[dict, str]:
    """
    读取 outline.json 和 input.txt
    
    Returns:
        Tuple[dict, str]: (大纲字典, 输入文本)
    """
    session_path = Path(session_dir)
    
    # 读取大纲
    outline_path = session_path / "outline.json"
    outline = {}
    if outline_path.exists():
        outline = json.loads(outline_path.read_text(encoding="utf-8"))
    else:
        logger.warning(f"[PLANNING] outline.json 不存在: {outline_path}")
    
    # 读取输入文本
    input_path = session_path / "input.txt"
    input_text = ""
    if input_path.exists():
        input_text = input_path.read_text(encoding="utf-8")
    else:
        logger.warning(f"[PLANNING] input.txt 不存在: {input_path}")
    
    return outline, input_text


# ==================== 提示词获取 ====================

def get_planning_prompt(prompt_type: str) -> str:
    """
    从 planning.yaml 读取提示词
    
    Args:
        prompt_type: 提示词类型 (system / reflection / user_initial)
    
    Returns:
        str: 提示词内容
    """
    prompt_path = Path(__file__).resolve().parent / "prompts" / "planning.yaml"
    
    try:
        prompts = yaml.safe_load(prompt_path.read_text(encoding="utf-8"))
        return prompts.get(prompt_type, "")
    except Exception as e:
        logger.error(f"[PLANNING] 读取 planning.yaml 失败: {str(e)}", exc_info=True)
        return ""


# ==================== 大纲摘要生成 ====================

def generate_outline_summary(outline: dict) -> str:
    """
    生成大纲摘要，用于反思修正时的上下文
    """
    pages = outline.get("pages", [])
    title = outline.get("title", "未知标题")
    
    summary_lines = [f"PPT标题: {title}", f"总页数: {len(pages)}", ""]
    
    for i, page in enumerate(pages):
        if isinstance(page, dict):
            page_title = page.get("title", f"第{i+1}页")
            summary_lines.append(f"第{i+1}页: {page_title}")
        else:
            # page 可能是字符串
            summary_lines.append(f"第{i+1}页: {str(page)[:50]}...")
    
    return "\n".join(summary_lines)


# ==================== 响应解析 ====================

def parse_layout_response(response: str, expected_count: int) -> List[str]:
    """
    解析 LLM 响应，提取样式列表
    
    Args:
        response: LLM 返回的文本
        expected_count: 期望的样式数量（页数）
    
    Returns:
        List[str]: 样式列表，若解析失败返回默认列表
    """
    # 清理响应文本
    lines = response.strip().split("\n")
    
    # 过滤有效行（必须是已知样式）
    layout = []
    for line in lines:
        line = line.strip()
        # 移除可能的序号前缀，如 "1. "、"- " 等
        for prefix in ["1.", "2.", "3.", "4.", "5.", "6.", "7.", "8.", "9.", "10.", "- ", "* "]:
            if line.startswith(prefix):
                line = line[len(prefix):].strip()
                break
        
        if line in STYLES:
            layout.append(line)
    
    # 检查数量是否匹配
    if len(layout) == expected_count:
        return layout
    
    logger.warning(f"[PLANNING] 解析结果数量不匹配: 期望 {expected_count}，实际 {len(layout)}")
    
    # 尝试修复：截断或补齐
    if len(layout) > expected_count:
        return layout[:expected_count]
    elif len(layout) > 0:
        # 用最后一个样式补齐（避免连续相同，轮换使用）
        styles_list = list(STYLES)
        while len(layout) < expected_count:
            # 选择一个与最后一个不同的样式
            for style in styles_list:
                if style != layout[-1]:
                    layout.append(style)
                    break
            else:
                layout.append(styles_list[0])
        return layout
    else:
        # 完全解析失败，返回默认分配
        logger.warning(f"[PLANNING] 解析完全失败，使用默认分配")
        return generate_default_layout(expected_count)


def generate_default_layout(count: int) -> List[str]:
    """
    生成默认样式分配（兜底方案）
    尽量均匀分配各种样式
    """
    styles_list = list(STYLES)
    layout = []
    for i in range(count):
        layout.append(styles_list[i % len(styles_list)])
    return layout


# ==================== LLM 调用 ====================

async def generate_initial_layout(
    outline: dict, 
    input_text: str, 
    model: str,
    create_openai_client: Callable,
    session_dir: str = ""
) -> Tuple[List[str], List[dict], str]:
    """
    第一步：LLM 生成初始样式分配
    
    Args:
        outline: PPT 大纲
        input_text: 输入文本
        model: 使用的模型
        create_openai_client: 创建 OpenAI 客户端的函数
        session_dir: 会话目录（用于日志追踪）
    
    Returns:
        Tuple[List[str], List[dict], str]: 
            - 初始样式列表
            - 消息历史（用于后续反思时保持上下文）
            - LLM 原始输出（用于反思时追加到消息历史）
    """
    pages = outline.get("pages", [])
    num_pages = len(pages)
    
    if num_pages == 0:
        logger.warning("[PLANNING] 大纲页数为0，返回空列表")
        return [], [], ""
    
    sid = session_dir.split("/")[-1] if session_dir else "unknown"
    session_id = f"planning_initial_{sid}"
    request_id = f"planning_initial_{sid}_{int(time.time() * 1000)}"
    
    # 获取提示词
    system_prompt = get_planning_prompt("system")
    user_template = get_planning_prompt("user_initial")
    
    # 渲染用户提示词
    user_prompt = Template(user_template).render(
        outline=json.dumps(outline, ensure_ascii=False, indent=2),
        content=input_text
    )
    
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt}
    ]
    
    max_retries = 3
    
    for attempt in range(max_retries):
        llm_start_time = time.time()
        finish_reason = "unknown"
        
        try:
            if attempt > 0:
                logger.warning(f"[PLANNING][SID:{sid}] 重试生成初始样式分配（第 {attempt + 1} 次）")
            
            # 记录请求日志（异步，不阻塞）
            asyncio.create_task(log_llm_request(
                model=model,
                messages=messages,
                session_id=session_id,
                request_id=request_id,
                temperature=0.3,
                # max_tokens=1024,
                stream=False
            ))
            
            client = create_openai_client(model)
            
            logger.info(f"[PLANNING][SID:{sid}] 调用 LLM 生成初始样式分配，模型: {model}，页数: {num_pages}")
            
            response = await client.chat.completions.create(
                model=model,
                messages=messages,
                temperature=0.3,
                stream=False,
                # max_tokens=1024
            )
            
            content = response.choices[0].message.content or ""
            finish_reason = response.choices[0].finish_reason or "stop"
            
            # 记录响应日志（异步，不阻塞）
            llm_duration = (time.time() - llm_start_time) * 1000
            asyncio.create_task(log_llm_response(
                response=content,
                duration_ms=llm_duration,
                session_id=session_id,
                request_id=request_id,
                finish_reason=finish_reason,
                is_stream=False
            ))
            
            logger.info(f"[PLANNING][SID:{sid}] LLM 返回初始样式分配，耗时 {llm_duration:.2f}ms:\n{content}")
            
            layout = parse_layout_response(content, num_pages)
            return layout, messages, content
            
        except Exception as e:
            llm_duration = (time.time() - llm_start_time) * 1000
            
            # 记录错误日志
            asyncio.create_task(log_llm_response(
                response=f"ERROR: {str(e)}",
                duration_ms=llm_duration,
                session_id=session_id,
                request_id=request_id,
                finish_reason="error",
                is_stream=False
            ))
            
            if attempt < max_retries - 1:
                logger.warning(f"[PLANNING][SID:{sid}] 生成初始样式分配失败（第 {attempt + 1} 次），准备重试: {str(e)}")
                await asyncio.sleep(1)
                continue
            else:
                logger.error(f"[PLANNING][SID:{sid}] 生成初始样式分配失败（尝试 {max_retries} 次后放弃）: {str(e)}", exc_info=True)
                # 兜底：返回默认布局，消息历史为空
                return generate_default_layout(num_pages), [], ""
    
    # 兜底
    return generate_default_layout(num_pages), [], ""


async def call_llm_reflection(
    messages_history: List[dict],
    last_assistant_content: str,
    layout: List[str],
    check_result: dict,
    model: str,
    create_openai_client: Callable,
    session_dir: str = "",
    round_idx: int = 0
) -> Tuple[List[str], List[dict], str]:
    """
    第三步：LLM 反思修正（保持对话上下文）
    
    在原有对话基础上继续，不重复传大纲和原文，只追加：
    1. 上一轮 LLM 的样式输出（assistant）
    2. 简洁的反思提示（user）
    
    Args:
        messages_history: 之前的消息历史（包含 system + 初始 user）
        last_assistant_content: 上一轮 LLM 的原始输出
        layout: 当前样式分配
        check_result: 校验结果
        model: 使用的模型
        create_openai_client: 创建 OpenAI 客户端的函数
        session_dir: 会话目录（用于日志追踪）
        round_idx: 当前轮次索引
    
    Returns:
        Tuple[List[str], List[dict], str]:
            - 修正后的样式列表
            - 更新后的消息历史
            - LLM 原始输出
    """
    num_pages = len(layout)
    
    sid = session_dir.split("/")[-1] if session_dir else "unknown"
    session_id = f"planning_reflection_{sid}"
    request_id = f"planning_reflection_{sid}_round{round_idx}_{int(time.time() * 1000)}"
    
    # 构建简洁的反思提示（不重复大纲和原文）
    layout_list = "\n".join([f"第{i+1}页: {style}" for i, style in enumerate(layout)])
    
    # 提取关键问题信息
    hard_violations = check_result.get('hard_violations', [])
    soft_warnings = check_result.get('soft_warnings', [])
    
    reflection_prompt = f"""你的样式分配存在以下问题，请修正：

## 当前分配
{layout_list}

## 必须修正的问题
{chr(10).join(f'- {v}' for v in hard_violations) if hard_violations else '无'}

## 建议修正的问题
{chr(10).join(f'- {w}' for w in soft_warnings) if soft_warnings else '无'}

请输出修正后的完整样式分配，每行一个样式名，行数必须为 {num_pages}。"""

    # 在原有消息历史基础上追加
    messages = messages_history.copy()
    messages.append({"role": "assistant", "content": last_assistant_content})
    messages.append({"role": "user", "content": reflection_prompt})
    
    max_retries = 3
    
    for attempt in range(max_retries):
        llm_start_time = time.time()
        finish_reason = "unknown"
        
        try:
            if attempt > 0:
                logger.warning(f"[PLANNING][SID:{sid}] 重试反思修正（第 {attempt + 1} 次）- Round {round_idx}")
            
            # 记录请求日志（异步，不阻塞）
            asyncio.create_task(log_llm_request(
                model=model,
                messages=messages,
                session_id=session_id,
                request_id=request_id,
                temperature=0.3,
                # max_tokens=1024,
                stream=False
            ))
            
            client = create_openai_client(model)
            
            logger.info(f"[PLANNING][SID:{sid}] 调用 LLM 进行反思修正（保持上下文），模型: {model}, Round: {round_idx}")
            logger.info(f"[PLANNING][SID:{sid}] 校验问题: hard={hard_violations}, soft={soft_warnings}")
            
            response = await client.chat.completions.create(
                model=model,
                messages=messages,
                temperature=0.3,
                stream=False,
                # max_tokens=1024
            )
            
            content = response.choices[0].message.content or ""
            finish_reason = response.choices[0].finish_reason or "stop"
            
            # 记录响应日志（异步，不阻塞）
            llm_duration = (time.time() - llm_start_time) * 1000
            asyncio.create_task(log_llm_response(
                response=content,
                duration_ms=llm_duration,
                session_id=session_id,
                request_id=request_id,
                finish_reason=finish_reason,
                is_stream=False
            ))
            
            logger.info(f"[PLANNING][SID:{sid}] LLM 返回修正结果，耗时 {llm_duration:.2f}ms:\n{content}")
            
            new_layout = parse_layout_response(content, num_pages)
            return new_layout, messages, content
            
        except Exception as e:
            llm_duration = (time.time() - llm_start_time) * 1000
            
            # 记录错误日志
            asyncio.create_task(log_llm_response(
                response=f"ERROR: {str(e)}",
                duration_ms=llm_duration,
                session_id=session_id,
                request_id=request_id,
                finish_reason="error",
                is_stream=False
            ))
            
            if attempt < max_retries - 1:
                logger.warning(f"[PLANNING][SID:{sid}] 反思修正失败（第 {attempt + 1} 次）- Round {round_idx}，准备重试: {str(e)}")
                await asyncio.sleep(1)
                continue
            else:
                logger.error(f"[PLANNING][SID:{sid}] 反思修正失败（尝试 {max_retries} 次后放弃）- Round {round_idx}: {str(e)}", exc_info=True)
                # 兜底：返回原样式，保持消息历史不变
                return layout, messages_history, last_assistant_content
    
    # 兜底
    return layout, messages_history, last_assistant_content


# ==================== 校验函数 ====================

def check_layout_rules(layout_sequence: List[str]) -> dict:
    """
    校验样式分配是否合规
    
    Args:
        layout_sequence: 样式序列列表
        示例: ["三栏页", "时序演进页", "二栏页", "表格页", ...]
    
    Returns:
        dict: 校验结果，包含:
            - total_pages: 总页数
            - style_count: 各样式使用次数
            - hard_violations: 严重问题列表（必须修正）
            - soft_warnings: 轻微问题列表（建议修正）
            - is_valid: 是否通过校验
    """
    N = len(layout_sequence)
    count = Counter(layout_sequence)

    C_max = max(count.values()) if count else 0
    C_min = min(count.get(s, 0) for s in STYLES)

    violations = []

    # 规则 1：单样式上限（每种样式最多使用3次）
    for s, c in count.items():
        if c > 3:
            violations.append(
                f"样式「{s}」使用次数 {c} 超过上限 3"
            )

    # 规则 2：最小使用约束（页数≥8时，每种样式至少使用1次）
    if N >= len(STYLES) + 2:  # N ≥ 8
        for s in STYLES:
            if count.get(s, 0) == 0:
                violations.append(
                    f"页数为 {N}，但样式「{s}」未被使用"
                )

    # 规则 3：样式分布平衡（最大与最小次数之差不超过2）
    if C_max - C_min > 2:
        violations.append(
            f"样式分布不平衡：最大次数 {C_max}，最小次数 {C_min}，差值超过 2"
        )

    # 规则 4：连续样式（软约束，避免连续3页相同）
    consecutive = []
    current = 1
    for i in range(1, N):
        if layout_sequence[i] == layout_sequence[i - 1]:
            current += 1
            if current >= 3:
                consecutive.append(
                    f"样式「{layout_sequence[i]}」在第{i-current+2}-{i+1}页连续出现 {current} 次"
                )
        else:
            current = 1

    result = {
        "total_pages": N,
        "style_count": dict(count),
        "C_max": C_max,
        "C_min": C_min,
        "C_max_minus_C_min": C_max - C_min,
        "hard_violations": violations,
        "soft_warnings": consecutive,
        "is_valid": len(violations) == 0
    }

    return result


# ==================== 优化循环 ====================

async def optimize_layout_pipeline(
    initial_layout: List[str],
    messages_history: List[dict],
    last_assistant_content: str,
    model: str,
    create_openai_client: Callable,
    session_dir: str = "",
    max_rounds: int = 3
) -> dict:
    """
    优化循环：校验 -> 反思修正 -> 再校验（保持对话上下文）
    
    Args:
        initial_layout: 初始样式分配
        messages_history: 初始消息历史
        last_assistant_content: 初始 LLM 输出
        model: 使用的模型
        create_openai_client: 创建 OpenAI 客户端的函数
        session_dir: 会话目录（用于日志追踪）
        max_rounds: 最大循环轮次
    
    Returns:
        dict: 包含 final_layout, status, rounds
    """
    layout = initial_layout
    messages = messages_history
    assistant_content = last_assistant_content

    for round_idx in range(max_rounds):
        # 校验当前分配
        result = check_layout_rules(layout)
        
        logger.info(f"[PLANNING] 第 {round_idx + 1} 轮校验: is_valid={result['is_valid']}, "
                   f"hard_violations={len(result['hard_violations'])}, "
                   f"soft_warnings={len(result['soft_warnings'])}")

        # 如果通过校验且无软警告，结束循环
        if result["is_valid"] and not result["soft_warnings"]:
            logger.info(f"[PLANNING] 样式分配通过校验，共 {round_idx + 1} 轮")
            return {
                "final_layout": layout,
                "status": "valid",
                "rounds": round_idx + 1
            }
        
        # 如果只剩软警告且已经尝试过，也接受
        if result["is_valid"] and round_idx > 0:
            logger.info(f"[PLANNING] 样式分配通过硬性校验（仍有软警告），共 {round_idx + 1} 轮")
            return {
                "final_layout": layout,
                "status": "valid_with_warnings",
                "rounds": round_idx + 1
            }

        # 如果没有消息历史（初始生成失败时），直接返回当前布局
        if not messages:
            logger.warning(f"[PLANNING] 无消息历史，跳过反思，使用当前布局")
            return {
                "final_layout": layout,
                "status": "no_context",
                "rounds": round_idx + 1
            }

        # 调用 LLM 进行反思修正（保持上下文）
        layout, messages, assistant_content = await call_llm_reflection(
            messages_history=messages,
            last_assistant_content=assistant_content,
            layout=layout,
            check_result=result,
            model=model,
            create_openai_client=create_openai_client,
            session_dir=session_dir,
            round_idx=round_idx
        )

    # 达到最大轮次
    final_result = check_layout_rules(layout)
    logger.warning(f"[PLANNING] 达到最大轮次 {max_rounds}，is_valid={final_result['is_valid']}")
    
    return {
        "final_layout": layout,
        "status": "max_rounds_reached",
        "rounds": max_rounds,
        "final_check": final_result
    }


# ==================== 主函数 ====================

async def planning(session_dir: str, model: str, create_openai_client: Callable) -> List[str]:
    """
    Planning 主函数：为每页 PPT 生成样式提示词
    
    Pipeline:
    1. 读取 outline.json 和 input.txt
    2. LLM 生成初始样式分配
    3. 优化循环（校验 + 反思修正，保持对话上下文）
    4. 映射样式到提示词
    
    兜底方案：
    - 任何异常都返回空列表 []
    - 由调用方 ppt.py 检测空列表并使用 default_prompt
    
    Args:
        session_dir: 会话目录路径
        model: 使用的模型名称
        create_openai_client: 创建 OpenAI 客户端的函数（由调用方传入，适配不同环境）
    
    Returns:
        List[str]: 每页对应的样式提示词列表，失败时返回空列表
    """
    sid = session_dir.split("/")[-1]
    
    try:
        logger.info(f"[PLANNING][SID:{sid}] 开始 Planning 阶段")
        
        # 1. 选择模型
        planning_model = select_model(model)
        logger.info(f"[PLANNING][SID:{sid}] 选择模型: {planning_model}")
        
        # 2. 读取输入文件
        outline, input_text = read_inputs(session_dir)
        
        pages = outline.get("pages", [])
        num_pages = len(pages)
        
        if num_pages == 0:
            logger.warning(f"[PLANNING][SID:{sid}] 大纲页数为0，返回空列表")
            return []
        
        logger.info(f"[PLANNING][SID:{sid}] 大纲页数: {num_pages}")
        
        # 3. LLM 生成初始样式分配（返回布局 + 消息历史 + 原始输出）
        initial_layout, messages_history, assistant_content = await generate_initial_layout(
            outline=outline, 
            input_text=input_text, 
            model=planning_model,
            create_openai_client=create_openai_client,
            session_dir=session_dir
        )
        logger.info(f"[PLANNING][SID:{sid}] 初始样式分配: {initial_layout}")
        
        # 4. 优化循环（保持对话上下文）
        result = await optimize_layout_pipeline(
            initial_layout=initial_layout,
            messages_history=messages_history,
            last_assistant_content=assistant_content,
            model=planning_model,
            create_openai_client=create_openai_client,
            session_dir=session_dir,
            max_rounds=3
        )
        
        final_layout = result["final_layout"]
        logger.info(f"[PLANNING][SID:{sid}] 最终样式分配: {final_layout}, status={result['status']}, rounds={result['rounds']}")
        
        # 5. 映射样式到提示词（交替分配变体）
        prompts = assign_style_prompts(final_layout)
        
        logger.info(f"[PLANNING][SID:{sid}] Planning 阶段完成，生成 {len(prompts)} 条提示词")
        return prompts
        
    except Exception as e:
        logger.error(f"[PLANNING][SID:{sid}] Planning 阶段出错: {str(e)}, 返回空列表由调用方兜底", exc_info=True)
        return []
