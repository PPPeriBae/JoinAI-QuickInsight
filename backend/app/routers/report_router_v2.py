# -*- coding: utf-8 -*-
"""
Report V3 两阶段生成路由（优化版）
支持纯搜索模式和文件上传模式
流程: 搜索资料 → 直接生成HTML报告 → 异步图片替换 → 异步生成交互式应用

V3 优化：
- 合并两次LLM调用为一次，直接从搜索结果生成HTML
- 图片采用异步加载：流式输出时记录占位符，完成后并行搜索，通过 image_ready 事件通知前端替换
- 交互式应用异步生成：在HTML生成完成后，异步判断并生成交互应用，通过 app_ready 事件通知前端替换占位符
- 预计性能提升 30-40%
"""
import re
import json
import time
import logging
import uuid
import asyncio
import tempfile
import os
from datetime import datetime
from pathlib import Path
from typing import Optional, List, Dict, Any, Tuple

from fastapi import APIRouter, HTTPException, File, UploadFile, Form
from fastapi.responses import StreamingResponse, Response, FileResponse
import httpx
from string import Template

from .report.file_utils import extract_text_and_images, get_file_title, validate_file_extension
from .report.models import SSEEventType
from .report.prompt.prompt_v3 import get_report_prompt as get_report_prompt_v3
from .report.error_handler import (
    ReportError,
    ReportErrorCode,
    ReportErrorSeverity,
    get_error_config,
)

from app.database import get_database
from app.services.bocha_search import (
    get_bocha_search_service,
    BochaSearchError,
    BochaSearchType,
)
from app.services.bocha_image_search import BochaImageSearcher
from app.services.stats_service import StatsService
from app.services.blacklist_manager import BlacklistManager
from app.services.anti_hotlink_detector import AntiHotlinkDetector
from app.utils.logger import log_llm_request, log_llm_response
from app.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

# 报告服务的 base URL（用于生成 iframe src）
REPORT_API_BASE_URL = os.getenv(
    'NEXT_PUBLIC_API_URL', 
    '/agentV2/general-agent/vibe-coding/backend'
)

# 根据环境变量动态导入 LLM API 客户端
# dev: 开发环境, test: 测试环境, prod: 生产环境
if settings.app_env == "dev":
    from .juzhi_llm_api import create_openai_client
    logger.info(f"使用开发环境大模型API，app_env: {settings.app_env}")
elif settings.app_env == "test":
    from .juzhi_llm_api_ceshi import create_openai_client
    logger.info(f"使用测试环境大模型API，app_env: {settings.app_env}")
elif settings.app_env == "prod":
    from .juzhi_llm_api_shengchan import create_openai_client
    logger.info(f"使用生产环境大模型API，app_env: {settings.app_env}")
else:
    # 默认使用办公环境/开发环境
    from .juzhi_llm_api import create_openai_client
    logger.warning(f"未知的 app_env 值: {settings.app_env}，使用默认的开发环境 API")

# 全局黑名单管理器和防盗链检测器（在应用启动时初始化）
blacklist_manager: Optional[BlacklistManager] = None
anti_hotlink_detector: Optional[AntiHotlinkDetector] = None

# 支持的文件格式
SUPPORTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md', '.markdown']

# 支持的模型列表
SUPPORTED_MODELS = [
    "Pro/deepseek-ai/DeepSeek-V3.2",
    "Pro/deepseek-ai/DeepSeek-V3.1-Terminus",
    "DeepSeek-V3", "DeepSeek-R1", "qwen3_coder", "Qwen3-235B_sort1"
]
DEFAULT_MODEL = "Pro/deepseek-ai/DeepSeek-V3.2"

# 交互式应用占位符HTML
APP_PLACEHOLDER_HTML = """
<div id="APP_PLACEHOLDER" class="app-placeholder">
  <p>正在生成交互式应用...</p>
</div>
"""

