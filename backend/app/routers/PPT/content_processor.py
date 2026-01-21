"""
HTML 后处理模块
处理生成的 PPT 页面 HTML 中的图标、图片、图表

功能：
1. process_icons: 检测并填充图标（LLM 批量选择）
2. process_images: 检测并填充图片（LLM 匹配 + 图像生成）
3. process_charts: 检测图表并生成 ECharts 代码
"""
import re
import json
import logging
import shutil
import time
import asyncio
from pathlib import Path
from typing import Dict, List, Tuple, Optional, Any

import yaml
from jinja2 import Template
from openai import AsyncOpenAI

from .icon_index import validate_icon, DEFAULT_ICON
from .image_gen import generate_image
from ..juzhi_llm_api import create_openai_client
from app.utils.logger import log_llm_request, log_llm_response

logger = logging.getLogger(__name__)

# 占位图路径
PLACEHOLDER_IMAGE = "/app/backend/app/routers/PPT/prompts/templates/beta/mock.png"


# ==================== 主函数 ====================

async def search_gen(
    page_html: str,
    session_dir: str,
    img_desc: Dict[str, str],
    model: str
) -> str:
    """
    处理页面 HTML 中的图标、图片、图表
    
    Pipeline:
    1. 图标检索：检测 -icon 容器，LLM 批量选择 Lucide 图标
    2. 图片处理：检测 -img 容器，LLM 匹配或生成图片
    3. 图表生成：检测 -chart 容器，生成 ECharts 代码
    
    Args:
        page_html: 原始 HTML 内容
        session_dir: 会话目录路径
        img_desc: 图片描述字典 {filename: description}
        model: 使用的模型名称
    
    Returns:
        str: 处理后的 HTML 内容
    """
    sid = session_dir.split("/")[-1] if session_dir else "unknown"
    
    try:
        # 1. 图标处理（LLM 批量选择）
        page_html, icon_count = await process_icons(page_html, model, session_dir)
        if icon_count > 0:
            logger.info(f"[CONTENT-PROCESSOR][SID:{sid}] 处理了 {icon_count} 个图标")
        
        # 2. 图片处理（LLM 匹配 + 生成）
        page_html, img_count = await process_images(page_html, session_dir, img_desc, model)
        if img_count > 0:
            logger.info(f"[CONTENT-PROCESSOR][SID:{sid}] 处理了 {img_count} 个图片")
        
        # 3. 图表处理
        page_html, chart_count = await process_charts(page_html, session_dir, model)
        if chart_count > 0:
            logger.info(f"[CONTENT-PROCESSOR][SID:{sid}] 处理了 {chart_count} 个图表")
        
        return page_html
        
    except Exception as e:
        logger.error(f"[CONTENT-PROCESSOR][SID:{sid}] 处理出错: {str(e)}", exc_info=True)
        return page_html  # 出错时返回原始 HTML


# ==================== 提示词加载 ====================

def _load_prompt(prompt_name: str) -> str:
    """从 ppt.yaml 加载提示词"""
    try:
        yaml_path = Path(__file__).resolve().parent / "prompts" / "templates" / "beta" / "ppt.yaml"
        config = yaml.safe_load(yaml_path.read_text(encoding="utf-8"))
        return config.get(prompt_name, "")
    except Exception as e:
        logger.error(f"[CONTENT-PROCESSOR] 加载提示词 {prompt_name} 失败: {str(e)}")
        return ""


# ==================== LLM 调用 ====================

