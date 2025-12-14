1.节点信息(节点状态如何更新)
"content_type": "node"
"nodes": [
    {
        "name": "生成查询",
        "icon": "🔍",
        "order": 1,
        "status": "success",
    },
    {
        "name": "网络搜索",
        "icon": "🌐",
        "order": 2,
        "status": "skipped",
    },
    {
        "name": "反思评估",
        "icon": "🤔",
        "order": 3,
        "status": "error",
    },
    {
        "name": "生成大纲",
        "icon": "📋️",
        "order": 4,
        "status": "running",
    },
    {
        "name": "撰写报告",
        "icon": "📝",
        "order": 5,
        "status": "pending",
    }
],

2.步骤信息(步骤状态如何更新)
"content_type": "step"
"nodes": [
    {
        "id": "1",
        "order": 1,
        "message": "生成搜索计划",
        "name": "🧠 生成搜索计划",
        "start_time": "18:46:51",
        "status": "success",
        "think_num": 1,
        "title": "生成了 5 个搜索查询",
        "details": [
            {
                "name": "生成搜索计划 思考过程",
                "status": "success",
                "start_time": "18:46:46",
                "reasoning_content": "",
                "result_content": "🧠 **AI思考** 为“生成.......分析结果",
            }
        ],
        "result": "中国移动.......争态势分析",
        "resources": [],
    },
    {
        "id": "2",
        "order": 2,
        "message": "网络信息检索",
        "name": "🔍 网络信息检索",
        "start_time": "18:49:22",
        "status": "running",
        "think_num": 1,
        "title": "收集了 60 个网络资源",
        "details": [
            {
                "name": "真正并行批量搜索 思考过程",
                "status": "running",
                "start_time": "18:46:53",
                "reasoning_content": "🚀 第1轮真正并行搜.......态势分析",
                "result_content": "**💡 第1轮批量搜.......提供了保障。",
            }
        ],
        "result": "成功收集了 60 个高质量的网络资源",
        "resources": [{
            "name": "中国移动.......行研",
            "url": "http......98",
            "type": "url",
        }, {
            "name": "中国移.......该咋看?",
            "url": "htt......00",
            "type": "url",
        }, {
            "name": "中国移.......新浪网",
            "url": "htt......html",
            "type": "url",
        }],
    },
    {
        "id": "3",
        "order": 3,
        "message": "反思评估",
        "name": "🤔 反思评估",
        "start_time": "18:50:12",
        "status": "pending",
        "think_num": 1,
        "title": "评估了 5 个搜索查询",
        "details": [
            {
                "name": "评估搜索查询 思考过程",
                "status": "success",
                "start_time": "18:50:12",
                "reasoning_content": "",
                "result_content": "成功评估了 5 个搜索查询",
            }
        ],
        "result": "成功评估了 5 个搜索查询",
        "resources": [],
    },
],

