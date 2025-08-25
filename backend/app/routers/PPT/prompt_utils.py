import yaml
import pathlib
from jinja2 import Template 

def get_prompt(prompt_file):
    prompt_path = pathlib.Path(__file__).resolve().parent / "prompts"
    # prompt_path = pathlib.Path(__file__).resolve().parent / "prompts" / template / "prompts"
    prompt = yaml.safe_load((prompt_path / f"{prompt_file}.yaml").read_text(encoding="utf-8"))
    
    # 如果prompt_file是ppt，则读取style.css和example.html文件，并渲染system提示词
    if prompt_file == "ppt":
        with open(prompt_path / "style.css", "r", encoding="utf-8") as f:
            css = f.read()
        with open(prompt_path / "example.html", "r", encoding="utf-8") as f:
            example_html = f.read()
        prompt["system"] = Template(prompt["system"]).render(css=css, example_html=example_html)
    return prompt

if __name__ == "__main__":
    # 测试获取提示词
    prompt = get_prompt("ppt")
    print(prompt["cover_page_html"])
    # jinja2渲染测试
    template = Template(prompt["cover_page_html"])
    rendered = template.render(title="人工智能", speaker="张三", date="2025-01-01")
    print(rendered)