async def _call_llm(
    prompt: str, 
    model: str,
    session_dir: str = "",
    request_context: str = "content-processor"
) -> str:
    """
    调用 LLM（带重试、日志追踪）
    
    Args:
        prompt: 提示词
        model: 模型名称
        session_dir: 会话目录（用于生成 session_id）
        request_context: 请求上下文标识（如 "icon_select", "image_match"）
    
    Returns:
        str: LLM 响应内容
    """
    sid = session_dir.split("/")[-1] if session_dir else "unknown"
    session_id = f"content_processor_{sid}"
    request_id = f"{request_context}_{sid}_{int(time.time() * 1000)}"
    
    max_retries = 3
    
    for attempt in range(max_retries):
        llm_start_time = time.time()
        finish_reason = "unknown"
        
        try:
            if attempt > 0:
                logger.warning(f"[CONTENT-PROCESSOR][SID:{sid}] 重试 LLM 调用（第 {attempt + 1} 次）- {request_context}")
            
            # 记录请求日志（异步，不阻塞）
            messages = [{"role": "user", "content": prompt}]
            asyncio.create_task(log_llm_request(
                model=model,
                messages=messages,
                session_id=session_id,
                request_id=request_id,
                temperature=0.3,
                # max_tokens=2000,
                stream=False
            ))
            
            # 调用 LLM
            client: AsyncOpenAI = create_openai_client(model)
            response = await client.chat.completions.create(
                model=model,
                messages=messages,
                temperature=0.3,
                stream=False,
                # max_tokens=2000
            )
            
            content = response.choices[0].message.content.strip()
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
            
            logger.info(f"[CONTENT-PROCESSOR][SID:{sid}] LLM 调用成功 - {request_context}，耗时 {llm_duration:.2f}ms")
            return content
            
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
                logger.warning(f"[CONTENT-PROCESSOR][SID:{sid}] LLM 调用失败（第 {attempt + 1} 次）- {request_context}，准备重试: {str(e)}")
                await asyncio.sleep(1)  # 短暂延迟
                continue
            else:
                logger.error(f"[CONTENT-PROCESSOR][SID:{sid}] LLM 调用失败（尝试 {max_retries} 次后放弃）- {request_context}: {str(e)}", exc_info=True)
                return ""
    
    return ""


# ==================== 图标处理 ====================

async def process_icons(page_html: str, model: str, session_dir: str = "") -> Tuple[str, int]:
    """
    批量处理 HTML 中的图标占位符
    
    检测模式1: <div class="xxx-icon"><i data-lucide=""></i></div>
    检测模式2: <div class="xxx-icon"><img ...></div> (兼容，也替换为 <i>)
    
    处理：调用 LLM 根据上下文批量选择图标
    
    Args:
        page_html: HTML 内容
        model: 模型名称
        session_dir: 会话目录
    
    Returns:
        Tuple[str, int]: (处理后的HTML, 处理的图标数量)
    """
    # 模式1: <i data-lucide=""> 或 <i class="icon-placeholder" data-lucide="">
    # 支持带或不带 icon-placeholder class 的情况
    pattern1 = r'(<div\s+class="([^"]*-icon[^"]*)"\s*>)\s*<i\s+(?:class="icon-placeholder"\s+)?data-lucide=""\s*>\s*</i>\s*(</div>)'
    # 模式2: <img ...> 在 -icon 容器中（兼容）
    pattern2 = r'(<div\s+class="([^"]*-icon[^"]*)"\s*>)\s*<img[^>]*>\s*(</div>)'
    
    # 合并两种模式，提取所有匹配
    matches1 = list(re.finditer(pattern1, page_html, re.IGNORECASE))
    matches2 = list(re.finditer(pattern2, page_html, re.IGNORECASE))
    
    all_matches = matches1 + matches2
    if not all_matches:
        return page_html, 0
    
    icon_count = len(all_matches)
    logger.info(f"[CONTENT-PROCESSOR] 检测到 {icon_count} 个空图标位置")
    
    # 调用 LLM 批量选择图标
    icon_names = await _llm_select_icons(page_html, icon_count, model, session_dir)
    
    # 如果 LLM 返回数量不匹配，使用默认图标补齐
    while len(icon_names) < icon_count:
        icon_names.append(DEFAULT_ICON)
    
    # 按匹配位置从后往前替换（避免位置偏移）
    # 先按位置排序
    all_matches_sorted = sorted(all_matches, key=lambda m: m.start(), reverse=True)
    
    # 同时需要知道每个 match 对应的 icon_names 索引
    # 由于排序后顺序变了，需要记录原始索引
    match_with_index = [(m, i) for i, m in enumerate(all_matches)]
    match_with_index_sorted = sorted(match_with_index, key=lambda x: x[0].start(), reverse=True)
    
    result = page_html
    for match, original_idx in match_with_index_sorted:
        icon_name = validate_icon(icon_names[original_idx])
        
        # 获取匹配组
        prefix = match.group(1)  # <div class="xxx-icon">
        suffix = match.group(3)  # </div>
        
        replacement = f'{prefix}<i class="icon-placeholder" data-lucide="{icon_name}"></i>{suffix}'
        result = result[:match.start()] + replacement + result[match.end():]
    
    return result, icon_count


