import requests
import json

def test_image_generation():
    url = "https://api.siliconflow.cn/v1/images/generations"
    headers = {
        "Authorization": "Bearer sk-neqbejylufpcstngbwwzfbkbnaxrwxcsvoasevfphsfalyrp",
        "Content-Type": "application/json"
    }
    
    # 测试基础图像生成，使用正确的模型名称和完整参数
    payload = {
        "model": "Qwen/Qwen-Image-Edit-2509",
        "prompt": "an island near sea, with seagulls, moon shining over the sea, light house, boats int he background, fish flying over the sea",
        "negative_prompt": "",
        "image_size": "928x1664",
        "batch_size": 1,
        "seed": 499,
        "num_inference_steps": 20,
        "guidance_scale": 7.5,
        "cfg": 10.05,
        "image": "https://inews.gtimg.com/om_bt/Os3eJ8u3SgB3Kd-zrRRhgfR5hUvdwcVPKUTNO6O7sZfUwAA/641",
        "image2": "https://inews.gtimg.com/om_bt/Os3eJ8u3SgB3Kd-zrRRhgfR5hUvdwcVPKUTNO6O7sZfUwAA/641",
        "image3": "https://inews.gtimg.com/om_bt/Os3eJ8u3SgB3Kd-zrRRhgfR5hUvdwcVPKUTNO6O7sZfUwAA/641"
    }
    
    try:
        response = requests.post(url, headers=headers, json=payload)
        print("Status Code:", response.status_code)
        print("Response:", response.text)
        
        if response.status_code == 200:
            data = response.json()
            print("Generated Images:")
            for i, image in enumerate(data.get("data", [])):
                print(f"Image {i+1}: {image.get('url')}")
    except Exception as e:
        print("Error:", str(e))

if __name__ == "__main__":
    test_image_generation()
