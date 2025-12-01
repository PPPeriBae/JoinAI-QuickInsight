"""
HTML解析器，用于处理PPT生成的HTML内容
"""
import re
import logging
import os
from pathlib import Path
from typing import List, Tuple

logger = logging.getLogger(__name__)

def process_image_paths_in_html(html_content: str, session_id: str) -> Tuple[str, List[str]]:
    """
    处理HTML中的图片路径，将本地路径替换为前端可访问的服务路径
    
    Args:
        html_content: 原始HTML内容
        session_id: 会话ID
        
    Returns:
        str: 处理后的HTML内容
        List[str]: 原始HTML中图片路径列表

    """
    if not html_content or not session_id:
        return html_content, []
    
    # 使用环境变量获取后端API路径
    base_service_path = os.getenv('NEXT_PUBLIC_API_URL', '/agentV2/general-agent/vibe-coding/backend') +"/api/files"
    
    logger.info(f"[HTML-PARSER] Processing image paths for session: {session_id}, base_service_path: {base_service_path}")
    
    # 匹配img标签的正则表达式，支持单引号、双引号和无引号的src属性
    img_pattern = r'<img\s+[^>]*src\s*=\s*["\']?([^"\'>\s]+)["\']?[^>]*>'
    
    # 用于收集原始图片路径的列表
    original_image_paths = []
    
    def replace_img_src(match):
        full_tag = match.group(0)
        src_value = match.group(1)
        
        # 收集原始图片路径
        original_image_paths.append(src_value)
        
        logger.debug(f"[HTML-PARSER] Found img tag with src: {src_value}")
        
        # # 如果src已经是完整的URL（http/https开头），不处理
        # if src_value.startswith(('http://', 'https://')):
        #     logger.debug(f"[HTML-PARSER] Skipping absolute URL: {src_value}")
        #     return full_tag
        
        # # 如果src已经是正确的服务路径，不处理
        # if src_value.startswith(base_service_path):
        #     logger.debug(f"[HTML-PARSER] Skipping correct service path: {src_value}")
        #     return full_tag
        
        # 处理本地文件路径
        # 支持以下格式：
        # 1. 相对路径：images/image.png, ./images/image.png
        # 2. 绝对路径：/app/output/session_id/images/image.png
        # 3. 仅文件名：image.png
        
        new_src = None
        
        if src_value.startswith('/app/output/'):
            # 绝对路径格式：/app/output/session_id/images/image.png
            path_parts = src_value.split('/')
            if len(path_parts) >= 5 and path_parts[4] == 'images':
                # 提取文件名
                filename = path_parts[-1]
                new_src = f"{base_service_path}/{session_id}/images/{filename}"
        elif '/' in src_value:
            # 相对路径格式：images/image.png 或 ./images/image.png
            if src_value.startswith('./'):
                src_value = src_value[2:]  # 移除 ./
            
            path_parts = src_value.split('/')
            if len(path_parts) >= 2 and path_parts[-2] == 'images':
                filename = path_parts[-1]
                new_src = f"{base_service_path}/{session_id}/images/{filename}"
        else:
            # 仅文件名格式：image.png
            # 假设这是images目录下的文件
            if '.' in src_value:  # 确保有文件扩展名
                new_src = f"{base_service_path}/{session_id}/images/{src_value}"
        
        if new_src:
            # 替换src属性值
            new_tag = re.sub(r'src\s*=\s*["\']?[^"\'>\s]+["\']?', f'src="{new_src}"', full_tag)
            logger.info(f"[HTML-PARSER] Replaced image path: {src_value} -> {new_src}")
            return new_tag
        else:
            logger.warning(f"[HTML-PARSER] Could not process image path: {src_value}")
            return full_tag
    
    # 执行替换
    processed_html = re.sub(img_pattern, replace_img_src, html_content, flags=re.IGNORECASE)
    
    # 统计处理结果
    original_img_count = len(re.findall(img_pattern, html_content, flags=re.IGNORECASE))
    processed_img_count = len(re.findall(img_pattern, processed_html, flags=re.IGNORECASE))
    
    logger.info(f"[HTML-PARSER] Image path processing completed for session: {session_id}. "
                f"Found {original_img_count} img tags, processed HTML contains {processed_img_count} img tags")
    
    return processed_html, original_image_paths