async def _llm_select_icons(page_html: str, icon_count: int, model: str, session_dir: str = "") -> List[str]:
    """
    调用 LLM 批量选择图标
    
    Args:
        page_html: 完整页面 HTML
        icon_count: 需要填充的图标数量
        model: 模型名称
        session_dir: 会话目录
    
    Returns:
        List[str]: 图标名列表
    """
    prompt_template = _load_prompt("icon_select_prompt")
    if not prompt_template:
        logger.warning("[CONTENT-PROCESSOR] 图标选择提示词为空，使用默认图标")
        return [DEFAULT_ICON] * icon_count
    
    # 渲染提示词
    template = Template(prompt_template)
    prompt = template.render(
        page_html=page_html,
        icon_count=icon_count
    )
    
    # 调用 LLM
    response = await _call_llm(prompt, model, session_dir, "icon_select")
    
    # 解析响应（每行一个图标名）
    if not response:
        return [DEFAULT_ICON] * icon_count
    
    icon_names = []
    for line in response.strip().split('\n'):
        name = line.strip().lower()
        if name and re.match(r'^[a-z0-9-]+$', name):
            icon_names.append(name)
    
    logger.info(f"[CONTENT-PROCESSOR] LLM 返回图标: {icon_names}")
    return icon_names


# ==================== 图片处理 ====================

async def process_images(
    page_html: str,
    session_dir: str,
    img_desc: Dict[str, str],
    model: str
) -> Tuple[str, int]:
    """
    处理 HTML 中的图片占位符
    
    检测模式: <div class="xxx-img"><img src="" alt="xxx" /></div>
    
    处理逻辑:
    1. 调用 LLM 判断是否有匹配图片
    2. 匹配成功 → 使用 images/{filename}
    3. 无匹配 → 调用图像生成→ 保存到 session_dir/images/{filename}
    
    Args:
        page_html: HTML 内容
        session_dir: 会话目录
        img_desc: 图片描述字典
        model: 模型名称
    
    Returns:
        Tuple[str, int]: (处理后的HTML, 处理的图片数量)
    """
    # 匹配图片容器：class 包含 -img 且 img src 为空
    pattern = r'(<div\s+class="([^"]*-img[^"]*)"\s*>)\s*<img\s+src=""\s+alt="([^"]*)"([^/]*)?/?>\s*(</div>)'
    
    matches = list(re.finditer(pattern, page_html, re.IGNORECASE))
    if not matches:
        return page_html, 0
    
    image_count = len(matches)
    logger.info(f"[CONTENT-PROCESSOR] 检测到 {image_count} 个空图片位置")
    
    # 调用 LLM 判断匹配
    results = await _llm_match_images(page_html, img_desc, image_count, model, session_dir)
    
    # 如果结果数量不匹配，补齐
    while len(results) < image_count:
        results.append({"index": len(results), "match": None, "generate_prompt": "默认图片"})
    
    # 处理每个结果，收集替换信息
    replacements: List[Tuple[int, int, str]] = []  # (start, end, replacement)
    
    for i, match in enumerate(matches):
        result = results[i] if i < len(results) else {"match": None, "generate_prompt": "默认图片"}
        
        prefix = match.group(1)  # <div class="xxx-img">
        class_name = match.group(2)
        alt_text = match.group(3)
        extra_attrs = match.group(4) or ""
        suffix = match.group(5)  # </div>
        
        if result.get("match"):
            # 使用匹配图片
            img_path = f"images/{result['match']}"
            logger.info(f"[CONTENT-PROCESSOR] 图片 {i} 匹配: {result['match']}")
        else:
            # 调用图像生成
            prompt = result.get("generate_prompt", "")
            img_filename = await _generate_image(session_dir, prompt, i)
            img_path = img_filename  # 直接在 session_dir 下
            logger.info(f"[CONTENT-PROCESSOR] 图片 {i} 生成: {img_filename}")
        
        replacement = f'{prefix}<img src="{img_path}" alt="{alt_text}"{extra_attrs}/>{suffix}'
        replacements.append((match.start(), match.end(), replacement))
    
    # 从后往前替换
    result = page_html
    for start, end, replacement in sorted(replacements, key=lambda x: x[0], reverse=True):
        result = result[:start] + replacement + result[end:]
    
    return result, image_count


