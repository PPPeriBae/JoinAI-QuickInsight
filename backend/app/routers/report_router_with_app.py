"""
Report多模态渲染路由
支持文档上传、一步式 HTML 渲染的完整流程
"""
import json
import base64
from datetime import datetime
import time
import logging
import uuid
import shutil
import asyncio
import os
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, HTTPException, File, UploadFile, Form
from fastapi.responses import StreamingResponse, FileResponse, JSONResponse

# 本地
from .juzhi_llm_api import create_openai_client
# 生产
# from .juzhi_llm_api_shengchan import create_openai_client

from .report.prompt_utils import get_report_prompt
from .report.file_utils import extract_text_and_images, get_file_title, validate_file_extension
from .report.html_validator import validate_report_html, validate_html_completeness, extract_html_title

from app.database import get_database
from app.services.stats_service import StatsService
from app.utils.logger import log_llm_request, log_llm_response

router = APIRouter()
logger = logging.getLogger(__name__)

# 报告服务的 base URL（用于生成 iframe src）
REPORT_API_BASE_URL = os.getenv(
    'NEXT_PUBLIC_API_URL', 
    '/agentV2/general-agent/vibe-coding/backend'
)

# 支持的文件格式
SUPPORTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md', '.markdown']

# 带有展开/全屏功能的iframe HTML模板
from string import Template
IFRAME_HTML_TEMPLATE = Template('''
<style>
    .app-container {
        position: relative;
        margin: 24px 16px;
        padding: 16px;
        background: #f9fafb;
        border-radius: 12px;
        border: 1px solid #e5e7eb;
        box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    }
    
    .expand-btn {
        position: absolute;
        top: 8px;
        right: 8px;
        z-index: 10;
        background: white;
        border: 1px solid #e5e7eb;
        border-radius: 6px;
        padding: 6px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    
    .collapse-btn {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 1000;
        background: white;
        border: 1px solid #e5e7eb;
        border-radius: 6px;
        padding: 8px 12px;
        cursor: pointer;
        display: none;
        align-items: center;
        gap: 6px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }
    
    .app-iframe {
        width: 100%;
        min-height: 400px;
        border: none;
        border-radius: 8px;
        display: block;
        background: white;
    }
    
    .fullscreen {
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        margin: 0 !important;
        padding: 0 !important;
        background: white !important;
        border-radius: 0 !important;
        border: none !important;
        box-shadow: none !important;
        z-index: 999 !important;
    }
    
    .fullscreen .app-iframe {
        width: 100% !important;
        height: 100% !important;
        min-height: 100% !important;
        border-radius: 0 !important;
    }
</style>

<!-- 交互式应用 -->
<section class="app-container" id="app-section">
    <!-- 展开按钮 -->
    <button id="expand-btn" class="expand-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
        </svg>
    </button>
    
    <!-- 返回按钮（全屏时显示） -->
    <button id="collapse-btn" class="collapse-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 12h18m-18 0l6-6m-6 6l6 6"/>
        </svg>
        返回
    </button>
    
    <iframe 
        id="app-iframe"
        class="app-iframe"
        src="$app_iframe_url"
        title="交互式应用"
    ></iframe>
</section>

<script>
    document.getElementById('expand-btn').addEventListener('click', function() {
        document.getElementById('app-section').classList.add('fullscreen');
        document.getElementById('expand-btn').style.display = 'none';
        document.getElementById('collapse-btn').style.display = 'flex';
    });
    
    document.getElementById('collapse-btn').addEventListener('click', function() {
        document.getElementById('app-section').classList.remove('fullscreen');
        document.getElementById('expand-btn').style.display = 'flex';
        document.getElementById('collapse-btn').style.display = 'none';
    });
</script>
''')

