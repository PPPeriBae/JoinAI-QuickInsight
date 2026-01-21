import yaml
import pathlib
from jinja2 import Template 

def get_prompt(prompt_file, template=""):
    """
    获取提示词配置
    
    Args:
        prompt_file: 提示词文件名（不含.yaml后缀）
        template: 模板名称（cmit/simple/tech/beta）
    
    Returns:
        dict: 提示词配置字典
    """
    prompt_path = pathlib.Path(__file__).resolve().parent / "prompts"
    
    # 如果是ppt相关的prompt，从模板目录加载
    if prompt_file == "ppt":
        template_path = prompt_path / "templates" / template
        prompt = yaml.safe_load((template_path / f"{prompt_file}.yaml").read_text(encoding="utf-8"))
        
        # 读取style.css和example.html文件，并渲染system提示词
        # with open(prompt_path / "style.css", "r", encoding="utf-8") as f:
        #     css = f.read()
        with open(template_path / "example.html", "r", encoding="utf-8") as f:
            example_html = f.read()
        # prompt["system"] = Template(prompt["system"]).render(css=css, example_html=example_html)
        if template == "beta":
            # 渲染 default_prompt，system无需渲染
            prompt["default_prompt"] = Template(prompt["default_prompt"]).render(example_html=example_html)
        else:
            prompt["system"] = Template(prompt["system"]).render(example_html=example_html)
    else:
        # 其他prompt（outline, images）从prompts根目录加载
        prompt = yaml.safe_load((prompt_path / f"{prompt_file}.yaml").read_text(encoding="utf-8"))
    
    return prompt

if __name__ == "__main__":
    # 测试获取提示词
    prompt = get_prompt("ppt")
    print(prompt["cover_page_html"])
    # jinja2渲染测试
    template = Template(prompt["cover_page_html"])
    rendered = template.render(title="人工智能", speaker="张三", date="2025-01-01")
    print(rendered)