async def _llm_match_images(
    page_html: str,
    img_desc: Dict[str, str],
    image_count: int,
    model: str,
    session_dir: str = ""
) -> List[Dict[str, Any]]:
    """
    调用 LLM 判断图片匹配
    
    Args:
        page_html: 完整页面 HTML
        img_desc: 可用图片字典
        image_count: 需要处理的图片数量
        model: 模型名称
        session_dir: 会话目录
    
    Returns:
        List[Dict]: 匹配结果列表
    """
    prompt_template = _load_prompt("image_match_prompt")
    if not prompt_template:
        logger.warning("[CONTENT-PROCESSOR] 图片匹配提示词为空，全部生成")
        return [{"index": i, "match": None, "generate_prompt": "默认图片"} for i in range(image_count)]
    
    # 构建图片列表字符串
    if img_desc:
        image_list_lines = [f"- {filename}: {desc}" for filename, desc in img_desc.items()]
        image_list = "\n".join(image_list_lines)
    else:
        image_list = "无可用图片"
    
    # 渲染提示词
    template = Template(prompt_template)
    prompt = template.render(
        page_html=page_html,
        image_list=image_list,
        image_count=image_count
    )
    
    # 调用 LLM
    response = await _call_llm(prompt, model, session_dir, "image_match")
    
    # 解析 JSON 响应
    if not response:
        return [{"index": i, "match": None, "generate_prompt": "默认图片"} for i in range(image_count)]
    
    try:
        # 尝试提取 JSON 部分
        json_match = re.search(r'\[.*\]', response, re.DOTALL)
        if json_match:
            results = json.loads(json_match.group())
            logger.info(f"[CONTENT-PROCESSOR] LLM 图片匹配结果: {results}")
            return results
    except json.JSONDecodeError as e:
        logger.warning(f"[CONTENT-PROCESSOR] 解析图片匹配 JSON 失败: {str(e)}")
    
    return [{"index": i, "match": None, "generate_prompt": "默认图片"} for i in range(image_count)]


async def _generate_image(session_dir: str, prompt: str, index: int) -> str:
    """
    图像生成
    
    Args:
        session_dir: 会话目录
        prompt: 图像生成提示词
        index: 图片索引
    
    Returns:
        str: 生成的图片文件名
    """
    filename = f"{str(int(time.time()))}_{index}.png"
    images_dir = Path(session_dir) / "images"
    filepath = images_dir / filename

    if not prompt:
        logger.warning(f"[CONTENT-PROCESSOR] 图片生成提示词为空，使用占位图")
        placeholder_path = Path(PLACEHOLDER_IMAGE)
        if placeholder_path.exists():
            shutil.copy(placeholder_path, filepath)
        else:
            filepath.touch()
        return filename
    
    try:
        images_dir.mkdir(parents=True, exist_ok=True)
        # 默认生成768x1024的图片
        data = {"input": prompt, "height": "768", "width": "1024"}
        generated_filename = generate_image(data, str(images_dir), filename)
        logger.info(f"[CONTENT-PROCESSOR] 图像生成成功: {generated_filename} (prompt: {prompt})")
        return generated_filename
        
    except Exception as e:
        logger.error(f"[CONTENT-PROCESSOR] 图像生成失败，使用占位图: {str(e)}")
        placeholder_path = Path(PLACEHOLDER_IMAGE)
        try:
            images_dir.mkdir(parents=True, exist_ok=True)
            if placeholder_path.exists():
                shutil.copy(placeholder_path, filepath)
            else:
                filepath.touch()
        except Exception as copy_error:
            logger.warning(f"[CONTENT-PROCESSOR] 占位图兜底失败: {str(copy_error)}")
        return filename


# ==================== 图表处理 ====================

async def process_charts(
    page_html: str,
    session_dir: str,
    model: str
) -> Tuple[str, int]:
    """
    处理 HTML 中的图表占位符
    
    检测模式: <div id="Xxchart" class="feature-item">图表描述</div>
    注意：id 使用 CamelCase (XxChart)
    
    处理逻辑:
    1. 提取图表 ID 和描述
    2. 调用 LLM 生成 ECharts 代码
    3. 将代码追加到 charts.js
    
    Args:
        page_html: HTML 内容
        session_dir: 会话目录
        model: 模型名称
    
    Returns:
        Tuple[str, int]: (处理后的HTML, 处理的图表数量)
    """
    # 匹配图表容器：id 包含 Chart（CamelCase），支持 class/id 任意顺序
    pattern = r'<div\s+[^>]*id="([A-Z][a-z0-9]+Chart(?:-[a-z0-9]+)*)"[^>]*>([^<]*)</div>'
    
    charts_info: List[Tuple[str, str, str]] = []  # (chart_id, class_name, description)
    
    for match in re.finditer(pattern, page_html, re.IGNORECASE):
        chart_id = match.group(1)
        description = match.group(2).strip()
        full_tag = match.group(0)
        class_match = re.search(r'class="([^"]*)"', full_tag, re.IGNORECASE)
        class_name = class_match.group(1) if class_match else ""
        
        if description:
            charts_info.append((chart_id, class_name, description))
            logger.info(f"[CONTENT-PROCESSOR] 检测到图表: id={chart_id}, desc={description[:50]}...")
    
    if not charts_info:
        return page_html, 0
    
    # 检测到图表，创建 flag 文件标记需要生成 charts.js
    if session_dir:
        flag_path = Path(session_dir) / ".charts_required"
        flag_path.touch()
        logger.info(f"[CONTENT-PROCESSOR] 创建图表标记文件: {flag_path}")
    
    # 生成图表代码
    charts_code_list: List[str] = []
    for chart_id, class_name, description in charts_info:
        # 调用 LLM 生成实际图表代码
        chart_code = await _llm_generate_chart_code(chart_id, description, model, session_dir)
        charts_code_list.append(chart_code)
    
    # 写入 charts.js
    if charts_code_list and session_dir:
        await _write_charts_js(session_dir, charts_code_list)
    
    return page_html, len(charts_info)


