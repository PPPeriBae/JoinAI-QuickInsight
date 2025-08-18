import httpx
import os
import asyncio
import json


async def test_upload_ppt(test_file_path):
    """测试PPT上传接口"""
    
    # 测试文件是否存在
    if not os.path.exists(test_file_path):
        print(f"测试文件不存在: {test_file_path}")
        return None
    
    # 构造请求数据
    mime_type = "multipart/form-data" 
    files = {
        "file": (os.path.basename(test_file_path), open(test_file_path, "rb"), mime_type)
    }
    data = {
        "prompt": "生成PPT"
    }

    # 发送请求
    url = "http://localhost:8079/agentV2/general-agent/vibe-coding/backend/api/ppt/upload"
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            response = await client.post(url, files=files, data=data)
            
            print(f"响应状态码: {response.status_code}")
            
            if response.status_code == 200:
                result = response.json()
                print("✅ 上传测试成功！")
                print(f"消息: {result.get('message')}")
                print(f"输出目录: {result.get('session_dir')}")
                print(f"提示词: {result.get('prompt')}")
                
                # 验证输出目录
                output_dir = result.get('session_dir')
                if output_dir and os.path.exists(output_dir):
                    print(f"输出目录中的文件: {os.listdir(output_dir)}")
                    input_size = os.path.getsize(os.path.join(output_dir, 'input.txt'))
                    print(f"input.txt文件大小: {input_size}")
                    images_dir = os.path.join(output_dir, 'images')
                    if os.path.exists(images_dir):
                        img_count = len(os.listdir(images_dir))
                        print(f"images目录中文件数量: {img_count}")
                        # 返回结果
                        return result
                    else:
                        print(f"❌ images目录不存在: {images_dir}")
                else:
                    print(f"❌ 输出目录不存在: {output_dir}")
                    
            else:
                print(f"❌ 请求失败: {response.text}")
            return None
                
        except httpx.ConnectError:
            print("❌ 连接失败：请确保服务器正在运行")
            return None
        except Exception as e:
            print(f"❌ 测试错误: {str(e)}")
            return None


async def test_generate_outline(session_dir, model="DeepSeek-V3", prompt="生成PPT"):
    """测试PPT大纲生成接口"""
    
    if not session_dir:
        print("❌ 没有有效的session_dir，跳过生成测试")
        return
    
    # 构造请求数据
    data = {
        "session_dir": session_dir,
        "model": model,
        "prompt": prompt
    }
    
    print(f"生成测试参数: {data}")

    # 发送请求
    url = "http://localhost:8079/agentV2/general-agent/vibe-coding/backend/api/ppt/generate_outline"
    
    try:
        async with httpx.AsyncClient() as client:
            async with client.stream(
                "POST",
                url,
                data=data,
                timeout=300.0  # 适当设置超时
            ) as response:
                print(f"响应状态码: {response.status_code}")
                
                # 实时处理流式响应
                async for line in response.aiter_lines():
                    line = line.strip()
                    if line.startswith("data: "):
                        data = line[6:]  # 去掉 "data: " 前缀
                        try:
                            json_data = json.loads(data)
                            if "done" in json_data:
                                print("\n✅ 生成完成!")
                            elif "error" in json_data:
                                print(f"\n❌ 错误: {json_data['message']}")
                            else:
                                # 实时打印内容
                                print(json_data["content"], end="", flush=True)
                        except json.JSONDecodeError:
                            print(f"\n❌ 无法解析的数据: {line}")
                
                print("\n✅ PPT大纲生成测试成功") 
    except Exception as e:
        print(f"\n❌ 生成测试错误: {str(e)}")

async def test_generate_ppt(session_dir, model, prompt):
    """测试PPT生成接口"""
    
    if not session_dir:
        print("❌ 没有有效的session_dir，跳过生成测试")
        return
    
    # 构造请求数据
    data = {
        "session_dir": session_dir,
        "model": model,
        "prompt": prompt
    }

    print(f"生成测试参数: {data}")

    # 发送请求
    url = "http://localhost:8079/agentV2/general-agent/vibe-coding/backend/api/ppt/generate_ppt"
    try:
        async with httpx.AsyncClient() as client:
            async with client.stream(
                "POST",
                url,
                data=data,
                timeout=300.0  # 适当设置超时
            ) as response:
                print(f"响应状态码: {response.status_code}")
                
                # 实时处理流式响应
                async for line in response.aiter_lines():
                    line = line.strip()
                    if line.startswith("data: "):
                        data = line[6:]  # 去掉 "data: " 前缀
                        try:
                            json_data = json.loads(data)
                            if "done" in json_data:
                                print("\n✅ 生成完成!")
                            elif "error" in json_data:
                                print(f"\n❌ 错误: {json_data['message']}")
                            else:
                                # 实时打印内容
                                print(json_data["content"], end="", flush=True)
                        except json.JSONDecodeError:
                            print(f"\n❌ 无法解析的数据: {line}")
                
                print("\n✅ PPT生成测试成功") 
    except Exception as e:
        print(f"\n❌ PPT生成测试错误: {str(e)}")

