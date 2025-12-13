"""
文件处理模块 - 异步优化版
核心功能：异步提取文件文本内容(追加到input.txt)和图片
"""
import os
import logging
import aiofiles
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple

import pymupdf as fitz
from docx import Document

# 设置日志
logger = logging.getLogger(__name__)

async def extract_text_and_images(file_path: Path, output_dir: Path) -> Tuple[str, List[str]]:
    """
    异步从文件中提取文本和图片
    
    Args:
        file_path: 输入文件路径
        output_dir: 输出目录
    
    Returns:
        tuple: (提取的文本内容, 提取的图片路径列表)
    """
    file_extension = file_path.suffix.lower()
    
    # 创建图像保存的目录
    (output_dir / "images").mkdir(exist_ok=True)
    
    # 异步提取文本
    text = await extract_text(file_path, file_extension)
    
    # 异步提取图片(目前仅处理PDF和Word)
    images = []
    if file_extension in ['.pdf', '.docx']:
        images = await extract_images(file_path, output_dir / "images")
    
    return text, images

async def extract_text(file_path: Path, extension: str) -> str:
    """根据文件扩展名异步提取文本
    args:
        file_path: 文件路径
        extension: 文件扩展名
    return:
        str: 提取的文本内容
    """
    try:
        if extension == '.pdf':
            doc = fitz.open(file_path)
            text = "\n".join(page.get_text() for page in doc)
            doc.close()
            return text
        elif extension == '.docx':
            doc = Document(file_path)
            text = "\n".join(p.text for p in doc.paragraphs)
            # 简单处理表格
            for table in doc.tables:
                text += "\n" + "\n".join("\t".join(c.text for c in row.cells) 
                          for row in table.rows)
            return text
        elif extension  == '.txt':
            async with aiofiles.open(file_path, 'r', encoding='utf-8') as f:
                return await f.read()
        else:
            logger.warning(f"不支持的文件格式: {extension}")
            return ""
    except Exception as e:
        logger.error(f"提取文本失败: {str(e)}")
        return ""

async def extract_images(file_path: Path, images_dir: Path) -> List[str]:
    """异步提取图片到指定目录
    args:
        file_path: 文件路径
        images_dir: 图像保存目录
    return:
        List[str]: 提取的图片路径列表
    """
    try:
        extension = file_path.suffix.lower()
        if extension == '.pdf':
            doc = fitz.open(file_path)
            images = []
            for page_num, page in enumerate(doc, 1):
                for img_index, img in enumerate(page.get_images(), 1):
                    xref = img[0]
                    base_image = doc.extract_image(xref)
                    image_path = images_dir / f"page_{page_num}_img_{img_index}.png"
                    async with aiofiles.open(image_path, "wb") as f:
                        await f.write(base_image["image"])
                    images.append(str(image_path))
            doc.close()
            return images
        elif extension == '.docx':
            doc = Document(file_path)
            images = []
            for rel in doc.part.rels.values():
                if "image" in rel.target_ref:
                    image_path = images_dir / f"image_{len(images)+1}.png"
                    async with aiofiles.open(image_path, "wb") as f:
                        await f.write(rel.target_part.blob)
                    images.append(str(image_path))
            return images
        return []
    except Exception as e:
        logger.error(f"提取图片失败: {str(e)}")
        return []