def replace_image_urls_with_filenames(html_content: str) -> str:
    """
    将HTML中的图片URL替换为文件名
    
    Args:
        html_content: 原始HTML内容
        
    Returns:
        str: 处理后的HTML内容，图片URL被替换为文件名
        
    """
    if not html_content:
        return html_content
    
    logger.info(f"[HTML-PARSER] Replacing image URLs with filenames")
    
    # 匹配img标签的正则表达式，支持单引号、双引号和无引号的src属性
    img_pattern = r'<img\s+[^>]*src\s*=\s*["\']?([^"\'>\s]+)["\']?[^>]*>'
    
    def replace_img_src_with_filename(match):
        full_tag = match.group(0)
        src_value = match.group(1)
        
        logger.debug(f"[HTML-PARSER] Found img tag with src: {src_value}")
        
        # 提取文件名
        filename = src_value.split("/")[-1]
        
        # 替换src属性值
        new_tag = re.sub(r'src\s*=\s*["\']?[^"\'>\s]+["\']?', f'src="{filename}"', full_tag)
        logger.info(f"[HTML-PARSER] Replaced image URL: {src_value} -> {filename}")
        return new_tag
    
    # 执行替换
    processed_html = re.sub(img_pattern, replace_img_src_with_filename, html_content, flags=re.IGNORECASE)
    
    # 统计处理结果
    original_img_count = len(re.findall(img_pattern, html_content, flags=re.IGNORECASE))
    processed_img_count = len(re.findall(img_pattern, processed_html, flags=re.IGNORECASE))
    
    logger.info(f"[HTML-PARSER] Image URL replacement completed. "
                f"Found {original_img_count} img tags, processed HTML contains {processed_img_count} img tags")
    
    return processed_html


def extract_image_references(html_content: str) -> List[str]:
    """
   提取HTML中所有的图片引用路径
    
    Args:
        html_content: HTML内容
        
    Returns:
        list[str]: 图片路径列表
    """
    if not html_content:
        return []

    # 匹配img标签的正则表达式，支持单引号、双引号和无引号的src属性
    img_pattern = r'<img\s+[^>]*src\s*=\s*["\']?([^"\'>\s]+)["\']?[^>]*>'    
    matches = re.findall(img_pattern, html_content, flags=re.IGNORECASE)
    # 提取文件名
    # processed_paths = [m.split("/")[-1] for m in matches]
    matches = [Path(m).name for m in matches]
    logger.info(f"[HTML-PARSER] Extracted {len(matches)} image references")
    return matches


def validate_image_paths(html_content: str, session_dir: str) -> Tuple[bool, List[str]]:
    """
    验证HTML中的图片路径是否存在对应的文件
    
    Args:
        html_content: HTML内容
        session_dir: 会话目录路径
        
    Returns:
        tuple[bool, list[str]]: (是否所有图片都存在, 缺失的图片路径列表)
    """
    if not html_content or not session_dir:
        return True, []
    
    image_refs = extract_image_references(html_content)
    if not image_refs:
        return True, []
    
    missing_images = []
    session_path = Path(session_dir)
    images_dir = session_path / "images"
    
    for img_ref in image_refs:
        # 跳过外部URL
        if img_ref.startswith(('http://', 'https://')):
            continue
            
        # 跳过服务路径（这些在运行时才能验证）
        if '/api/files/' in img_ref:
            continue
        
        # 检查本地文件是否存在
        if img_ref.startswith('/app/output/'):
            # 绝对路径
            img_path = Path(img_ref)
        elif '/' in img_ref:
            # 相对路径，相对于images目录
            if img_ref.startswith('./'):
                img_ref = img_ref[2:]
            img_path = session_path / img_ref
        else:
            # 仅文件名，假设在images目录下
            img_path = images_dir / img_ref
        
        if not img_path.exists():
            missing_images.append(str(img_path))
    
    all_exist = len(missing_images) == 0
    if missing_images:
        logger.warning(f"[HTML-PARSER] Found {len(missing_images)} missing images: {missing_images}")
    
    return all_exist, missing_images

def replace_css_paths(html_content: str, template: str) -> str:
    """
    将HTML中的CSS路径由统一的style.css替换为模板对应的名称{template}_style.css

    Args:
        html_content: 原始HTML内容
        template: 模板名称
        
    Returns:
        str: 处理后的HTML内容，CSS路径被替换为模板对应的名称{template}_style.css
        
    """
    if not html_content or not template:
        return html_content
    
    logger.info(f"[HTML-PARSER] Replacing CSS paths with template: {template}")
    
    # 匹配link标签的正则表达式，支持单引号、双引号和无引号的href属性
    link_pattern = r'<link\s+[^>]*href\s*=\s*["\']?([^"\'>\s]+)["\']?[^>]*>'
    
    def replace_link_href(match):
        full_tag = match.group(0)
        href_value = match.group(1)
            
        # 替换href属性值
        template_name ="yingxiao" if template == "simple" else template # 兼容html2pptx营销模板的PPT转换
        new_tag = re.sub(r'href\s*=\s*["\']?[^"\'>\s]+["\']?', f'href="{template_name}_style.css"', full_tag)
        logger.info(f"[HTML-PARSER] Replaced CSS path: {href_value} -> {template_name}_style.css")
        return new_tag
    
    # 执行替换
    processed_html = re.sub(link_pattern, replace_link_href, html_content, flags=re.IGNORECASE)
    return processed_html

if __name__ == "__main__":
    sid = "0274a961-9255-457e-89b7-c7fb2b481818"
    with open(f"/app/output/{sid}/result.html","r") as f:
        html_content = f.read()
    html = replace_css_paths(html_content, "simple")
    print(html)