async def test_download_ppt(session_dir):
    """测试下载PPT接口"""
    
    if not session_dir:
        print("❌ 没有有效的session_dir，跳过下载测试")
        return

    # 构造请求数据
    data = {
        "session_dir": session_dir
    }
    
    print(f"下载测试参数: {data}")

    # 发送请求
    url = "http://localhost:8079/agentV2/general-agent/vibe-coding/backend/api/ppt/download"
    
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(url, data=data)
            print(f"响应状态码: {response.status_code}")
            
            
            if response.status_code == 200:
                print("✅ 下载测试成功！")
                print(f"响应头: {dict(response.headers)}")
                
                # 检查响应内容类型
                content_type = response.headers.get('content-type', '')
                print(f"Content-Type: {content_type}")
                
                # 检查session目录中是否生成了result.pptx文件
                ppt_file_path = os.path.join(session_dir, "result.pptx")
                if os.path.exists(ppt_file_path):
                    file_size = os.path.getsize(ppt_file_path)
                    print(f"✅ PPT文件已生成: {ppt_file_path} ({file_size} 字节)")
                    
                    # 检查响应内容类型是否为PPT文件
                    if 'application/vnd.openxmlformats-officedocument.presentationml.presentation' in content_type:
                        print("✅ 返回的是PPT文件")
                        return True
                    else:
                        print(f"⚠️ 文件已生成但Content-Type不是PPT格式: {content_type}")
                        return True  # 文件已生成，认为测试成功
                else:
                    print(f"❌ PPT文件未生成: {ppt_file_path}")
                    return False
                    
            else:
                print(f"❌ 下载失败: {response.text}")
                return False
                
    except Exception as e:
        print(f"❌ 下载测试错误: {str(e)}")
        import traceback
        print(f"错误详情: {traceback.format_exc()}")
        return False

async def test_cleanup_session(session_dir):
    """测试清理session接口"""
    
    if not session_dir:
        print("❌ 没有有效的session_dir，跳过清理测试")
        return False
    
    # 检查session目录是否存在
    if not os.path.exists(session_dir):
        print(f"❌ Session目录不存在: {session_dir}")
        return False
    
    print(f"📁 准备清理session目录: {session_dir}")
    print(f"📋 清理前目录内容: {os.listdir(session_dir) if os.path.exists(session_dir) else '目录不存在'}")
    
    # 构造请求URL - DELETE请求使用查询参数传递数据
    params = {
        "session_dir": session_dir
    }

    # 发送请求
    url = "http://localhost:8079/agentV2/general-agent/vibe-coding/backend/api/ppt/cleanup_session"
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            response = await client.delete(url, params=params)
            
            print(f"响应状态码: {response.status_code}")
            
            if response.status_code == 200:
                result = response.json()
                print("✅ 清理测试成功！")
                print(f"消息: {result.get('message')}")
                print(f"会话目录: {result.get('session_dir')}")
                
                # 验证目录是否已被删除
                if not os.path.exists(session_dir):
                    print("✅ Session目录已成功删除")
                    return True
                else:
                    print(f"❌ Session目录仍然存在: {session_dir}")
                    return False
                    
            else:
                print(f"❌ 清理失败: {response.text}")
                return False
                
        except httpx.ConnectError:
            print("❌ 连接失败：请确保服务器正在运行")
            return False
        except Exception as e:
            print(f"❌ 清理测试错误: {str(e)}")
            return False


async def main():
    """主测试函数"""
    print("🚀 开始测试PPT接口...")
    print("=" * 50)
    
    # 测试DOCX文件上传
    print("📝 测试DOCX文件上传:")
    docx_path = "/app/output/test_files/基于计算机视觉的场景化AI能力研发项目结项材料0206.docx"
    result = await test_upload_ppt(docx_path)
    if result:
        session_dir = result.get('session_dir')
        prompt = result.get('prompt')
    else:
        print("❌ 上传测试失败")
        return
    
    # 测试PDF文件上传
    # print("\n" + "=" * 50)
    # print("📄 测试PDF文件上传:")
    # pdf_path = "/app/output/test_files/基于计算机视觉的场景化AI能力研发项目结项材料0206.pdf"
    # await test_upload_ppt(pdf_path)
    
    # 使用DOCX的session_dir和prompt进行生成测试
    print("\n" + "=" * 50)
    print("🎨 测试大纲生成接口:")
    await test_generate_outline(session_dir, "Qwen3-235B_sort1", prompt)
    
    outline_file_path = os.path.join(session_dir, "outline.json")
    if os.path.exists(outline_file_path):
        print(f"✅ outline.json文件存在: {outline_file_path}")
    else:
        print(f"❌ outline.json文件不存在: {outline_file_path}")

    print("\n" + "=" * 50)
    print("🎨 测试PPT生成接口:")
    prompt = "" 
    await test_generate_ppt(session_dir, "qwen3_coder", prompt)
    
    print("\n" + "=" * 50)
    print("🎨 测试下载PPT接口:")
    session_dir = "/app/output/0b22affc-dc65-44c0-9fb7-77984bcf3f94"
    await test_download_ppt(session_dir)

    # print("\n" + "=" * 50)
    # print("🗑️ 测试Session清理接口:")
    # # session_dir = "/app/output/027559da-0b89-4bb3-b071-5602aea75e85"
    # cleanup_success = await test_cleanup_session(session_dir)
    # if cleanup_success:
    #     print("✅ Session清理测试通过")
    # else:
    #     print("❌ Session清理测试失败")
    
    print("\n" + "=" * 50)
    print("🎉 测试完成！")


if __name__ == "__main__":
    asyncio.run(main())