async def _llm_generate_chart_code(chart_id: str, description: str, model: str, session_dir: str = "") -> str:
    """
    调用 LLM 生成图表代码
    
    Args:
        chart_id: 图表元素 ID
        description: 图表描述
        model: 模型名称
        session_dir: 会话目录
    
    Returns:
        str: ECharts 初始化代码
    """
    prompt_template = _load_prompt("chart_prompt")
    if not prompt_template:
        logger.warning("[CONTENT-PROCESSOR] 图表生成提示词为空，使用占位代码")
        return _generate_chart_code_placeholder(chart_id, description)
    
    # 渲染提示词
    template = Template(prompt_template)
    prompt = template.render(
        chart_id=chart_id,
        description=description
    )
    
    # 调用 LLM
    response = await _call_llm(prompt, model, session_dir, "chart_generate")
    
    if not response:
        logger.warning(f"[CONTENT-PROCESSOR] LLM 返回空内容，使用占位代码: {chart_id}")
        return _generate_chart_code_placeholder(chart_id, description)
    
    logger.info(f"[CONTENT-PROCESSOR] LLM 生成图表代码: {chart_id}, 长度: {len(response)}")
    return response


def _generate_chart_code_placeholder(chart_id: str, description: str) -> str:
    """
    生成图表代码（兜底占位实现）
    
    Args:
        chart_id: 图表元素 ID
        description: 图表描述
    
    Returns:
        str: ECharts 初始化代码
    """
    # 占位实现：生成一个简单的示例图表
    # 截断描述以避免 JS 字符串问题
    safe_desc = description[:30].replace("'", "\\'").replace('"', '\\"')
    
    return f"""
// 图表: {chart_id}
// 描述: {description}
(function() {{
    var chartDom = document.getElementById('{chart_id}');
    if (chartDom) {{
        var myChart = echarts.init(chartDom);
        var option = {{
            title: {{
                text: '{safe_desc}...',
                left: 'center',
                textStyle: {{ fontSize: 14 }}
            }},
            tooltip: {{ trigger: 'axis' }},
            xAxis: {{
                type: 'category',
                data: ['数据1', '数据2', '数据3', '数据4']
            }},
            yAxis: {{ type: 'value' }},
            series: [{{
                type: 'bar',
                data: [120, 200, 150, 80],
                itemStyle: {{ color: '#2F6FB0' }}
            }}]
        }};
        myChart.setOption(option);
    }}
}})();
"""


async def _write_charts_js(session_dir: str, charts_code_list: List[str]) -> None:
    """
    将图表代码写入 charts.js 文件
    
    Args:
        session_dir: 会话目录
        charts_code_list: 图表代码列表
    """
    try:
        charts_js_path = Path(session_dir) / "charts.js"
        
        # 文件头部注释
        header = """/**
 * PPT 图表代码
 * 自动生成，请勿手动修改
 */

"""
        # 合并所有图表代码
        content = header + "\n".join(charts_code_list)
        
        # 追加模式写入（如果文件已存在）
        mode = "a" if charts_js_path.exists() else "w"
        with open(charts_js_path, mode, encoding="utf-8") as f:
            if mode == "a":
                f.write("\n\n")  # 分隔符
            f.write(content)
        
        logger.info(f"[CONTENT-PROCESSOR] 写入 charts.js: {charts_js_path}")
        
    except Exception as e:
        logger.error(f"[CONTENT-PROCESSOR] 写入 charts.js 失败: {str(e)}", exc_info=True)