# gen_app 的 prompt
GEN_APP_SYSTEM_PROMPT = """你是一个专业的移动端网页应用开发助手。

## 任务
根据用户提供的文档内容，判断是否适合生成一个交互式网页应用。如果适合，生成一个简洁美观的移动端 HTML 应用。

## 适合生成应用的场景（满足任一即可）：
1. **数据分析类**：包含数据表格、统计数字、趋势对比 → 生成可视化图表
2. **计算类**：包含公式、费率、转换规则 → 生成计算器/换算工具
3. **对比类**：多个方案/产品/选项的对比 → 生成对比卡片或筛选工具
4. **问卷/评估类**：包含评分标准、检查清单 → 生成自测工具
5. **流程类**：包含步骤、决策树、条件判断 → 生成交互式流程图

## 不适合生成应用的场景：
- 纯文字叙述性内容（如新闻、散文、小说）
- 内容过于简单或缺乏可交互元素
- 已经是完整的代码/技术文档

## 输出要求
- 如果**不需要**生成应用，直接输出：<!-- NO_APP_NEEDED -->
- 如果**需要**生成应用：
  1. 输出完整的 HTML 文件（包含 <!DOCTYPE html>）
  2. 移动端优先（viewport meta, 响应式设计）
  3. 单文件实现（CSS 和 JS 内联）
  4. 可使用 CDN 引入必要库（如 Chart.js, ECharts）
  5. 简洁美观，交互流畅
  6. 中文界面

## 示例

### 示例1：财务报告 → 生成预算计算器
用户文档包含：月收入5万，房贷占比30%，生活支出占比25%...
应用：输入收入，自动计算各项支出分配的计算器

### 示例2：产品对比 → 生成筛选卡片
用户文档包含：产品A价格100功能XYZ，产品B价格200功能ABC...
应用：带筛选条件的产品卡片对比页面

### 示例3：健康评估 → 生成自测工具
用户文档包含：BMI计算标准、健康指标范围...
应用：输入身高体重，计算BMI并给出建议
"""


async def gen_app(
    content: str,
    title: str,
    prompt: str,
    model: str,
    session_dir: Path,
    session_id: str
) -> bool:
    """
    判断并生成交互式应用
    
    Args:
        content: 原始提取的文档内容
        title: 文档标题
        prompt: 用户额外要求
        model: 使用的模型
        session_dir: 会话目录
        session_id: 会话ID
        
    Returns:
        bool: True 表示生成了 app.html，False 表示不需要生成
    """
    try:
        logger.info(f"[GEN_APP][SID:{session_id}] 开始判断是否需要生成交互应用")
        
        # 构建 prompt
        user_prompt = f"""## 文档标题
{title}

## 文档内容
{content}
"""
        if prompt:
            user_prompt += f"\n## 用户额外要求\n{prompt}"
        
        user_prompt += "\n\n请根据以上内容判断并生成应用（或输出 <!-- NO_APP_NEEDED -->）："
        
        messages = [
            {"role": "system", "content": GEN_APP_SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt}
        ]
        
        # 调用大模型
        client = create_openai_client(model)
        response = await client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=0.3,
            max_tokens=16384
        )
        
        app_content = response.choices[0].message.content or ""
        
        # 判断是否需要生成应用
        if "<!-- NO_APP_NEEDED -->" in app_content:
            logger.info(f"[GEN_APP][SID:{session_id}] 判断结果：不需要生成交互应用")
            return False
        
        # 保存 app.html
        app_file_path = session_dir / "app.html"
        with open(app_file_path, "w", encoding="utf-8") as f:
            f.write(app_content)
        
        logger.info(f"[GEN_APP][SID:{session_id}] 交互应用生成完成，长度: {len(app_content)}")
        return True
        
    except Exception as e:
        logger.error(f"[GEN_APP][SID:{session_id}] 生成交互应用失败: {str(e)}", exc_info=True)
        return False