# 带有展开/全屏功能的iframe HTML模板（用于替换占位符）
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

    /* Loading 样式 */
    .app-loading {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background: white;
        border-radius: 8px;
        z-index: 5;
        transition: opacity 0.3s ease;
    }

    .app-loading.hidden {
        opacity: 0;
        pointer-events: none;
    }

    .spinner {
        width: 48px;
        height: 48px;
        border: 4px solid #e5e7eb;
        border-top-color: #3b82f6;
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }

    @keyframes spin {
        to { transform: rotate(360deg); }
    }

    .loading-text {
        margin-top: 16px;
        color: #6b7280;
        font-size: 14px;
        font-weight: 500;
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

    <!-- Loading 提示 -->
    <div id="app-loading" class="app-loading">
        <div class="spinner"></div>
        <div class="loading-text">正在加载交互式应用...</div>
    </div>

    <iframe
        id="app-iframe"
        class="app-iframe"
        src="$app_iframe_url"
        title="交互式应用"
    ></iframe>
</section>

<script>
(function() {
    // 监听iframe加载完成，隐藏loading
    const appIframe = document.getElementById('app-iframe');
    const appLoading = document.getElementById('app-loading');
    let loadingHidden = false;

    // 隐藏loading的函数
    function hideLoading(reason) {
        if (loadingHidden) return;
        loadingHidden = true;

        console.log('[Flash App] 隐藏loading，原因:', reason);

        // 延迟一点再隐藏，让过渡更平滑
        setTimeout(function() {
            appLoading.classList.add('hidden');
            // 完全隐藏后移除元素
            setTimeout(function() {
                appLoading.style.display = 'none';
            }, 300);
        }, 200);
    }

    // 监听来自iframe的postMessage
    window.addEventListener('message', function(event) {
        if (event.data && event.data.type === 'FLASH_APP_READY') {
            console.log('[Flash App] 收到iframe ready消息');
            hideLoading('应用加载完成');
        }
    });

    // 超时保护：5秒后强制隐藏loading（本地资源加载很快，5秒足够）
    setTimeout(function() {
        if (!loadingHidden) {
            console.warn('[Flash App] 超时保护触发');
            hideLoading('超时保护');
        }
    }, 5000);

    // 展开/收起按钮逻辑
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
})();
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

## 输出要求（严格遵守）
- 如果**不需要**生成应用，直接输出：<!-- NO_APP_NEEDED -->
- 如果**需要**生成应用：
  1. **只输出 HTML 代码，不要添加任何解释性文字**
  2. 必须包含完整的 HTML 文件（从 <!DOCTYPE html> 开始）
  3. 移动端优先（viewport meta, 响应式设计）
  4. 单文件实现（CSS 和 JS 内联在 HTML 中）
  5. **本地资源使用规范**（重要）：
     - 必须使用本地资源，禁止使用任何CDN
     - Chart.js: `<script src="/agentV2/general-agent/vibe-coding/backend/api/libs/js/chart.min.js"></script>`
     - ECharts: `<script src="/agentV2/general-agent/vibe-coding/backend/api/libs/js/echarts.min.js"></script>`
     - 使用绝对路径，确保资源能正确加载
  6. 简洁美观，交互流畅
  7. 中文界面
  8. **必须在页面完全加载后发送 postMessage 通知父页面**：
     - 在所有外部资源（CDN库）加载完成后
     - 在所有图表/组件初始化完成后
     - 发送代码：`window.parent.postMessage({type: 'FLASH_APP_READY'}, '*');`
     - 建议在 window.onload 或所有初始化完成后调用

## 重要：禁止输出
- ❌ 不要输出 "以下是..." "这是一个..." 等解释性文字
- ❌ 不要使用 Markdown 代码块（如 ```html）
- ❌ 不要在 HTML 前后添加任何说明
- ✅ 直接输出完整的 HTML 代码，或者 <!-- NO_APP_NEEDED -->

## 代码模板（使用 Chart.js 时参考）
```javascript
// 在 <head> 中引入本地资源
<script src="/agentV2/general-agent/vibe-coding/backend/api/libs/js/chart.min.js"></script>

// 在 <script> 中初始化
window.addEventListener('load', function() {
    if (typeof Chart === 'undefined') {
        console.error('Chart.js 加载失败');
        document.body.innerHTML = '<div style="padding:20px;text-align:center;">图表库加载失败，请刷新重试</div>';
        window.parent.postMessage({type: 'FLASH_APP_READY'}, '*');
        return;
    }

    // 初始化图表
    const ctx = document.getElementById('myChart').getContext('2d');
    new Chart(ctx, { /* 配置 */ });

    // 所有初始化完成后通知父页面
    window.parent.postMessage({type: 'FLASH_APP_READY'}, '*');
});
```

## 图表更新最佳实践（重要）
如果应用中有图表，且需要在标签切换、窗口调整等场景下重新绘制图表，必须：

1. **在全局作用域保存计算结果**：
```javascript
// 全局变量保存计算结果
let calculationResult = null;

function calculate() {
    // 执行计算
    const result = { /* 计算结果 */ };

    // 保存到全局变量
    calculationResult = result;

    // 更新图表
    updateChart(result);
}

function updateChart(data) {
    // 检查参数
    if (!data) {
        console.warn('updateChart: 缺少数据参数');
        return;
    }

    // 绘制图表
    // ...
}

// 标签切换时使用保存的数据
tabButton.addEventListener('click', function() {
    if (calculationResult) {
        updateChart(calculationResult);
    }
});
```

2. **避免无参数调用图表更新函数**：
   - ❌ 错误：`updateChart()` - 没有传递数据参数
   - ✅ 正确：`updateChart(savedData)` - 使用保存的数据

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


**🚨 重要约束条件**：

1. **禁止使用以下CDN链接** - 包括但不限于：
   - https://cdn.tailwindcss.com
   - https://cdn.jsdelivr.net
   - https://unpkg.com
   - https://fonts.googleapis.com
   - https://cdnjs.cloudflare.com

2. **只能使用以下本地资源**（使用相对路径，iframe会自动解析）：
   - **Tailwind CSS（JIT模式）**：<script src="/agentV2/general-agent/vibe-coding/backend/api/libs/js/tailwindcss.min.js"></script>
   - 字体文件：<link rel="stylesheet" href="/agentV2/general-agent/vibe-coding/backend/api/libs/css/local-fonts.css">
   - 图表库：<script src="/agentV2/general-agent/vibe-coding/backend/api/libs/js/chart.min.js"></script> 或 <script src="/agentV2/general-agent/vibe-coding/backend/api/libs/js/echarts.min.js"></script>
   - 动画库：<link rel="stylesheet" href="/agentV2/general-agent/vibe-coding/backend/api/libs/css/animate.min.css">
   - Bootstrap CSS：<link rel="stylesheet" href="/agentV2/general-agent/vibe-coding/backend/api/libs/css/bootstrap.min.css">
   - Bootstrap JS：<script src="/agentV2/general-agent/vibe-coding/backend/api/libs/js/bootstrap.bundle.min.js"></script>
   - 图标库：<script src="/agentV2/general-agent/vibe-coding/backend/api/libs/js/lucide.min.js"></script>

**📚 可用的本地资源库**：
- **CSS框架**：Tailwind CSS (推荐), Bootstrap
- **JavaScript库**：Chart.js, Apache ECharts, Bootstrap JS
- **字体**：Inter, PT Sans, Noto Sans SC (中文)
- **动画**：Animate.css
- **图标库**：Lucide Icons 本地图标库（1500+图标，推荐使用）

**🎨 图标使用规范（Lucide Icons）**：
- **必须使用Lucide Icons**：通过 data-lucide 属性 + lucide.createIcons() 初始化
- **常用图标名称（kebab-case命名）**：user, users, home, check-circle, alert-triangle, clock, calendar, banknote, bar-chart-3, pie-chart, plus, pencil, trash-2, chevron-down, chevron-right, settings, bell, info, lock, unlock, key, arrow-right, arrow-left, arrow-up, arrow-down, mail, phone, briefcase, id-card, map-pin, menu, search, file-text, presentation, star, heart, eye, download, upload, share-2, copy, edit, save, x, check, loader
- **图标名称规范**：使用 kebab-case 命名法（连字符），如 bar-chart-3, chevron-down, arrow-up, alert-triangle
- **使用示例**：
  ```html
  <!-- 在需要图标的位置使用 i 标签 -->
  <i data-lucide="user" class="w-6 h-6 text-blue-600"></i>
  <i data-lucide="check-circle" class="w-5 h-5 text-green-500"></i>
  <i data-lucide="bar-chart-3" class="w-8 h-8 text-indigo-600"></i>

  <!-- 在 body 结束前初始化图标 -->
  <script>lucide.createIcons();</script>
  ```
- **禁止**：不得使用自定义SVG路径或外部图标库（如Font Awesome CDN）
"""


def _format_sse(event: str, data: dict) -> str:
    """格式化 SSE 事件"""
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


def _get_actual_model(model: str) -> str:
    """获取实际使用的模型"""
    return model if model in SUPPORTED_MODELS else DEFAULT_MODEL


def _extract_html_content(content: str) -> str:
    """
    从 LLM 输出中提取纯 HTML 内容
    
    处理以下情况：
    1. 去除 Markdown 代码块标记（```html 或 ```）
    2. 去除解释性文字（在 HTML 前后的说明）
    3. 保留 <!-- NO_APP_NEEDED --> 标记
    
    Args:
        content: LLM 原始输出
        
    Returns:
        提取后的 HTML 内容或 NO_APP_NEEDED 标记
    """
    if not content:
        return ""
    
    content = content.strip()
    
    # 情况1: 如果包含 NO_APP_NEEDED，直接返回
    if "<!-- NO_APP_NEEDED -->" in content:
        return content
    
    # 情况2: 移除 Markdown 代码块标记
    # 匹配 ```html ... ``` 或 ``` ... ```
    # 尝试提取 Markdown 代码块中的内容
    markdown_pattern = r'```(?:html)?\s*\n?(.*?)\n?```'
    markdown_match = re.search(markdown_pattern, content, re.DOTALL | re.IGNORECASE)
    if markdown_match:
        content = markdown_match.group(1).strip()
        logger.info("[HTML-EXTRACT] 检测到 Markdown 代码块，已提取内部内容")
    
    # 情况3: 查找 <!DOCTYPE html> 或 <html> 标签的起始位置
    doctype_start = content.lower().find('<!doctype html>')
    html_start = content.lower().find('<html')
    
    # 确定 HTML 起始位置
    if doctype_start != -1:
        start_pos = doctype_start
    elif html_start != -1:
        start_pos = html_start
    else:
        # 如果都找不到，可能不是 HTML 内容，返回原内容（后续会被判断为失败）
        logger.warning("[HTML-EXTRACT] 未找到 HTML 标签，可能不是有效的 HTML 内容")
        return content
    
    # 查找 </html> 标签的结束位置
    html_end = content.lower().rfind('</html>')
    if html_end != -1:
        end_pos = html_end + len('</html>')
        extracted = content[start_pos:end_pos]
    else:
        # 如果找不到 </html>，提取从起始位置到末尾
        extracted = content[start_pos:]
        logger.warning("[HTML-EXTRACT] 未找到 </html> 结束标签，提取到末尾")
    
    # 去除提取内容前后的空白
    extracted = extracted.strip()
    
    # 验证提取结果
    if extracted and (extracted.lower().startswith('<!doctype') or extracted.lower().startswith('<html')):
        logger.info(f"[HTML-EXTRACT] 成功提取 HTML 内容，长度: {len(extracted)}")
        return extracted
    else:
        logger.warning("[HTML-EXTRACT] 提取的内容可能不是有效 HTML，返回原内容")
        return content


async def gen_app(
    content: str,
    query: str,
    model: str,
    output_dir: Path,
    session_id: str
) -> bool:
    """
    判断并生成交互式应用
    
    Args:
        content: 搜索结果或文档内容
        query: 用户查询
        model: 使用的模型
        output_dir: 输出目录
        session_id: 会话ID
        
    Returns:
        bool: True 表示生成了 app.html，False 表示不需要生成
    """
    try:
        logger.info(f"[GEN_APP][SID:{session_id}] 开始判断是否需要生成交互应用")
        
        # 构建 prompt
        user_prompt = f"""## 用户查询
{query}

## 内容素材
{content[:10000]}
"""  # 限制长度避免超出token限制
        
        user_prompt += "\n\n请根据以上内容判断并生成应用（或输出 <!-- NO_APP_NEEDED -->）："
        
        messages = [
            {"role": "system", "content": GEN_APP_SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt}
        ]
        
        # 调用大模型
        actual_model = _get_actual_model(model)
        client = create_openai_client(actual_model)
        response = await client.chat.completions.create(
            model=actual_model,
            messages=messages,
            temperature=0.3,
            max_tokens=16384
        )
        
        raw_content = response.choices[0].message.content or ""
        
        # 提取纯 HTML 内容（去除解释性文字和 Markdown 标记）
        app_content = _extract_html_content(raw_content)
        
        # 判断是否需要生成应用
        if "<!-- NO_APP_NEEDED -->" in app_content:
            logger.info(f"[GEN_APP][SID:{session_id}] 判断结果：不需要生成交互应用")
            return False
        
        # 验证提取的内容是否是有效 HTML
        if not app_content or (not app_content.lower().startswith('<!doctype') and not app_content.lower().startswith('<html')):
            logger.warning(f"[GEN_APP][SID:{session_id}] LLM 输出无效，未生成有效的 HTML 内容")
            logger.debug(f"[GEN_APP][SID:{session_id}] 原始输出前500字符: {raw_content[:500]}")
            return False
        
        # 保存 app.html
        app_file_path = output_dir / "app.html"
        with open(app_file_path, "w", encoding="utf-8") as f:
            f.write(app_content)
        
        logger.info(f"[GEN_APP][SID:{session_id}] 交互应用生成完成，长度: {len(app_content)}")
        return True
        
    except Exception as e:
        logger.error(f"[GEN_APP][SID:{session_id}] 生成交互应用失败: {str(e)}", exc_info=True)
        return False


@router.post("/generate_v2")
async def generate_report_v2(
    query: str = Form(...),
    model: str = Form(default="qwen-max"),
    prompt: Optional[str] = Form(default=""),
    use_search: bool = Form(default=True),
    search_type: str = Form(default="ai"),
    file: Optional[UploadFile] = File(default=None),
):
    """
    三阶段报告生成 API

    流程: 搜索资料/分析文件 → 整理内容(Markdown) → 生成报告(HTML)

    Args:
        query: 用户查询或报告主题
        model: 使用的模型名称
        prompt: 用户自定义提示词（可选）
        use_search: 是否使用博查搜索
        search_type: 搜索类型 (ai/web)
        file: 上传的文件（可选）

    Returns:
        StreamingResponse: SSE 流式响应
    """
    session_id = str(uuid.uuid4())
    request_id = f"report_v2_{session_id}"

    logger.info(f"[REPORT-V2][SID:{session_id}] 开始处理: query='{query}', model='{model}', "
                f"use_search={use_search}, has_file={file is not None}")

    # 记录 API 调用统计
    try:
        db = get_database()
        if db is not None:
            stats_service = StatsService(db)
            await stats_service.record_ai_call("report")
    except Exception as e:
        # 统计记录失败不影响主流程，仅记录日志
        error_config = get_error_config(ReportErrorCode.STATS_RECORD_FAILED)
        ReportError.log_error(
            session_id=session_id,
            error_code=ReportErrorCode.STATS_RECORD_FAILED,
            severity=error_config["severity"],
            message="统计记录失败",
            exception=e
        )

    # ✅ 在返回 StreamingResponse 之前先读取文件内容
    # 避免在生成器内部读取时请求上下文已关闭导致 "read of closed file" 错误
    file_content_bytes = None
    file_filename = None
    if file and file.filename:
        file_content_bytes = await file.read()
        file_filename = file.filename
        logger.info(f"[REPORT-V2][SID:{session_id}] 文件已读取: {file_filename}, {len(file_content_bytes)} bytes")

    async def generate_stream():
        """生成 SSE 流式响应"""
        content_material = ""  # 用于生成报告的素材
        outline = None  # 大纲 JSON
        output_dir = None  # 输出目录（用于保存 app.html）

        try:
            # ========== 阶段1: 搜索/文件解析 ==========

            # 1.1 文件解析（如果有文件）
            if file_content_bytes and file_filename:
                yield _format_sse(SSEEventType.SEARCH_START, {
                    "message": "正在解析文件...",
                    "type": "file"
                })

                # 验证文件类型
                if not validate_file_extension(file_filename, SUPPORTED_EXTENSIONS):
                    raise HTTPException(status_code=400, detail="不支持的文件类型")

                # 使用临时目录处理文件（处理完自动清理）
                with tempfile.TemporaryDirectory(prefix=f"report_{session_id}_") as temp_dir:
                    temp_path = Path(temp_dir)

                    # 保存文件到临时目录
                    file_title = get_file_title(Path(file_filename))
                    file_ext = '.' + file_filename.split('.')[-1].lower()
                    file_path = temp_path / f"{file_title}{file_ext}"

                    with open(file_path, "wb") as f:
                        f.write(file_content_bytes)

                    # 提取文本（图片也在临时目录，处理完自动清理）
                    extracted_text, _ = await extract_text_and_images(file_path, temp_path)
                    content_material = extracted_text
                # 临时目录在这里自动删除

                yield _format_sse(SSEEventType.SEARCH_DONE, {
                    "message": f"文件解析完成，提取 {len(extracted_text)} 字符",
                    "type": "file",
                    "char_count": len(extracted_text)
                })

                logger.info(f"[REPORT-V2][SID:{session_id}] 文件解析完成: {len(extracted_text)} 字符")

            # 1.2 博查搜索（如果启用且无文件）
            if use_search and not file_content_bytes:
                yield _format_sse(SSEEventType.SEARCH_START, {
                    "message": "正在搜索相关资料...",
                    "type": "search",
                    "query": query
                })
                
                try:
                    search_service = get_bocha_search_service()
                    search_type_enum = BochaSearchType.AI if search_type == "ai" else BochaSearchType.WEB
                    
                    search_result = await search_service.search(
                        query=query,
                        search_type=search_type_enum,
                        top_k=15,
                        answer=True,
                        summary=True,
                        count=15,
                    )
                    
                    if search_result.web_pages:
                        content_material = search_service.format_search_result_for_summary(
                            web_pages=search_result.web_pages,
                            images=search_result.images,
                        )
                        
                        # 构建来源列表供前端显示
                        sources = [
                            {
                                "id": idx,
                                "title": page.title,
                                "url": page.url,
                                "snippet": page.snippet or page.summary or "",
                                "site_name": page.site_name or ""
                            }
                            for idx, page in enumerate(search_result.web_pages, start=1)
                        ]

                        yield _format_sse(SSEEventType.SEARCH_DONE, {
                            "message": f"搜索完成，找到 {len(search_result.web_pages)} 条结果",
                            "type": "search",
                            "result_count": len(search_result.web_pages),
                            "sources": sources
                        })
                        
                        logger.info(f"[REPORT-V2][SID:{session_id}] 搜索完成: {len(search_result.web_pages)} 条结果")
                    else:
                        yield _format_sse(SSEEventType.SEARCH_DONE, {
                            "message": "未找到相关搜索结果",
                            "type": "search",
                            "result_count": 0
                        })
                        
                except BochaSearchError as e:
                    # 搜索失败是严重错误，需要终止流程
                    error_config = get_error_config(ReportErrorCode.SEARCH_FAILED)
                    ReportError.log_error(
                        session_id=session_id,
                        error_code=ReportErrorCode.SEARCH_FAILED,
                        severity=error_config["severity"],
                        message="搜索服务调用失败",
                        exception=e
                    )
                    yield _format_sse(SSEEventType.ERROR, ReportError.format_sse_error(
                        error_code=ReportErrorCode.SEARCH_FAILED,
                        message=error_config["user_message"],
                        stage="search"
                    ))
                    return
            
            # 检查是否有素材
            if not content_material:
                yield _format_sse(SSEEventType.ERROR, {
                    "message": "没有获取到任何素材，请上传文件或启用搜索",
                    "stage": "material"
                })
                return

            # 创建输出目录（用于保存 app.html）
            current_file = Path(__file__)
            output_base_dir = current_file.parent.parent.parent.parent / "data" / "output" / "reports"
            output_base_dir.mkdir(parents=True, exist_ok=True)
            output_dir = output_base_dir / session_id
            output_dir.mkdir(exist_ok=True)

            # ========== 阶段2: 直接生成HTML报告（V3优化：一步式生成 + 提前搜图）==========
            yield _format_sse(SSEEventType.GENERATE_START, {
                "message": "正在生成报告..."
            })

            # ========== 立即启动交互式应用生成任务（与HTML生成并行）==========
            app_task = asyncio.create_task(
                gen_app(content_material, query, model, output_dir, session_id)
            )
            logger.info(f"[REPORT-V3][SID:{session_id}] 交互式应用生成任务已启动（并行）")

            # 流式生成 HTML，使用滑动缓冲区实时检测占位符并提前启动图片搜索
            full_html_content = ""
            sliding_buffer = ""  # 滑动缓冲区（最近300字符，用于检测跨chunk的占位符）
            detected_placeholder_ids = set()  # 已检测到的占位符ID（避免重复搜索）
            pending_search_tasks = []  # 进行中的异步搜索任务
            sent_image_ids = set()  # 记录已发送的图片ID，避免重复发送

            # 获取图片搜索器（在流式开始前获取，供所有搜索任务共用）
            searcher = _get_image_searcher()
            used_urls: set = set()  # 用于去重

            async def _search_single_image_task(placeholder: Dict[str, Any]) -> Optional[Dict[str, Any]]:
                """单个图片搜索任务（供异步调用）"""
                nonlocal used_urls
                try:
                    placeholder_id = placeholder["id"]
                    alt_text = placeholder["alt"]
                    domain = placeholder["domain"]

                    # 解析搜索词
                    parsed = _parse_image_title(f"{alt_text}|{domain}" if domain else alt_text)
                    search_words = parsed["search_words"]
                    all_words = parsed["all_words"]

                    if not search_words:
                        logger.warning(f"[REPORT-V3][SID:{session_id}] 占位符{placeholder_id}没有有效搜索词")
                        return None

                    # 搜索图片
                    result = await _search_with_multiple_words(
                        searcher=searcher,
                        search_words=search_words,
                        all_words=all_words,
                        domain=domain,
                        user_query=query,
                        timeout=10.0,
                        exclude_urls=used_urls
                    )

                    if result:
                        url = result.get("url")  # 代理 URL（用于前端显示）
                        original_url = result.get("original_url")  # 原始 URL（用于去重）
                        hostpage_name = result.get("hostpage_name", "")

                        if original_url:
                            used_urls.add(original_url)  # ✅ 使用原始 URL 去重，避免重复选中相同图片

                            # 保留 LLM 原始描述，hostPage 信息只用于评分和筛选
                            # 不再用 hostPage name 替换描述
                            logger.info(f"[REPORT-V3][SID:{session_id}] 图片{placeholder_id}选中: LLM描述='{alt_text}', hostPage='{hostpage_name[:30]}...' (用于评分)" if hostpage_name else f"[REPORT-V3][SID:{session_id}] 图片{placeholder_id}选中: LLM描述='{alt_text}'")

                            return {
                                "placeholder_id": placeholder_id,
                                "url": url,  # 返回代理 URL
                                "alt": alt_text,  # 直接使用 LLM 原始描述
                                "original_alt": alt_text,
                                "hostpage_name": hostpage_name  # 保留用于日志（可选）
                            }

                    # 搜索失败，返回失败标记
                    logger.warning(f"[REPORT-V3][SID:{session_id}] 图片{placeholder_id}搜索失败（所有降级级别都失败）")
                    return {
                        "placeholder_id": placeholder_id,
                        "failed": True
                    }
                except Exception as e:
                    # 图片搜索失败不影响主流程，仅记录日志
                    error_config = get_error_config(ReportErrorCode.IMAGE_SEARCH_FAILED)
                    ReportError.log_error(
                        session_id=session_id,
                        error_code=ReportErrorCode.IMAGE_SEARCH_FAILED,
                        severity=error_config["severity"],
                        message=f"图片{placeholder['id']}搜索异常",
                        exception=e,
                        extra={"placeholder_id": placeholder['id'], "alt": placeholder.get('alt')}
                    )
                    return {
                        "placeholder_id": placeholder['id'],
                        "failed": True
                    }

            async for chunk in _generate_html_stream_v3(
                search_context=content_material,
                query=query,
                model=model,
                session_id=session_id,
                request_id=request_id
            ):
                yield _format_sse(SSEEventType.CONTENT, {
                    "content": chunk
                })
                full_html_content += chunk

                # 滑动缓冲区检测：保留最近300字符，检测完整的img标签
                sliding_buffer = (sliding_buffer + chunk)[-300:]
                new_placeholders = _extract_image_placeholders_from_html(sliding_buffer)

                for p in new_placeholders:
                    if p["id"] not in detected_placeholder_ids:
                        detected_placeholder_ids.add(p["id"])
                        logger.info(f"[REPORT-V3][SID:{session_id}] 检测到占位符{p['id']}，立即启动搜索: alt='{p['alt'][:20]}...'")
                        # 立即启动异步搜索任务（不阻塞流式输出）
                        task = asyncio.create_task(_search_single_image_task(p))
                        pending_search_tasks.append(task)

                # ========== 实时检查并发送已完成的图片URL ==========
                for task in pending_search_tasks[:]:  # 使用切片避免在迭代时修改列表
                    if task.done() and task not in sent_image_ids:
                        try:
                            result = task.result()
                            if result and result['placeholder_id'] not in sent_image_ids:
                                # 检查是否是失败的结果
                                if result.get('failed'):
                                    # 发送 image_failed 事件
                                    yield _format_sse(SSEEventType.IMAGE_FAILED, {
                                        "placeholder_id": result['placeholder_id']
                                    })
                                    sent_image_ids.add(result['placeholder_id'])
                                    logger.info(f"[REPORT-V3][SID:{session_id}] 图片搜索失败通知: id={result['placeholder_id']}")
                                else:
                                    # 发送 image_ready 事件
                                    yield _format_sse(SSEEventType.IMAGE_READY, result)
                                    sent_image_ids.add(result['placeholder_id'])
                                    logger.info(f"[REPORT-V3][SID:{session_id}] 图片实时发送: id={result['placeholder_id']}, url={result['url'][:50]}...")
                        except Exception as e:
                            # 图片搜索任务异常，不影响主流程
                            error_config = get_error_config(ReportErrorCode.IMAGE_SEARCH_FAILED)
                            ReportError.log_error(
                                session_id=session_id,
                                error_code=ReportErrorCode.IMAGE_SEARCH_FAILED,
                                severity=error_config["severity"],
                                message="图片搜索任务异常（流式阶段）",
                                exception=e
                            )

            logger.info(f"[REPORT-V3][SID:{session_id}] HTML生成完成，流式过程中已启动 {len(pending_search_tasks)} 个搜索任务")

            # 流式完成后，从完整HTML中补充检测遗漏的占位符
            final_placeholders = _extract_image_placeholders_from_html(full_html_content)
            for p in final_placeholders:
                if p["id"] not in detected_placeholder_ids:
                    detected_placeholder_ids.add(p["id"])
                    logger.info(f"[REPORT-V3][SID:{session_id}] 补充检测到占位符{p['id']}，启动搜索")
                    task = asyncio.create_task(_search_single_image_task(p))
                    pending_search_tasks.append(task)

            # ========== 注入交互式应用占位符 ==========
            # 在 </body> 之前注入占位符
            if '</body>' in full_html_content:
                full_html_content = full_html_content.replace('</body>', f'{APP_PLACEHOLDER_HTML}</body>')
                logger.info(f"[REPORT-V3][SID:{session_id}] 已注入交互式应用占位符")
                # 发送占位符内容给前端
                yield _format_sse(SSEEventType.CONTENT, {
                    "content": APP_PLACEHOLDER_HTML
                })
            else:
                # 如果没有 </body> 标签，追加到末尾
                full_html_content += APP_PLACEHOLDER_HTML
                logger.info(f"[REPORT-V3][SID:{session_id}] 已在HTML末尾追加交互式应用占位符")
                yield _format_sse(SSEEventType.CONTENT, {
                    "content": APP_PLACEHOLDER_HTML
                })

            logger.info(f"[REPORT-V3][SID:{session_id}] 共 {len(pending_search_tasks)} 个图片搜索任务，已发送 {len(sent_image_ids)} 个，等待剩余完成...")

            # ========== 等待剩余未完成的图片搜索任务，逐个返回结果 ==========
            if pending_search_tasks:
                for task in asyncio.as_completed(pending_search_tasks):
                    try:
                        result = await task
                        if result and result['placeholder_id'] not in sent_image_ids:
                            # 检查是否是失败的结果
                            if result.get('failed'):
                                # 发送 image_failed 事件
                                yield _format_sse(SSEEventType.IMAGE_FAILED, {
                                    "placeholder_id": result['placeholder_id']
                                })
                                sent_image_ids.add(result['placeholder_id'])
                                logger.info(f"[REPORT-V3][SID:{session_id}] 图片搜索失败通知（补发）: id={result['placeholder_id']}")
                            else:
                                # 发送 image_ready 事件
                                yield _format_sse(SSEEventType.IMAGE_READY, result)
                                sent_image_ids.add(result['placeholder_id'])
                                logger.info(f"[REPORT-V3][SID:{session_id}] 图片补发: id={result['placeholder_id']}, url={result['url'][:50]}...")
                    except Exception as e:
                        # 图片搜索任务异常（补发阶段），不影响主流程
                        error_config = get_error_config(ReportErrorCode.IMAGE_SEARCH_FAILED)
                        ReportError.log_error(
                            session_id=session_id,
                            error_code=ReportErrorCode.IMAGE_SEARCH_FAILED,
                            severity=error_config["severity"],
                            message="图片搜索任务异常（补发阶段）",
                            exception=e
                        )

            # ========== 等待交互式应用生成完成 ==========
            app_generated = False
            try:
                app_generated = await app_task
                if app_generated:
                    logger.info(f"[REPORT-V3][SID:{session_id}] 交互式应用已就绪")
                    # 发送 app_ready 事件
                    app_iframe_url = f"{REPORT_API_BASE_URL}/api/report/app/{session_id}"
                    yield _format_sse(SSEEventType.APP_READY, {
                        "app_url": app_iframe_url,
                        "iframe_template": IFRAME_HTML_TEMPLATE.substitute(app_iframe_url=app_iframe_url)
                    })
                else:
                    logger.info(f"[REPORT-V3][SID:{session_id}] 无需生成交互应用")
                    # 发送 app_ready: false 事件
                    yield _format_sse(SSEEventType.APP_READY, {
                        "app_url": None
                    })
            except Exception as app_error:
                logger.error(f"[REPORT-V3][SID:{session_id}] 等待app任务失败: {str(app_error)}")
                # 发送 app_ready: false 事件
                yield _format_sse(SSEEventType.APP_READY, {
                    "app_url": None
                })

            # ========== 完成 ==========
            yield _format_sse(SSEEventType.DONE, {
                "message": "报告生成完成",
                "session_id": session_id
            })

            logger.info(f"[REPORT-V3][SID:{session_id}] 报告生成完成")
            
        except Exception as e:
            # 兜底错误处理：捕获所有未处理的异常
            error_config = get_error_config(ReportErrorCode.UNKNOWN_ERROR)
            ReportError.log_error(
                session_id=session_id,
                error_code=ReportErrorCode.UNKNOWN_ERROR,
                severity=error_config["severity"],
                message="报告生成过程中发生未知错误",
                exception=e
            )
            yield _format_sse(SSEEventType.ERROR, ReportError.format_sse_error(
                error_code=ReportErrorCode.UNKNOWN_ERROR,
                message=error_config["user_message"],
                stage="unknown"
            ))
    
    return StreamingResponse(
        generate_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Access-Control-Allow-Origin": "*",
        }
    )





# ========== V3 新增函数：一步式HTML生成 + 异步图片 ==========

async def _generate_html_stream_v3(
    search_context: str,
    query: str,
    model: str,
    session_id: str,
    request_id: str
):
    """
    V3 一步式流式生成 HTML 报告
    直接从搜索结果生成HTML，不再经过Markdown中间步骤
    """
    try:
        actual_model = _get_actual_model(model)

        # 使用新的 V3 提示词（搜索结果 → HTML）
        system_prompt, user_prompt = get_report_prompt_v3(query, search_context)

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]

        # 记录请求
        asyncio.create_task(log_llm_request(
            model=actual_model,
            messages=messages,
            session_id=session_id,
            request_id=f"{request_id}_html_v3",
            temperature=0.5,
            max_tokens=16384,
            stream=True
        ))

        llm_start = time.time()
        client = create_openai_client(actual_model)

        logger.info(f"[REPORT-V3][SID:{session_id}] 调用 LLM 直接生成 HTML，模型: {actual_model}")

        # 流式调用
        response = await client.chat.completions.create(
            model=actual_model,
            messages=messages,
            temperature=0.5,
            max_tokens=16384,
            stream=True,
        )

        full_content = ""
        finish_reason = "stop"

        async for chunk in response:
            finish_reason = chunk.choices[0].finish_reason or finish_reason
            delta = chunk.choices[0].delta.content or ""
            if delta:
                full_content += delta
                yield delta

        llm_duration = (time.time() - llm_start) * 1000

        # 记录响应
        asyncio.create_task(log_llm_response(
            response=full_content,
            duration_ms=llm_duration,
            session_id=session_id,
            request_id=f"{request_id}_html_v3",
            finish_reason=finish_reason,
            is_stream=True
        ))

        logger.info(f"[REPORT-V3][SID:{session_id}] HTML 生成完成，耗时: {llm_duration:.0f}ms, 字符数: {len(full_content)}")

    except Exception as e:
        # LLM生成失败是严重错误，但不应返回HTML错误页面
        # 应该通过SSE ERROR事件通知前端
        error_config = get_error_config(ReportErrorCode.LLM_FAILED)
        ReportError.log_error(
            session_id=session_id,
            error_code=ReportErrorCode.LLM_FAILED,
            severity=error_config["severity"],
            message="HTML生成失败",
            exception=e
        )
        # 注意：这里不能 yield ERROR事件，因为这是在生成器函数内部
        # 错误会被外层的 try-except 捕获并处理
        raise


def _extract_image_placeholders_from_html(html_chunk: str) -> List[Dict[str, Any]]:
    """
    从 HTML 片段中提取图片占位符信息

    支持格式：
    - <img src="IMAGE_PLACEHOLDER_1" alt="描述词|领域">
    - <img src="IMAGE_PLACEHOLDER_1" class="..." alt="描述词">
    - <img src="IMAGE_PLACEHOLDER_1">  （没有alt也能匹配）

    兼容 LLM 拼写错误：PLACEHOLDER / PACEHOLDER / PLACEHODLER 等

    返回: [{"id": 1, "alt": "描述词", "domain": "领域"}, ...]
    """
    if not html_chunk:
        return []

    placeholders = []

    # Step 1: 找到所有包含占位符的 img 标签
    # 匹配整个 img 标签
    img_pattern = re.compile(
        r'<img\s+[^>]*src=["\']IMAGE_P[LA]*CE?H?O?L?DER_(\d+)["\'][^>]*>',
        re.IGNORECASE
    )

    for img_match in img_pattern.finditer(html_chunk):
        placeholder_id = int(img_match.group(1))
        img_tag = img_match.group(0)

        # Step 2: 从 img 标签中提取 alt 属性（可选）
        alt_text = ""
        alt_pattern = re.compile(r'alt=["\']([^"\']*)["\']', re.IGNORECASE)
        alt_match = alt_pattern.search(img_tag)
        if alt_match:
            alt_text = alt_match.group(1) or ""

        # 解析 alt 中的领域标签
        domain = ""
        description = alt_text
        if "|" in alt_text:
            parts = alt_text.split("|", 1)
            description = parts[0].strip()
            domain = parts[1].strip() if len(parts) > 1 else ""

        placeholders.append({
            "id": placeholder_id,
            "alt": description,
            "domain": domain,
            "raw_alt": alt_text
        })

        logger.debug(f"[IMAGE-EXTRACT] 发现占位符: id={placeholder_id}, alt={alt_text[:30] if alt_text else '(无)'}")

    return placeholders


# ========== 图片搜索相关函数 ==========

def _get_image_searcher() -> BochaImageSearcher:
    """获取图片搜索器实例"""
    image_search_url = getattr(settings, "bocha_web_search_url", "") or "https://api.bocha.cn/v1/web-search"
    image_search_url = image_search_url.replace("web_search", "web-search")
    return BochaImageSearcher(api_key=settings.bocha_api_key, url=image_search_url)


def _parse_image_title(raw_title: str) -> Dict[str, Any]:
    """
    解析图片标题，支持自然语言描述（简化版）

    兼容两种格式：
    1. 自然语言：「兔朱迪和狐尼克」「动物城全景」
    2. 旧格式：「名词1 名词2|领域」（向后兼容）

    返回: {
        "search_words": ["词1", "词2"],  # 用于分别搜索
        "all_words": ["词1", "词2", ...],  # 用于打分
        "domain": ""  # 领域标签（可选）
    }

    例如:
    - "兔朱迪和狐尼克" → search_words=["兔朱迪和狐尼克"], all_words=["兔朱迪和狐尼克"]
    - "字节跳动抖音App" → search_words=["字节跳动抖音App"], all_words=["字节跳动抖音App"]
    - "乔布斯 iPhone|科技" → search_words=["乔布斯", "iPhone"], all_words=["乔布斯", "iPhone", "科技"]
    """
    raw_title = (raw_title or "").strip()
    if not raw_title:
        return {"search_words": [], "all_words": [], "domain": ""}

    # 解析领域标签（兼容旧格式）
    domain = ""
    subject_part = raw_title
    if "|" in raw_title:
        parts = raw_title.split("|", 1)
        subject_part = parts[0].strip()
        domain = parts[1].strip() if len(parts) > 1 else ""

    # 拆分词汇（按空格）
    words = [w.strip() for w in subject_part.split() if w.strip()]

    # 如果没有空格分隔，整个作为一个搜索词（自然语言描述）
    if not words:
        words = [subject_part] if subject_part else []
    elif len(words) == 1:
        # 只有一个词，直接使用
        words = [subject_part]

    # search_words: 用于搜索（最多2个）
    search_words = words[:2] if len(words) >= 2 else words

    # all_words: 所有词 + 领域（用于打分）
    all_words = words.copy()
    if domain and domain not in all_words:
        all_words.append(domain)

    return {
        "search_words": search_words,
        "all_words": all_words,
        "domain": domain
    }


def _extract_image_titles(content: str, max_titles: int = 2) -> List[Dict[str, Any]]:
    """
    从 Markdown 中提取图片占位符的标题，用作图片搜索关键词

    返回: [{
        "search_words": ["名词1", "名词2"],  # 前2个核心名词（用于分别搜索）
        "all_words": ["名词1", "名词2", "名词3", "领域"],  # 所有词（用于打分）
        "domain": "领域"  # 领域标签
    }, ...]

    支持 `名词1 名词2 名词3|领域` 格式:
    - ![乔布斯 iPhone 发布会|科技](IMAGE_PLACEHOLDER_1)

    兼容 LLM 拼写错误：PLACEHOLDER / PACEHOLDER / PLACEHODLER 等
    """
    if not content:
        return []
    # 宽松正则：IMAGE_P[L]A[C]EHOLDER_数字，兼容常见拼写错误
    pattern = re.compile(r"!\[(.*?)\]\(IMAGE_P[LA]*CE?H?O?L?DER_\d+\)", re.IGNORECASE)
    titles = []
    for match in pattern.finditer(content):
        raw_title = (match.group(1) or "").strip()
        if not raw_title:
            continue
        parsed = _parse_image_title(raw_title[:50])  # 限制长度
        if parsed["search_words"]:  # 至少有一个搜索词
            titles.append(parsed)
        if len(titles) >= max_titles:
            break
    return titles


def _replace_image_placeholders(content: str, images: List[Dict[str, str]], max_replace: int = 3) -> str:
    """
    按顺序替换 ![alt](IMAGE_PLACEHOLDER_X) 为 ![title](url)，并清理未替换的占位符
    images: [{"title": "显示标题", "url": "图片URL"}]

    - 同时替换 alt 文本和 URL
    - 兼容 LLM 拼写错误：PLACEHOLDER / PACEHOLDER 等
    """
    if not content:
        return content

    # 匹配完整的 Markdown 图片语法 ![alt](IMAGE_PLACEHOLDER_X)
    pattern = re.compile(r"!\[.*?\]\(IMAGE_P[LA]*CE?H?O?L?DER_(\d+)\)", re.IGNORECASE)
    matches = list(pattern.finditer(content))
    if not matches:
        return content

    result = content
    images = images or []

    # 按占位符编号顺序替换（从后往前替换，避免位置偏移）
    replaced_count = 0
    for match in reversed(matches):
        if replaced_count >= max_replace or replaced_count >= len(images):
            break

        # 根据占位符编号获取对应的图片（编号从1开始）
        placeholder_num = int(match.group(1))
        img_index = placeholder_num - 1

        if img_index < 0 or img_index >= len(images):
            # 如果编号超出范围，按顺序使用
            img_index = replaced_count

        if img_index < len(images):
            img = images[img_index]
            if img and img.get("url"):
                # 构建新的图片标签，使用 display 标题
                new_img = f'![{img.get("title", "")}]({img["url"]})'
                result = result[:match.start()] + new_img + result[match.end():]
                replaced_count += 1

    # 清理剩余未替换的占位符（包括整行 Markdown 图片语法）
    result = re.sub(
        r"!\[.*?\]\(IMAGE_P[LA]*CE?H?O?L?DER_\d+\)\s*",
        "",
        result,
        flags=re.IGNORECASE
    )

    return result


# 图片 URL 黑名单关键词（用于过滤二维码、图标等垃圾图片）
IMAGE_URL_BLACKLIST_KEYWORDS = [
    "qrcode", "qr", "twocode", "2dcode",  # 二维码
    "zxcode", "zx_code", "code_",         # 新华网二维码格式（zxcode = 资讯code）
    "wechat", "weixin", "weibo",           # 社交平台码
    "logo", "icon", "avatar", "badge",     # 小图标
    "favicon", "thumb",                    # 缩略图/图标
    "erweima",                             # 二维码拼音
    "_11n", "_22n", "_33n",               # 新华网缩略图格式（_11n = 小图）
    "_thumb", "_small", "_mini", "_s.",   # 通用缩略图标识
    "_120x120", "_150x150", "_200x200",   # 固定尺寸小图
]

# 图片域名黑名单（有防盗链或连接问题的域名）
IMAGE_DOMAIN_BLACKLIST = [
    # 防盗链域名
    "cri.cn",        # 中国国际广播电台 CDN，有防盗链
    "huaban.com",    # 花瓣网，有防盗链
    "zcool.cn",      # 站酷，有防盗链（匹配 zcool.cn 和 zcool.com.cn）
    "vcg.cn",        # 视觉中国，严格防盗链
    "vcg.com",       # 视觉中国，严格防盗链
    "cfp.cn",        # 视觉中国 CDN，严格防盗链
    "quanjing.com",  # 全景网，防盗链
    "tuchong.com",   # 图虫，防盗链
    "redocn.com",    # 红动中国，防盗链
    "51yuansu.com",  # 觅元素，防盗链
    "588ku.com",     # 千库网，防盗链
    "90sheji.com",   # 90设计，防盗链
    "ooopic.com",    # 我图网，防盗链
    "nipic.com",     # 昵图网，防盗链
    "qiantucdn.com", # 千图网，有防盗链
    "nximg.cn",      # 宁夏图片网，有防盗链（检测到 302 重定向到防盗链提示图）
    "dtstatic.com",  # 凤凰网 CDN，有防盗链（403 Forbidden，x-error-info: RefererWhite）
    "csdnimg.cn",    # CSDN 图床，有防盗链（403 Forbidden，只允许从 CSDN 域名访问）

    # 广告内容多的域名
    "itc.cn",        # 搜狐号（q1.itc.cn, q7.itc.cn 等），广告内容多

    # 低质量素材网站（基于 100 关键词系统测试结果，2025-12-15）
    "sucai999.com",  # 质量分 -2.25
    "ibaotu.com",    # 质量分 -1.69（包图网）
    "tusij.com",     # 质量分 -1.57（图司机）
    "616pic.com",    # 质量分 -1.50（图精灵）

    # 低质量内容网站（文档封面、招聘二维码等）
    "jianbiaoku.com",  # 建标库，图片多为建筑标准文档封面
    "chd.edu.cn",      # 长安大学，图片多为招聘信息中的二维码
]

# 图片域名白名单（优先选择这些域名的图片，评分时加分）
IMAGE_DOMAIN_WHITELIST = [
    "126.net",         # 网易，质量分 0.00，68 张图片
    "toutiaoimg.com",  # 今日头条，质量分 0.00，5 张图片
    "sohucs.com",      # 搜狐，质量分 0.00，3 张图片
]

# 图片文件大小限制（字节）
MIN_IMAGE_SIZE = 10 * 1024  # 10KB，过滤小图标/二维码
# MAX_IMAGE_SIZE 已移除，改为打分机制（大图降分但不过滤）

# hostPage 关键词黑名单（用于过滤素材网站、广告、版权保护页面）
HOSTPAGE_BLACKLIST_KEYWORDS = [
    # 素材网站关键词
    "素材", "模板", "图库", "下载", "免费下载", "高清下载",
    "正版图片下载", "图片下载", "原创图片下载",

    # 广告相关
    "广告", "推广", "赞助", "营销", "宣传",

    # 版权保护
    "VCG.COM", "视觉中国", "全景网", "图虫", "昵图网",
    "红动中国", "我图网", "千库网", "90设计", "觅元素",
    "摄图网", "包图网", "花瓣网", "站酷",

    # 其他不良标识
    "水印", "版权所有", "未经授权", "禁止转载",

    # 招标投标相关（文档封面、标书等）
    "招标", "投标", "中标", "标书", "招标公告",
    "标准", "规范", "GB", "国标", "行业标准",

    # 招聘就业相关（二维码、招聘海报等）
    "招聘", "就业", "应聘", "求职", "校园招聘",
    "二维码", "扫码", "扫一扫", "关注公众号",
]

# URL 评分：负面关键词（不相关领域，降权）
IMAGE_URL_NEGATIVE_KEYWORDS = [
    "sports", "sport", "game", "gaming",  # 体育/游戏
    "fashion", "beauty", "makeup",         # 时尚/美妆
    "food", "recipe", "cook",              # 美食
    "travel", "tour", "hotel",             # 旅游
    "music", "movie", "entertainment",     # 娱乐
    "cartoon", "anime", "comic",           # 动漫
]

# URL 评分：中文权威域名
IMAGE_CHINESE_TRUSTED_DOMAINS = [
    "xinhuanet", "chinadaily", "people.com.cn",  # 官方媒体
    "gov.cn", "cctv.com",                         # 政府/央视
    "sina.com.cn", "163.com", "sohu.com",         # 门户网站
    "qq.com", "baidu.com",                        # 大厂
    "vcg.com", "veer.com", "quanjing.com",        # 中国专业图库（视觉中国、Veer、全景网）
]

# URL 评分：国际图库
IMAGE_INTERNATIONAL_STOCKS = [
    "pixabay.com", "unsplash.com", "pexels.com", "500px.com",
    "gettyimages.com", "shutterstock.com",
]

def _is_trusted_domain(url: str) -> bool:
    """检查是否是权威域名（中文媒体或国际图库）"""
    url_lower = url.lower()
    # 中文权威媒体
    if any(domain in url_lower for domain in IMAGE_CHINESE_TRUSTED_DOMAINS):
        return True
    # 国际图库
    if any(stock in url_lower for stock in IMAGE_INTERNATIONAL_STOCKS):
        return True
    return False


def _extract_year_from_url(url: str) -> Optional[int]:
    """
    从 URL 中提取年份

    支持格式：
    - /2024/07/21/  → 2024
    - /20240721/    → 2024
    - _2024_07      → 2024
    - -2024-07      → 2024
    """
    if not url:
        return None

    patterns = [
        r'/(\d{4})/\d{1,2}/\d{1,2}/',   # /2024/07/21/
        r'/(\d{4})\d{2}\d{2}/',          # /20240721/
        r'[/_-](\d{4})[/_-]\d{1,2}',     # _2024_07 或 -2024-07
        r'/(\d{4})[/-]',                  # /2024/ 或 /2024-
    ]

    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            year = int(match.group(1))
            if 2000 <= year <= 2025:  # 合理年份范围
                return year
    return None


def _score_image_time(url: str) -> int:
    """
    时间新鲜度评分

    评分规则：
    - ≥2024: +5 (最新)
    - 2022-2023: +2 (较新)
    - <2022: 0 (不加分)
    """
    year = _extract_year_from_url(url)
    if not year:
        return 0

    if year >= 2024:
        return 5
    elif year >= 2022:
        return 2
    else:
        return 0


def _score_image_size(size_bytes: int) -> int:
    """
    图片大小评分

    评分规则：
    - 50-300KB（最佳）：+5分 - 清晰度好，加载快
    - 300-500KB（良好）：+3分 - 清晰度好，加载稍慢
    - 30-50KB（可接受）：+1分 - 清晰度一般
    - 10-30KB（太小）：-3分 - 可能是图标、二维码、文档封面
    - 500KB-1MB（较大）：0分 - 不加分不减分
    - 1-2MB（很大）：-3分 - 加载慢
    - >2MB（超大）：-5分 - 加载很慢
    - 未知大小：0分
    """
    if size_bytes <= 0:
        return 0  # 未知大小，不打分

    size_kb = size_bytes / 1024

    if 50 <= size_kb <= 300:
        return 5  # 最佳大小
    elif 300 < size_kb <= 500:
        return 3  # 良好
    elif 30 <= size_kb < 50:
        return 1  # 可接受
    elif 10 <= size_kb < 30:
        return -3  # 太小，可能是图标/二维码/文档封面
    elif 500 < size_kb <= 1024:
        return 0  # 较大，不加分不减分
    elif 1024 < size_kb <= 2048:
        return -3  # 很大，降分
    else:  # > 2MB
        return -5  # 超大，大幅降分


def _score_image(
    image_title: str,
    image_url: str,
    search_query: str,
    user_query: str = "",
    size_bytes: int = 0,
    hostpage_name: str = "",
    hostpage_summary: str = "",
    all_words: List[str] = None
) -> int:
    """
    综合评分 = hostPage 相关性 + 图片大小 + 时间新鲜度 + 域名分 + 负面词

    评分规则（优化后，避免重复计分）：
    1. hostPage 相关性：+20分/词（主要）- hostPage 标题包含 LLM 生成的关键词
       - 如果 hostpage_name 为空，降级到 image_title 评分
    2. 图片大小：-5 ~ +5分 - 50-300KB最佳(+5)，>2MB降分(-5)
    3. 时间新鲜度：+5/+2分 - ≥2024年+5，2022-2023年+2
    4. 域名评分：
       - 白名单域名：+10分（优先选择新闻网站等高质量来源）
       - 权威域名：+2分
    5. 负面词：-5分

    注意：由于 AI Search 返回的 image_title 通常等于 hostpage_name，
    为避免重复计分，移除了基于 image_title 的 Query 相关性和内容匹配评分。

    Args:
        image_title: 图片标题（博查 API 返回的 name 字段）
        image_url: 图片 URL
        search_query: 搜索关键词（图片标题中的词）
        user_query: 用户原始查询（如"介绍一下苹果公司"）
        size_bytes: 图片大小（字节），0表示未知
        hostpage_name: hostPage 的标题（AI Search 返回）
        hostpage_summary: hostPage 的摘要（AI Search 返回）
        all_words: LLM 生成的所有关键词（用于 hostPage 相关性评分）

    Returns:
        综合评分，分数越高越优先选择
    """
    score = 0
    url_lower = image_url.lower()
    all_words = all_words or []

    # ========== A. hostPage 内容相关性（主要评分维度）==========
    # 如果 hostPage 标题包含 LLM 生成的关键词，说明图片内容与描述高度相关
    # 注意：由于 AI Search 的 image_title 通常等于 hostpage_name，
    # 为避免重复计分，只使用 hostpage_name 评分

    if hostpage_name and all_words:
        hostpage_lower = hostpage_name.lower()
        matched_words = []
        match_score = 0

        for word in all_words:
            word_lower = word.lower().strip()
            if len(word_lower) < 2:
                continue

            # 策略1：完整匹配（优先）
            if word_lower in hostpage_lower:
                match_score += 20  # hostPage 匹配，主要评分维度
                matched_words.append(word)
            # 策略2：对于长词（>4字），尝试分词匹配（每个子词至少2字）
            elif len(word_lower) > 4:
                # 简单分词：每2-3个字作为一个子词
                sub_words = []
                for i in range(0, len(word_lower), 2):
                    if i + 2 <= len(word_lower):
                        sub_words.append(word_lower[i:i+2])
                    if i + 3 <= len(word_lower):
                        sub_words.append(word_lower[i:i+3])

                # 如果至少一半的子词匹配，给予部分分数
                matched_sub = [sw for sw in sub_words if sw in hostpage_lower]
                if len(matched_sub) >= len(sub_words) // 2:
                    match_score += 10  # 部分匹配，给一半分数
                    matched_words.append(f"{word}(部分)")

        if matched_words:
            score += match_score
            logger.info(f"[IMAGE-SCORE] hostPage匹配: +{match_score}分 (匹配词: {matched_words})")
            logger.debug(f"[IMAGE-SCORE] hostPage标题: {hostpage_name[:50]}...")

    elif all_words:
        # 降级逻辑：如果 hostpage_name 为空，使用 image_title 评分
        title_lower = (image_title or "").lower()
        if title_lower:
            matched_words = []
            for word in all_words:
                word_lower = word.lower().strip()
                if len(word_lower) >= 2 and word_lower in title_lower:
                    score += 20  # 降级到 image_title 评分
                    matched_words.append(word)

            if matched_words:
                logger.info(f"[IMAGE-SCORE] 降级-image_title匹配: +{len(matched_words)*20}分 (匹配词: {matched_words})")
                logger.debug(f"[IMAGE-SCORE] 图片标题: {image_title[:50]}...")

    # ========== B. 图片大小评分 ==========
    size_score = _score_image_size(size_bytes)
    if size_score != 0:
        score += size_score
        size_kb = size_bytes / 1024
        logger.debug(f"[IMAGE-SCORE] 图片大小: {size_kb:.0f}KB → {size_score:+d}")

    # ========== C. 时间新鲜度（URL 中提取年份）==========
    time_score = _score_image_time(image_url)
    if time_score > 0:
        score += time_score
        year = _extract_year_from_url(image_url)
        logger.debug(f"[IMAGE-SCORE] 时间新鲜度: {year}年 → +{time_score}")

    # ========== D. 域名评分（白名单 + 权威域名）==========
    # D1. 白名单域名（优先选择）
    for whitelist_domain in IMAGE_DOMAIN_WHITELIST:
        if whitelist_domain in url_lower:
            score += 10
            logger.info(f"[IMAGE-SCORE] 白名单域名: '{whitelist_domain}' → +10")
            break

    # D2. 权威域名（小加分）
    if _is_trusted_domain(url_lower):
        score += 2
        logger.debug(f"[IMAGE-SCORE] 权威域名 → +2")

    # ========== E. 通用负面词过滤 ==========
    for kw in IMAGE_URL_NEGATIVE_KEYWORDS:
        if kw in url_lower:
            score -= 5
            logger.debug(f"[IMAGE-SCORE] URL负面词: '{kw}' → -5")
            break  # 只扣一次

    return score


def _is_url_blacklisted(url: str) -> bool:
    """检查 URL 是否包含黑名单关键词或黑名单域名"""
    url_lower = url.lower()

    # 检查域名黑名单（从 MongoDB 加载）
    global blacklist_manager
    if blacklist_manager and blacklist_manager.is_blacklisted(url):
        domain = blacklist_manager.extract_domain(url)
        logger.debug(f"[IMAGE-FILTER] URL 包含黑名单域名 '{domain}': {url[:60]}...")
        return True

    # 检查关键词黑名单（保持硬编码，用于过滤二维码、图标等）
    for keyword in IMAGE_URL_BLACKLIST_KEYWORDS:
        if keyword in url_lower:
            logger.debug(f"[IMAGE-FILTER] URL 包含黑名单关键词 '{keyword}': {url[:60]}...")
            return True

    return False


def _is_hostpage_blacklisted(hostpage_name: str) -> bool:
    """
    检查 hostPage 标题是否包含黑名单关键词
    用于过滤素材网站、广告、版权保护页面等

    Args:
        hostpage_name: hostPage 的标题

    Returns:
        True 表示应该过滤，False 表示可以使用
    """
    if not hostpage_name:
        return False

    hostpage_lower = hostpage_name.lower()

    for keyword in HOSTPAGE_BLACKLIST_KEYWORDS:
        if keyword.lower() in hostpage_lower:
            logger.info(f"[IMAGE-FILTER] hostPage 包含黑名单关键词 '{keyword}': {hostpage_name[:60]}...")
            return True

    return False


async def _check_image_url_valid(url: str, timeout: float = 2.0) -> tuple[bool, int]:
    """
    校验图片 URL 是否有效，并返回图片大小
    - HTTP 200
    - Content-Type 包含 image
    - Content-Length >= 10KB（过滤小图标/二维码）
    - URL 不包含黑名单关键词
    - URL 不是音频相关页面

    Returns:
        (是否有效, 图片大小字节数)，大小为0表示未知
    """
    if not url:
        logger.warning(f"[IMAGE-FILTER] URL为空")
        return False, 0

    # 1. 过滤音频相关的 URL（音乐页面、音频文件封面等）
    audio_keywords = ['/music/', '/audio/', '/sound-effects/', '/sound-effect/', '/sounds/']
    if any(keyword in url.lower() for keyword in audio_keywords):
        logger.warning(f"[IMAGE-FILTER] URL是音频相关页面: {url[:80]}...")
        return False, 0

    # 2. 先检查 URL 黑名单（无需网络请求）
    if _is_url_blacklisted(url):
        logger.warning(f"[IMAGE-FILTER] URL在黑名单中: {url[:80]}...")
        return False, 0

    try:
        import httpx
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.head(url, follow_redirects=True)
            if resp.status_code != 200:
                logger.warning(f"[IMAGE-FILTER] HTTP状态码 {resp.status_code}: {url[:80]}...")
                return False, 0

            # 2. 检查 Content-Type
            content_type = resp.headers.get("content-type", "")
            if content_type and "image" not in content_type.lower() and "octet-stream" not in content_type.lower():
                logger.warning(f"[IMAGE-FILTER] Content-Type不是图片 ({content_type}): {url[:80]}...")
                return False, 0

            # 3. 检查 Content-Disposition（过滤强制下载的图片）
            content_disp = resp.headers.get("content-disposition", "")
            if "attachment" in content_disp.lower():
                logger.warning(f"[IMAGE-FILTER] 图片被设置为强制下载: {url[:80]}...")
                return False, 0

            # 4. 检查 Content-Length（只过滤太小的图片，大图不过滤）
            content_length = resp.headers.get("content-length", "")
            size = 0
            if content_length:
                try:
                    size = int(content_length)
                    if size < MIN_IMAGE_SIZE:
                        logger.warning(f"[IMAGE-FILTER] 图片太小 ({size} bytes < {MIN_IMAGE_SIZE}): {url[:80]}...")
                        return False, 0
                    # 大图不再过滤，改为在打分时降分
                except ValueError:
                    pass  # 无法解析大小，不过滤
            else:
                # 5. 如果没有 Content-Length，发起 GET 请求读取部分数据检查实际大小
                logger.info(f"[IMAGE-FILTER] 没有 Content-Length，发起 GET 请求检查: {url[:80]}...")
                try:
                    get_resp = await client.get(url, follow_redirects=True)
                    if get_resp.status_code != 200:
                        logger.warning(f"[IMAGE-FILTER] GET请求失败，状态码 {get_resp.status_code}: {url[:80]}...")
                        return False, 0

                    # 读取实际内容大小
                    size = len(get_resp.content)
                    if size < MIN_IMAGE_SIZE:
                        logger.warning(f"[IMAGE-FILTER] 实际图片太小 ({size} bytes < {MIN_IMAGE_SIZE}): {url[:80]}...")
                        return False, 0
                    # 大图不再过滤，改为在打分时降分
                except Exception as e:
                    logger.warning(f"[IMAGE-FILTER] GET 请求异常: {url[:80]}... - {e}")
                    return False, 0

            size_kb = size / 1024 if size > 0 else 0
            logger.info(f"[IMAGE-FILTER] ✅ 图片验证通过: {size_kb:.0f}KB, {url[:80]}...")
            return True, size
    except Exception as e:
        logger.warning(f"[IMAGE-FILTER] 验证异常: {url[:80]}... - {e}")
        return False, 0


def _simplify_search_title(title: str) -> str:
    """
    简化图片搜索标题，提取核心名词，去除修饰词和动作描述
    例如: "库里三分投篮瞬间" → "库里 投篮"
         "AI技术改变医疗行业" → "AI 医疗"
    """
    import re

    # 需要移除的修饰词/动作词（按优先级排序）
    remove_patterns = [
        r"瞬间|时刻|场景|场面|画面|现场|实况",  # 时间/场景修饰
        r"展示|呈现|体现|彰显|凸显",  # 展示类动词
        r"精彩|震撼|惊艳|壮观|宏伟",  # 形容词
        r"正在|即将|已经|曾经",  # 时态词
        r"进行|开展|实施|推进",  # 进行类动词
        r"改变|影响|推动|引领|革新",  # 变化类动词
        r"的|之|与|和|及",  # 连接词
    ]

    result = title
    for pattern in remove_patterns:
        result = re.sub(pattern, " ", result)

    # 清理多余空格
    result = re.sub(r"\s+", " ", result).strip()

    # 如果简化后太短（<2字），保留原标题
    if len(result) < 2:
        return title

    # 如果简化后仍然太长（>10字），只保留前10字
    if len(result) > 10:
        result = result[:10]

    logger.debug(f"[IMAGE-SEARCH] 简化搜索词: '{title}' → '{result}'")
    return result


async def _search_single_word(
    searcher: BochaImageSearcher,
    word: str,
    domain: str,
    timeout: float = 10.0,
    count: int = 5
) -> List[Dict[str, Any]]:
    """
    搜索单个词，返回候选图片列表（每张图标记来源词）

    Args:
        searcher: 图片搜索器
        word: 搜索词（单个名词）
        domain: 领域标签
        timeout: 超时时间
        count: 返回数量

    Returns:
        [{"url": "...", "image_title": "...", "source_word": "..."}]
    """
    # 拼接搜索词：名词 + 领域
    search_query = f"{word} {domain}".strip() if domain else word

    try:
        raw_results = await asyncio.wait_for(
            asyncio.to_thread(searcher.search, search_query, "all", count),
            timeout=timeout
        )

        candidates = []
        if raw_results:
            for item in raw_results:
                if isinstance(item, dict):
                    url = item.get("url") or item.get("thumbnail_url")
                    image_title = item.get("title") or ""
                    hostpage_name = item.get("hostpage_name", "")

                    # 过滤：URL 黑名单 + hostPage 黑名单
                    if url and not _is_url_blacklisted(url) and not _is_hostpage_blacklisted(hostpage_name):
                        candidates.append({
                            "url": url,
                            "image_title": image_title,
                            "source_word": word,  # 标记来源词
                            "hostpage_name": hostpage_name,      # hostPage 标题
                            "hostpage_summary": item.get("hostpage_summary", ""), # hostPage 摘要
                        })

        logger.info(f"[IMAGE-SEARCH] 搜索'{search_query}'，返回 {len(candidates)} 张候选图")
        return candidates

    except asyncio.TimeoutError:
        logger.warning(f"[IMAGE-SEARCH] 搜索超时: {search_query}")
        return []
    except Exception as e:
        logger.warning(f"[IMAGE-SEARCH] 搜索失败: {search_query}, error={e}")
        return []


def _degrade_search_word(word: str) -> List[str]:
    """
    生成搜索词的降级版本列表

    策略：
    - Level 1: 原词（如"黑人灵歌演唱"）
    - Level 2: 去掉最后一个字（如"黑人灵歌"）
    - Level 3: 只保留前半部分（如"黑人"）

    Args:
        word: 原始搜索词

    Returns:
        降级词列表，从具体到通用
    """
    if not word:
        return []

    degraded = [word]  # Level 1: 原词

    # Level 2: 去掉最后一个字
    if len(word) > 2:
        degraded.append(word[:-1])

    # Level 3: 只保留前半部分（至少2个字）
    if len(word) > 3:
        mid = len(word) // 2
        if mid >= 2:
            degraded.append(word[:mid])

    return degraded


async def _search_with_multiple_words(
    searcher: BochaImageSearcher,
    search_words: List[str],
    all_words: List[str],
    domain: str,
    user_query: str = "",
    timeout: float = 10.0,
    exclude_urls: Optional[set] = None
) -> Optional[Dict[str, str]]:
    """
    并行搜索多个词，合并去重后统一打分，返回最高分的有效图片

    支持搜索词降级：如果第一次搜索失败，会自动降级搜索词重试，最终退回到用户查询主体

    Args:
        searcher: 图片搜索器
        search_words: 搜索词列表（前2个核心名词，用于分别搜索）
        all_words: 所有词列表（用于打分）
        domain: 领域标签
        user_query: 用户原始查询（用于 Query 相关性加分）
        timeout: 超时时间
        exclude_urls: 需要排除的 URL 集合

    Returns:
        {
            "title": "显示标题(来源词)",
            "url": "图片URL",
            "hostpage_name": "网页标题",
            "hostpage_summary": "网页摘要"
        } 或 None
    """
    exclude_urls = exclude_urls or set()

    if not search_words:
        return None

    # 生成降级搜索词列表
    # 对每个搜索词生成降级版本，然后逐级尝试
    degraded_levels = []
    max_levels = max(len(_degrade_search_word(word)) for word in search_words)

    for level in range(max_levels):
        level_words = []
        for word in search_words:
            degraded = _degrade_search_word(word)
            if level < len(degraded):
                level_words.append(degraded[level])
        if level_words:
            degraded_levels.append(level_words)

    # 最后一级：使用用户查询主体
    if user_query:
        # 提取用户查询的主体词（前2-3个字）
        query_main = user_query.strip()[:6] if len(user_query) > 3 else user_query.strip()
        if query_main and query_main not in [w for level in degraded_levels for w in level]:
            degraded_levels.append([query_main])

    # 1. 逐级尝试搜索（从具体到通用）
    valid_candidates = []

    for level_idx, current_words in enumerate(degraded_levels):
        if level_idx > 0:
            logger.info(f"[IMAGE-SEARCH-DEGRADE] Level {level_idx+1}: 降级搜索词 {current_words}")

        # 1.1 并行搜索当前级别的词
        search_tasks = [
            _search_single_word(searcher, word, domain, timeout, count=5)
            for word in current_words
        ]

        results = await asyncio.gather(*search_tasks, return_exceptions=True)

        # 1.2 合并所有候选图片（去重）
        all_candidates = []
        seen_urls = set()

        for result in results:
            if isinstance(result, Exception):
                continue
            for candidate in result:
                url = candidate.get("url")
                if url and url not in seen_urls and url not in exclude_urls:
                    seen_urls.add(url)
                    all_candidates.append(candidate)

        if not all_candidates:
            logger.debug(f"[IMAGE-SEARCH] Level {level_idx+1} 没有返回候选图片: {current_words}")
            continue  # 尝试下一级

        # 1.3 验证图片并获取大小
        scoring_query = " ".join(all_words)

        for candidate in all_candidates:
            url = candidate["url"]
            is_valid, size_bytes = await _check_image_url_valid(url)
            if is_valid:
                candidate["size_bytes"] = size_bytes
                valid_candidates.append(candidate)
            else:
                logger.debug(f"[IMAGE-SEARCH] 图片无效，跳过: {url[:60]}...")

        if not valid_candidates:
            logger.debug(f"[IMAGE-SEARCH] Level {level_idx+1} 所有候选图片都无效: {current_words}")
            continue  # 尝试下一级

        # 1.4 对有效图片打分（包含大小评分 + hostPage 相关性）
        for candidate in valid_candidates:
            score = _score_image(
                candidate["image_title"],
                candidate["url"],
                scoring_query,
                user_query,
                candidate.get("size_bytes", 0),
                candidate.get("hostpage_name", ""),      # 新增：hostPage 标题
                candidate.get("hostpage_summary", ""),   # 新增：hostPage 摘要
                all_words                                 # 新增：LLM 生成的所有关键词
            )
            candidate["score"] = score

        # 1.5 按分数排序（高分优先）
        valid_candidates.sort(key=lambda x: x["score"], reverse=True)

        logger.info(f"[IMAGE-SEARCH] Level {level_idx+1} 成功! 有效候选图片 {len(valid_candidates)} 张，搜索词: {current_words}, Query: '{user_query[:20]}...'")
        for i, c in enumerate(valid_candidates[:5]):
            size_kb = c.get("size_bytes", 0) / 1024
            hostpage_preview = c.get("hostpage_name", "")[:30] if c.get("hostpage_name") else "(无)"
            logger.info(f"  [{i+1}] 分数:{c['score']:+3d} | 大小:{size_kb:.0f}KB | 来源:'{c['source_word']}' | hostPage:'{hostpage_preview}' | URL:{c['url'][:40]}...")

        # 1.6 返回最高分的图片（包含 hostPage 信息）
        best_candidate = valid_candidates[0]
        display_title = best_candidate["source_word"]
        selected_url = best_candidate["url"]
        logger.info(f"[IMAGE-SEARCH] 选中图片(分数:{best_candidate['score']:+d}, 来源:{display_title}): {selected_url[:60]}...")

        # 1.7 异步检测防盗链（不阻塞主流程）
        global blacklist_manager, anti_hotlink_detector
        if blacklist_manager and anti_hotlink_detector:
            asyncio.create_task(
                anti_hotlink_detector.detect_and_blacklist(selected_url, blacklist_manager)
            )
            logger.debug(f"[IMAGE-SEARCH] 已启动异步防盗链检测任务: {selected_url[:60]}...")

        # 1.8 包装成代理 URL（绕过防盗链，用于报告生成和保存长图）
        from urllib.parse import quote
        import os

        # 从环境变量获取后端地址（与前端配置保持一致）
        # NEXT_PUBLIC_API_URL 格式：http://localhost:8079/agentV2/general-agent/vibe-coding/backend
        api_url = os.getenv("NEXT_PUBLIC_API_URL", "http://localhost:8079/agentV2/general-agent/vibe-coding/backend")
        proxy_url = f"{api_url}/api/report/proxy-image?url={quote(selected_url)}"
        logger.info(f"[IMAGE-SEARCH] 返回代理 URL: {proxy_url[:80]}...")

        return {
            "title": display_title,
            "url": proxy_url,  # 返回代理 URL
            "original_url": selected_url,  # 保留原始 URL（用于日志和调试）
            "hostpage_name": best_candidate.get("hostpage_name", ""),
            "hostpage_summary": best_candidate.get("hostpage_summary", "")
        }

    # 2. 所有级别都失败
    logger.warning(f"[IMAGE-SEARCH] 所有降级级别都失败，原始搜索词: {search_words}")
    return None


async def _process_image_placeholders(
    markdown_content: str,
    session_id: str,
    request_id: str,
    user_query: str = "",
    timeout: float = 10.0
) -> Tuple[str, int]:
    """
    处理 Markdown 中的图片占位符（并行搜索多词 + 去重 + 智能排序 + Query 相关性）

    流程：
    1. 解析占位符，提取 search_words（前2个核心名词）、all_words（所有词）、domain（领域）
    2. 对每个占位符，并行搜索 search_words 中的每个词
    3. 合并去重，用 all_words + user_query 统一打分（Query 相关性加分）
    4. 选最高分的有效图片，显示标题用来源词（source_word）

    Args:
        markdown_content: 包含占位符的 Markdown 内容
        session_id: 会话 ID
        request_id: 请求 ID
        user_query: 用户原始查询（用于 Query 相关性加分）
        timeout: 单次搜索超时时间（秒）

    Returns:
        (处理后的内容, 替换的图片数量)
    """
    # 提取占位符中的标题信息
    # 返回格式: [{"search_words": [...], "all_words": [...], "domain": "..."}, ...]
    title_infos = _extract_image_titles(markdown_content, max_titles=2)
    if not title_infos:
        logger.info(f"[REPORT-V2][SID:{session_id}] 未发现图片占位符，跳过图片搜索")
        return markdown_content, 0

    logger.info(f"[REPORT-V2][SID:{session_id}] 开始搜索 {len(title_infos)} 张图片（并行多词搜索，Query:'{user_query[:20]}...'）:")
    for i, info in enumerate(title_infos):
        logger.info(f"  图片{i+1}: search_words={info['search_words']}, all_words={info['all_words']}, domain={info['domain']}")

    start_time = time.time()
    searcher = _get_image_searcher()

    # 串行处理每个占位符（占位符之间串行，词搜索之间并行）
    # 支持去重（后一张图排除前面已用的 URL）
    images = []
    used_urls: set = set()

    for i, title_info in enumerate(title_infos):
        search_words = title_info["search_words"]
        all_words = title_info["all_words"]
        domain = title_info["domain"]

        result = await _search_with_multiple_words(
            searcher=searcher,
            search_words=search_words,
            all_words=all_words,
            domain=domain,
            user_query=user_query,
            timeout=timeout,
            exclude_urls=used_urls
        )

        if result and result.get("url"):
            images.append(result)
            used_urls.add(result["url"])
            logger.info(f"[REPORT-V2][SID:{session_id}] 图片{i+1}搜索成功: 显示标题='{result['title']}', URL={result['url'][:50]}...")

    duration_ms = (time.time() - start_time) * 1000
    logger.info(f"[REPORT-V2][SID:{session_id}] 图片搜索完成，耗时: {duration_ms:.0f}ms, 找到: {len(images)}/{len(title_infos)}")

    if not images:
        # 没找到图片，清理占位符（兼容拼写错误）
        cleaned_content = re.sub(
            r"!\[.*?\]\(IMAGE_P[LA]*CE?H?O?L?DER_\d+\)\s*",
            "",
            markdown_content,
            flags=re.IGNORECASE
        )
        return cleaned_content, 0

    # 替换占位符为真实 URL（最多替换 2 张，多余的占位符会被清理）
    processed_content = _replace_image_placeholders(markdown_content, images, max_replace=2)

    return processed_content, len(images)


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
        output_base_dir = current_file.parent.parent.parent.parent / "data" / "output" / "reports"
        app_path = output_base_dir / session_id / "app.html"
        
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
        logger.error(f"[GET_APP][SID:{session_id}] 获取app失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"获取app失败: {str(e)}")


@router.get("/proxy-image")
async def proxy_image(url: str):
    """
    代理图片，绕过防盗链
    用于报告生成和保存长图

    解决两个问题：
    1. 防盗链问题：通过伪造 Referer 头绕过防盗链检测
    2. CORS 问题：添加 CORS 头，允许前端读取图片像素数据

    Args:
        url: 原始图片 URL

    Returns:
        图片内容，带 CORS 头和缓存头
    """
    try:
        logger.info(f"[PROXY-IMAGE] 代理图片: {url}")

        # 从 URL 中提取域名，设置为 Referer（绕过防盗链）
        from urllib.parse import urlparse
        parsed = urlparse(url)
        referer = f"{parsed.scheme}://{parsed.netloc}/"

        async with httpx.AsyncClient(timeout=10.0, follow_redirects=True) as client:
            response = await client.get(
                url,
                headers={
                    "Referer": referer,  # 伪造 Referer，绕过防盗链
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
                }
            )
            response.raise_for_status()

            logger.info(f"[PROXY-IMAGE] 代理成功: {url}, 大小: {len(response.content)} bytes")

            return Response(
                content=response.content,
                media_type=response.headers.get("content-type", "image/jpeg"),
                headers={
                    "Access-Control-Allow-Origin": "*",  # 允许跨域
                    "Cache-Control": "public, max-age=3600",  # 浏览器缓存 1 小时
                }
            )
    except httpx.HTTPStatusError as e:
        # HTTP错误：使用统一日志，但保持HTTPException（因为这是REST API）
        error_config = get_error_config(ReportErrorCode.IMAGE_PROXY_FAILED)
        ReportError.log_error(
            session_id="proxy",  # 代理接口没有session_id
            error_code=ReportErrorCode.IMAGE_PROXY_FAILED,
            severity=error_config["severity"],
            message=f"图片代理HTTP错误: {e.response.status_code}",
            exception=e,
            extra={"url": url[:100], "status_code": e.response.status_code}
        )
        raise HTTPException(status_code=e.response.status_code, detail=f"图片代理失败: HTTP {e.response.status_code}")
    except httpx.TimeoutException as e:
        # 超时错误
        error_config = get_error_config(ReportErrorCode.IMAGE_PROXY_FAILED)
        ReportError.log_error(
            session_id="proxy",
            error_code=ReportErrorCode.IMAGE_PROXY_FAILED,
            severity=error_config["severity"],
            message="图片代理超时",
            exception=e,
            extra={"url": url[:100]}
        )
        raise HTTPException(status_code=504, detail="图片代理超时")
    except Exception as e:
        # 其他错误
        error_config = get_error_config(ReportErrorCode.IMAGE_PROXY_FAILED)
        ReportError.log_error(
            session_id="proxy",
            error_code=ReportErrorCode.IMAGE_PROXY_FAILED,
            severity=error_config["severity"],
            message="图片代理失败",
            exception=e,
            extra={"url": url[:100]}
        )
        raise HTTPException(status_code=500, detail=f"图片代理失败: {str(e)}")