@router.post("/generate_report_w_app")
async def generate_report_w_app(
    file: UploadFile = File(...),
    model: str = Form(...),
    prompt: Optional[str] = Form(default="")
):
    """
    上传文件并一次性生成报告（支持交互式应用）
    处理流程：文件上传 → 内容提取 → 内容精简 → UI定制渲染
    同时并行判断并生成交互式应用（app.html）
    
    Args:
        file: 上传的文件
        model: 使用的模型名称
        prompt: 用户自定义提示词
        
    Returns:
        StreamingResponse: 流式响应
    """
    session_id = None
    try:
        # 检查文件
        if not file.filename:
            raise HTTPException(status_code=400, detail="文件名不能为空")

        logger.info(f"[REPORT-GENERATE] 开始处理文件: filename='{file.filename}', model='{model}', prompt='{prompt}'")
        
        # 验证文件类型
        if not validate_file_extension(file.filename, SUPPORTED_EXTENSIONS):
            error_msg = (f"不支持的文件类型。"
                        f"支持的类型: {', '.join(SUPPORTED_EXTENSIONS)}")
            raise HTTPException(status_code=400, detail=error_msg)
        
        # 创建会话目录（使用test/output目录）
        current_file = Path(__file__)
        output_base_dir = current_file.parent / "report" / "test" / "output"
        output_base_dir.mkdir(parents=True, exist_ok=True)
        
        session_id = str(uuid.uuid4())
        session_dir = output_base_dir / session_id
        session_dir.mkdir(exist_ok=True)

        logger.info(f"[REPORT-GENERATE] 创建会话: session_id='{session_id}'")
        
        # 保存上传的文件
        file_title = get_file_title(Path(file.filename))
        file_extension = '.' + file.filename.split('.')[-1].lower()
        file_path = session_dir / f"{file_title}{file_extension}"
        
        file_content = await file.read()
        with open(file_path, "wb") as f:
            f.write(file_content)
        
        logger.info(f"[REPORT-GENERATE][SID:{session_id}] 文件保存完成: '{file_path}'")
        
        # 提取文本和图片
        extracted_text, extracted_images = await extract_text_and_images(
            file_path, session_dir
        )
        
        # 保存原始文本
        input_file_path = session_dir / "input.txt"
        with open(input_file_path, "w", encoding="utf-8") as f:
            f.write(extracted_text)
        
        logger.info(f"[REPORT-GENERATE][SID:{session_id}] 文本提取完成，长度: {len(extracted_text)}")

        # 创建 gen_app 异步任务（与报告生成并行执行）
        app_task = asyncio.create_task(
            gen_app(extracted_text, file_title, prompt, model, session_dir, session_id)
        )

        # 记录API调用统计
        try:
            db = get_database()
            if db is not None:
                stats_service = StatsService(db)
                await stats_service.record_ai_call("report")
                logger.info(f"[STATS] 记录report调用统计")
        except Exception as stats_error:
            logger.error(f"[STATS] 统计记录失败: {str(stats_error)}", exc_info=True)

        async def generate_stream():
            """生成流式响应 - 一步式直接生成 HTML"""
            try:
                # 直接将原文转换为 HTML（参照 upload_and_generate 的一步式逻辑）
                logger.info(f"[REPORT-GENERATE][SID:{session_id}] 开始生成报告 HTML")

                # 获取完整提示词（含 CSS 样式）
                user_prompt = get_report_prompt(extracted_text, prompt or "")

                messages = [
                    {"role": "system", "content": "你是一个专业的网页开发助手。请直接输出完整的HTML代码，不要添加任何说明文字。"},
                    {"role": "user", "content": user_prompt}
                ]

                # 生成请求ID用于追踪
                request_id = f"report_html_{session_id}"
                llm_start_time = time.time()

                # 记录LLM请求
                asyncio.create_task(log_llm_request(
                    model=model,
                    messages=messages,
                    session_id=session_id,
                    request_id=request_id,
                    temperature=0.3,
                    max_tokens=16384,
                    stream=True
                ))

                # 调用大模型生成 HTML
                client = create_openai_client(model)
                html_content = ""
                finish_reason = "unknown"

                # 重试机制
                max_retries = 3
                for attempt in range(max_retries):
                    try:
                        if attempt > 0:
                            retry_message = f"报告生成重试中（第{attempt+1}次尝试）"
                            logger.warning(f"[REPORT-GENERATE][SID:{session_id}] {retry_message}")
                            yield f"data: {json.dumps({'retry': True, 'attempt': attempt + 1, 'message': retry_message, 'stage': 'generating'}, ensure_ascii=False)}\n\n"
                            html_content = ""
                            await asyncio.sleep(1)

                        response = await client.chat.completions.create(
                            model=model,
                            messages=messages,
                            stream=True,
                            temperature=0.3,
                            max_tokens=16384
                        )

                        async for chunk in response:
                            finish_reason = chunk.choices[0].finish_reason or "unknown"
                            content = chunk.choices[0].delta.content or ""
                            if content:
                                html_content += content
                                try:
                                    yield f"data: {json.dumps({'content': content, 'stage': 'generating'}, ensure_ascii=False)}\n\n"
                                except Exception as json_error:
                                    logger.warning(f"[REPORT-GENERATE][SID:{session_id}] JSON序列化警告: {str(json_error)}")
                                    pass

                        # 验证HTML内容
                        is_valid, errors = validate_report_html(html_content)
                        if not is_valid:
                            if attempt < max_retries - 1:
                                logger.warning(f"[REPORT-GENERATE][SID:{session_id}] HTML验证失败，重试: {errors}")
                                continue
                            else:
                                logger.error(f"[REPORT-GENERATE][SID:{session_id}] HTML验证失败: {errors}")
                                # 即使验证失败也继续，让用户看到结果

                        break

                    except Exception as e:
                        logger.error(f"[REPORT-GENERATE][SID:{session_id}] 报告生成出错（尝试{attempt+1}）: {str(e)}", exc_info=True)
                        if attempt == max_retries - 1:
                            raise HTTPException(status_code=500, detail=f"报告生成失败: {str(e)}")
                        continue

                # 记录LLM响应
                llm_duration = (time.time() - llm_start_time) * 1000
                asyncio.create_task(log_llm_response(
                    response=html_content,
                    duration_ms=llm_duration,
                    session_id=session_id,
                    request_id=request_id,
                    finish_reason=finish_reason,
                    is_stream=True
                ))

                logger.info(f"[REPORT-GENERATE][SID:{session_id}] 报告生成完成，HTML长度: {len(html_content)}")

                # 发送 report_done（报告完成，但 SSE 继续等待 app 状态）
                yield f"data: {json.dumps({'report_done': True, 'session_dir': str(session_dir), 'message': '报告生成完成'}, ensure_ascii=False)}\n\n"

                # 等待 app 任务完成
                app_generated = False
                try:
                    app_generated = await app_task
                    if app_generated:
                        logger.info(f"[REPORT-GENERATE][SID:{session_id}] 交互应用已就绪")
                    else:
                        logger.info(f"[REPORT-GENERATE][SID:{session_id}] 无需生成交互应用")
                except Exception as app_error:
                    logger.error(f"[REPORT-GENERATE][SID:{session_id}] 等待app任务失败: {str(app_error)}")

                # 如果生成了 app，注入 iframe 到报告 HTML 末尾
                if app_generated:
                    app_iframe_url = f"{REPORT_API_BASE_URL}/api/report/app/{session_id}"
                    # 使用全局模板，替换其中的URL占位符
                    iframe_html = IFRAME_HTML_TEMPLATE.substitute(app_iframe_url=app_iframe_url)
                    # 注入到 </body> 之前
                    if '</body>' in html_content:
                        html_content = html_content.replace('</body>', f'{iframe_html}</body>')
                    else:
                        # 如果没有 </body> 标签，追加到末尾
                        html_content += iframe_html
                    logger.info(f"[REPORT-GENERATE][SID:{session_id}] 已注入 iframe，新HTML长度: {len(html_content)}")

                # 保存HTML文件（包含 iframe）
                html_file_path = session_dir / "report.html"
                with open(html_file_path, "w", encoding="utf-8") as f:
                    f.write(html_content)

                # 发送 app_ready 状态
                if app_generated:
                    yield f"data: {json.dumps({'app_ready': True, 'app_url': f'/api/report/app/{session_id}'}, ensure_ascii=False)}\n\n"
                else:
                    yield f"data: {json.dumps({'app_ready': False}, ensure_ascii=False)}\n\n"

                # 发送最终完成信号
                yield f"data: {json.dumps({'done': True, 'session_dir': str(session_dir), 'message': '全部完成'}, ensure_ascii=False)}\n\n"

            except Exception as e:
                logger.error(f"[REPORT-GENERATE][SID:{session_id}] 生成流程出错: {str(e)}", exc_info=True)
                # 错误消息也需要安全处理
                try:
                    error_msg = str(e)
                    yield f"data: {json.dumps({'error': True, 'message': error_msg}, ensure_ascii=False)}\n\n"
                except:
                    # 如果连错误消息都无法序列化，使用通用错误
                    yield f"data: {json.dumps({'error': True, 'message': '生成过程出现错误'}, ensure_ascii=False)}\n\n"

        return StreamingResponse(
            generate_stream(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "Access-Control-Allow-Origin": "*",
            }
        )

    except Exception as e:
        if session_id:
            logger.error(f"[REPORT-GENERATE][SID:{session_id}] 上传和生成失败: {str(e)}", exc_info=True)
        else:
            logger.error(f"[REPORT-GENERATE] 上传和生成失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"报告生成失败: {str(e)}")

@router.get("/report/{session_id}")
async def get_report_html(session_id: str):
    """
    获取生成的报告的 HTML
    
    Args:
        session_id: 会话ID
        
    Returns:
        FileResponse: report.html 文件
    """
    try:
        current_file = Path(__file__)
        output_base_dir = current_file.parent / "report" / "test" / "output"
        app_path = output_base_dir / session_id / "report.html"
        
        if not app_path.exists():
            raise HTTPException(status_code=404, detail="App not found")
        
        return FileResponse(
            app_path, 
            media_type="text/html",
            headers={
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type, Authorization"
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[GET_APP][SID:{session_id}] 获取report html失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"获取report html失败: {str(e)}")

@router.get("/app/{session_id}")
async def get_app_html(session_id: str):
    """
    获取生成的交互式应用 HTML
    
    Args:
        session_id: 会话ID
        
    Returns:
        FileResponse: app.html 文件
    """
    try:
        current_file = Path(__file__)
        output_base_dir = current_file.parent / "report" / "test" / "output"
        app_path = output_base_dir / session_id / "app.html"
        
        if not app_path.exists():
            raise HTTPException(status_code=404, detail="App not found")
        
        return FileResponse(app_path, media_type="text/html")
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[GET_APP][SID:{session_id}] 获取app失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"获取app失败: {str(e)}")


@router.post("/upload_and_generate")
async def upload_and_generate_report(
    file: UploadFile = File(...),
    model: str = Form(...),
    prompt: Optional[str] = Form(default="")
):
    """
    上传文件并一次性生成报告
    处理流程：文件上传 → 内容提取 → 内容精简 → UI定制渲染
    
    Args:
        file: 上传的文件
        model: 使用的模型名称
        prompt: 用户自定义提示词
        
    Returns:
        StreamingResponse: 流式响应
    """
    session_id = None
    try:
        # 检查文件
        if not file.filename:
            raise HTTPException(status_code=400, detail="文件名不能为空")

        logger.info(f"[REPORT-GENERATE] 开始处理文件: filename='{file.filename}', model='{model}', prompt='{prompt}'")
        
        # 验证文件类型
        if not validate_file_extension(file.filename, SUPPORTED_EXTENSIONS):
            error_msg = (f"不支持的文件类型。"
                        f"支持的类型: {', '.join(SUPPORTED_EXTENSIONS)}")
            raise HTTPException(status_code=400, detail=error_msg)
        
        # 创建会话目录（使用test/output目录）
        current_file = Path(__file__)
        output_base_dir = current_file.parent / "report" / "test" / "output"
        output_base_dir.mkdir(parents=True, exist_ok=True)
        
        session_id = str(uuid.uuid4())
        session_dir = output_base_dir / session_id
        session_dir.mkdir(exist_ok=True)

        logger.info(f"[REPORT-GENERATE] 创建会话: session_id='{session_id}'")
        
        # 保存上传的文件
        file_title = get_file_title(Path(file.filename))
        file_extension = '.' + file.filename.split('.')[-1].lower()
        file_path = session_dir / f"{file_title}{file_extension}"
        
        file_content = await file.read()
        with open(file_path, "wb") as f:
            f.write(file_content)
        
        logger.info(f"[REPORT-GENERATE][SID:{session_id}] 文件保存完成: '{file_path}'")
        
        # 提取文本和图片
        extracted_text, extracted_images = await extract_text_and_images(
            file_path, session_dir
        )
        
        # 保存原始文本
        input_file_path = session_dir / "input.txt"
        with open(input_file_path, "w", encoding="utf-8") as f:
            f.write(extracted_text)
        
        logger.info(f"[REPORT-GENERATE][SID:{session_id}] 文本提取完成，长度: {len(extracted_text)}")

        # 记录API调用统计
        try:
            db = get_database()
            if db is not None:
                stats_service = StatsService(db)
                await stats_service.record_ai_call("report")
                logger.info(f"[STATS] 记录report调用统计")
        except Exception as stats_error:
            logger.error(f"[STATS] 统计记录失败: {str(stats_error)}", exc_info=True)

        async def generate_stream():
            """生成流式响应 - 一步式直接生成 HTML"""
            try:
                # 直接将原文转换为 HTML
                logger.info(f"[REPORT-GENERATE][SID:{session_id}] 开始生成报告 HTML")

                # 获取完整提示词（含 CSS 样式）
                user_prompt = get_report_prompt(extracted_text, prompt or "")

                messages = [
                    {"role": "system", "content": "你是一个专业的网页开发助手。请直接输出完整的HTML代码，不要添加任何说明文字。"},
                    {"role": "user", "content": user_prompt}
                ]

                # 生成请求ID用于追踪
                request_id = f"report_html_{session_id}"
                llm_start_time = time.time()

                # 记录LLM请求
                asyncio.create_task(log_llm_request(
                    model=model,
                    messages=messages,
                    session_id=session_id,
                    request_id=request_id,
                    temperature=0.3,
                    max_tokens=16384,
                    stream=True
                ))

                # 调用大模型生成 HTML
                client = create_openai_client(model)
                html_content = ""
                finish_reason = "unknown"

                # 重试机制
                max_retries = 3
                for attempt in range(max_retries):
                    try:
                        if attempt > 0:
                            retry_message = f"报告生成重试中（第{attempt+1}次尝试）"
                            logger.warning(f"[REPORT-GENERATE][SID:{session_id}] {retry_message}")
                            yield f"data: {json.dumps({'retry': True, 'attempt': attempt + 1, 'message': retry_message, 'stage': 'generating'}, ensure_ascii=False)}\n\n"
                            html_content = ""
                            await asyncio.sleep(1)

                        response = await client.chat.completions.create(
                            model=model,
                            messages=messages,
                            stream=True,
                            temperature=0.3,
                            max_tokens=16384
                        )

                        async for chunk in response:
                            finish_reason = chunk.choices[0].finish_reason or "unknown"
                            content = chunk.choices[0].delta.content or ""
                            if content:
                                html_content += content
                                try:
                                    yield f"data: {json.dumps({'content': content, 'stage': 'generating'}, ensure_ascii=False)}\n\n"
                                except Exception as json_error:
                                    logger.warning(f"[REPORT-GENERATE][SID:{session_id}] JSON序列化警告: {str(json_error)}")
                                    pass

                        # 验证HTML内容
                        is_valid, errors = validate_report_html(html_content)
                        if not is_valid:
                            if attempt < max_retries - 1:
                                logger.warning(f"[REPORT-GENERATE][SID:{session_id}] HTML验证失败，重试: {errors}")
                                continue
                            else:
                                logger.error(f"[REPORT-GENERATE][SID:{session_id}] HTML验证失败: {errors}")
                                # 即使验证失败也继续，让用户看到结果

                        break

                    except Exception as e:
                        logger.error(f"[REPORT-GENERATE][SID:{session_id}] 报告生成出错（尝试{attempt+1}）: {str(e)}", exc_info=True)
                        if attempt == max_retries - 1:
                            raise HTTPException(status_code=500, detail=f"报告生成失败: {str(e)}")
                        continue

                # 记录LLM响应
                llm_duration = (time.time() - llm_start_time) * 1000
                asyncio.create_task(log_llm_response(
                    response=html_content,
                    duration_ms=llm_duration,
                    session_id=session_id,
                    request_id=request_id,
                    finish_reason=finish_reason,
                    is_stream=True
                ))

                # 保存HTML文件
                html_file_path = session_dir / "report.html"
                with open(html_file_path, "w", encoding="utf-8") as f:
                    f.write(html_content)

                logger.info(f"[REPORT-GENERATE][SID:{session_id}] 报告生成完成，HTML长度: {len(html_content)}")

                # 发送完成信号
                yield f"data: {json.dumps({'done': True, 'session_dir': str(session_dir), 'message': '报告生成完成'}, ensure_ascii=False)}\n\n"

            except Exception as e:
                logger.error(f"[REPORT-GENERATE][SID:{session_id}] 生成流程出错: {str(e)}", exc_info=True)
                try:
                    error_msg = str(e)
                    yield f"data: {json.dumps({'error': True, 'message': error_msg}, ensure_ascii=False)}\n\n"
                except:
                    yield f"data: {json.dumps({'error': True, 'message': '生成过程出现错误'}, ensure_ascii=False)}\n\n"

        return StreamingResponse(
            generate_stream(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "Access-Control-Allow-Origin": "*",
            }
        )

    except Exception as e:
        if session_id:
            logger.error(f"[REPORT-GENERATE][SID:{session_id}] 上传和生成失败: {str(e)}", exc_info=True)
        else:
            logger.error(f"[REPORT-GENERATE] 上传和生成失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"报告生成失败: {str(e)}")


@router.post("/download")
async def download_report(session_dir: str = Form(...)):
    """
    下载生成的HTML报告
    
    Args:
        session_dir: 会话目录
        
    Returns:
        FileResponse: HTML文件响应
    """
    sid = session_dir.split("/")[-1]

    try:
        html_file_path = Path(session_dir) / "report.html"
        if not html_file_path.exists():
            raise HTTPException(status_code=400, detail="报告文件不存在")

        # 读取HTML内容以获取标题
        with open(html_file_path, "r", encoding="utf-8") as f:
            html_content = f.read()

        # 提取标题作为文件名
        title = extract_html_title(html_content)
        filename = f"{title}.html"

        logger.info(f"[REPORT-DOWNLOAD][SID:{sid}] 开始下载: {filename}")

        return FileResponse(
            html_file_path,
            filename=filename,
            media_type="text/html"
        )

    except Exception as e:
        logger.error(f"[REPORT-DOWNLOAD][SID:{sid}] 下载失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"下载报告失败: {str(e)}")


@router.delete("/cleanup_session")
async def cleanup_session(session_dir: str):
    """
    清理指定的session文件夹
    
    Args:
        session_dir: 会话目录路径
        
    Returns:
        dict: 清理结果
    """
    try:
        session_path = Path(session_dir)
        
        # 验证路径是否在允许的output目录下
        current_file = Path(__file__)
        output_base_dir = current_file.parent / "report" / "test" / "output"
        
        # 转换为绝对路径进行比较
        session_abs = session_path.resolve()
        output_abs = output_base_dir.resolve()
        
        if not str(session_abs).startswith(str(output_abs)):
            raise HTTPException(status_code=400, detail="无效的session目录路径")
        
        if session_path.exists() and session_path.is_dir():
            shutil.rmtree(session_path)
            logger.info(f"[REPORT-CLEANUP] 成功删除会话: {session_dir}")
            return {"message": "会话文件夹已成功删除", "session_dir": session_dir}
        else:
            return {"message": "会话文件夹不存在或已被删除", "session_dir": session_dir}
            
    except Exception as e:
        logger.error(f"[REPORT-CLEANUP] 删除会话失败 {session_dir}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"删除会话文件夹失败: {str(e)}")


@router.get("/preview")
async def preview_report(session_dir: str):
    """
    预览生成的报告（返回HTML内容）
    
    Args:
        session_dir: 会话目录
        
    Returns:
        dict: 包含HTML内容的响应
    """
    sid = session_dir.split("/")[-1]

    try:
        # 构建完整的会话目录路径
        current_file = Path(__file__)
        SESSION_BASE_DIR = current_file.parent / "report" / "test" / "output"
        full_session_dir = SESSION_BASE_DIR / sid
        html_file_path = full_session_dir / "report.html"
        
        if not html_file_path.exists():
            raise HTTPException(status_code=400, detail="报告文件不存在")

        with open(html_file_path, "r", encoding="utf-8") as f:
            html_content = f.read()

        # 验证HTML完整性
        is_complete, missing_items = validate_html_completeness(html_content)
        
        logger.info(f"[REPORT-PREVIEW][SID:{sid}] 预览报告，HTML长度: {len(html_content)}")

        return JSONResponse(
            content={
                "html_content": html_content,
                "is_complete": is_complete,
                "missing_items": missing_items,
                "title": extract_html_title(html_content)
            },
            headers={
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type, Authorization"
            }
        )

    except Exception as e:
        logger.error(f"[REPORT-PREVIEW][SID:{sid}] 预览失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"预览报告失败: {str(e)}")