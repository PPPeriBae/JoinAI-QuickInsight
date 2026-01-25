#!/bin/bash
# Chat Router 接口测试脚本 (curl版本)
# 用于前端开发和接口测试

# 基础配置
BASE_URL="http://localhost:8000"
API_PREFIX="/api/v1"
AUTH_HEADER="Bearer test_user_123"

echo "🚀 Chat Router 接口测试 (curl版本)"
echo "==================================="
echo "服务地址: $BASE_URL$API_PREFIX"
echo "认证用户: test_user_123"
echo ""

# 生成消息ID
generate_message_id() {
    echo $(date +%s%3N)
}

# 等待用户确认
wait_for_user() {
    echo ""
    read -p "按回车键继续测试，或输入 'q' 退出: " input
    if [[ "$input" == "q" ]]; then
        echo "退出测试"
        exit 0
    fi
    echo ""
}

# 测试1: 未授权访问
test_unauthorized() {
    echo "🔒 测试1: 未授权访问"
    echo "----------------------"
    
    MESSAGE_ID=$(generate_message_id)
    
    echo "请求:"
    echo "curl -X POST \"$BASE_URL$API_PREFIX/chat\" \\"
    echo "  -F \"query=测试未授权访问\" \\"
    echo "  -F \"mode=report\" \\"
    echo "  -F \"message_id=$MESSAGE_ID\""
    echo ""
    
    response=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL$API_PREFIX/chat" \
        -F "query=测试未授权访问" \
        -F "mode=report" \
        -F "message_id=$MESSAGE_ID")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    echo "响应状态码: $http_code"
    echo "响应内容: $body"
    
    if [ "$http_code" == "401" ]; then
        echo "✅ 测试通过: 正确返回401未授权"
    else
        echo "❌ 测试失败: 期望401，实际 $http_code"
    fi
    
    wait_for_user
}

# 测试2: 无效模式
test_invalid_mode() {
    echo "⚠️ 测试2: 无效模式"
    echo "-------------------"
    
    MESSAGE_ID=$(generate_message_id)
    
    echo "请求:"
    echo "curl -X POST \"$BASE_URL$API_PREFIX/chat\" \\"
    echo "  -H \"Authorization: $AUTH_HEADER\" \\"
    echo "  -F \"query=测试无效模式\" \\"
    echo "  -F \"mode=invalid_mode\" \\"
    echo "  -F \"message_id=$MESSAGE_ID\""
    echo ""
    
    response=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL$API_PREFIX/chat" \
        -H "Authorization: $AUTH_HEADER" \
        -F "query=测试无效模式" \
        -F "mode=invalid_mode" \
        -F "message_id=$MESSAGE_ID")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    echo "响应状态码: $http_code"
    echo "响应内容: $body"
    
    if [ "$http_code" == "400" ]; then
        echo "✅ 测试通过: 正确返回400错误"
    else
        echo "❌ 测试失败: 期望400，实际 $http_code"
    fi
    
    wait_for_user
}

# 测试3: 报告生成模式
test_report_mode() {
    echo "📄 测试3: 报告生成模式"
    echo "----------------------"
    
    MESSAGE_ID=$(generate_message_id)
    
    echo "请求:"
    echo "curl -X POST \"$BASE_URL$API_PREFIX/chat\" \\"
    echo "  -H \"Authorization: $AUTH_HEADER\" \\"
    echo "  -F \"query=请帮我生成一份关于人工智能发展趋势的报告\" \\"
    echo "  -F \"mode=report\" \\"
    echo "  -F \"model=qwen-max\" \\"
    echo "  -F \"message_id=$MESSAGE_ID\" \\"
    echo "  -F \"use_search=true\" \\"
    echo "  -F \"search_type=ai\""
    echo ""
    echo "正在发送请求，等待流式响应..."
    echo ""
    
    # 流式响应处理
    curl -X POST "$BASE_URL$API_PREFIX/chat" \
        -H "Authorization: $AUTH_HEADER" \
        -F "query=请帮我生成一份关于人工智能发展趋势的报告" \
        -F "mode=report" \
        -F "model=qwen-max" \
        -F "message_id=$MESSAGE_ID" \
        -F "use_search=true" \
        -F "search_type=ai" | head -10
    
    echo ""
    echo "✅ 流式响应测试完成"
    
    wait_for_user
}

# 测试4: 深度洞察模式
test_deepinsight_mode() {
    echo "🔍 测试4: 深度洞察模式"
    echo "----------------------"
    
    MESSAGE_ID=$(generate_message_id)
    METADATA='{"project_id":"test-project-123","task_type":"research","max_iterations":5}'
    
    echo "请求:"
    echo "curl -X POST \"$BASE_URL$API_PREFIX/chat\" \\"
    echo "  -H \"Authorization: $AUTH_HEADER\" \\"
    echo "  -F \"query=请帮我研究一下智能体技术的发展现状和趋势\" \\"
    echo "  -F \"mode=deepinsight\" \\"
    echo "  -F \"model=qwen-max\" \\"
    echo "  -F \"message_id=$MESSAGE_ID\" \\"
    echo "  -F \"metadata=$METADATA\""
    echo ""
    
    response=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL$API_PREFIX/chat" \
        -H "Authorization: $AUTH_HEADER" \
        -F "query=请帮我研究一下智能体技术的发展现状和趋势" \
        -F "mode=deepinsight" \
        -F "model=qwen-max" \
        -F "message_id=$MESSAGE_ID" \
        -F "metadata=$METADATA")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    echo "响应状态码: $http_code"
    echo "响应内容:"
    echo "$body" | jq . 2>/dev/null || echo "$body"
    
    if [ "$http_code" == "200" ]; then
        echo "✅ 测试通过: 深度洞察模式正常"
    else
        echo "❌ 测试失败: 状态码 $http_code"
    fi
    
    wait_for_user
}

# 测试5: 文件上传
test_file_upload() {
    echo "📎 测试5: 文件上传"
    echo "------------------"
    
    # 创建测试文件
    echo "这是一个测试文件内容，用于测试文件上传功能。" > /tmp/test_upload.txt
    
    MESSAGE_ID=$(generate_message_id)
    
    echo "请求:"
    echo "curl -X POST \"$BASE_URL$API_PREFIX/chat\" \\"
    echo "  -H \"Authorization: $AUTH_HEADER\" \\"
    echo "  -F \"query=请分析这个文件的内容\" \\"
    echo "  -F \"mode=report\" \\"
    echo "  -F \"model=qwen-max\" \\"
    echo "  -F \"message_id=$MESSAGE_ID\" \\"
    echo "  -F \"use_search=false\" \\"
    echo "  -F \"file=@/tmp/test_upload.txt\""
    echo ""
    
    response=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL$API_PREFIX/chat" \
        -H "Authorization: $AUTH_HEADER" \
        -F "query=请分析这个文件的内容" \
        -F "mode=report" \
        -F "model=qwen-max" \
        -F "message_id=$MESSAGE_ID" \
        -F "use_search=false" \
        -F "file=@/tmp/test_upload.txt")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    echo "响应状态码: $http_code"
    echo "响应内容: $body"
    
    # 清理测试文件
    rm -f /tmp/test_upload.txt
    
    if [ "$http_code" == "200" ]; then
        echo "✅ 测试通过: 文件上传正常"
    else
        echo "❌ 测试失败: 状态码 $http_code"
    fi
    
    wait_for_user
}

# 测试6: 获取聊天历史
test_chat_history() {
    echo "📚 测试6: 获取聊天历史"
    echo "----------------------"
    
    echo "请求:"
    echo "curl -X GET \"$BASE_URL$API_PREFIX/chat?staff_code=test_user_123\" \\"
    echo "  -H \"Authorization: $AUTH_HEADER\""
    echo ""
    
    response=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL$API_PREFIX/chat?staff_code=test_user_123" \
        -H "Authorization: $AUTH_HEADER")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    echo "响应状态码: $http_code"
    echo "响应内容:"
    echo "$body" | jq . 2>/dev/null || echo "$body"
    
    if [ "$http_code" == "200" ]; then
        echo "✅ 测试通过: 聊天历史查询正常"
    else
        echo "❌ 测试失败: 状态码 $http_code"
    fi
    
    wait_for_user
}

# 测试7: 清除聊天历史
test_clear_history() {
    echo "🗑️ 测试7: 清除聊天历史"
    echo "----------------------"
    
    echo "请求:"
    echo "curl -X DELETE \"$BASE_URL$API_PREFIX/chat?staff_code=test_user_123\" \\"
    echo "  -H \"Authorization: $AUTH_HEADER\""
    echo ""
    
    response=$(curl -s -w "\n%{http_code}" -X DELETE "$BASE_URL$API_PREFIX/chat?staff_code=test_user_123" \
        -H "Authorization: $AUTH_HEADER")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    echo "响应状态码: $http_code"
    echo "响应内容: $body"
    
    if [ "$http_code" == "200" ]; then
        echo "✅ 测试通过: 聊天历史清除正常"
    else
        echo "❌ 测试失败: 状态码 $http_code"
    fi
    
    wait_for_user
}

# 测试8: DeepInsight项目状态
test_deepinsight_projects() {
    echo "🔍 测试8: DeepInsight项目状态查询"
    echo "--------------------------------"
    
    echo "请求:"
    echo "curl -X GET \"$BASE_URL$API_PREFIX/agentV2/general-agent/deepinsight/projects?project_id=test-project-123\" \\"
    echo "  -H \"Authorization: $AUTH_HEADER\""
    echo ""
    
    response=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL$API_PREFIX/agentV2/general-agent/deepinsight/projects?project_id=test-project-123" \
        -H "Authorization: $AUTH_HEADER")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    echo "响应状态码: $http_code"
    echo "响应内容:"
    echo "$body" | jq . 2>/dev/null || echo "$body"
    
    if [ "$http_code" == "200" ]; then
        echo "✅ 测试通过: DeepInsight项目状态查询正常"
    else
        echo "❌ 测试失败: 状态码 $http_code"
    fi
    
    wait_for_user
}

# 主菜单
show_menu() {
    clear
    echo "🚀 Chat Router 接口测试 (curl版本)"
    echo "==================================="
    echo "1. 未授权访问测试"
    echo "2. 无效模式测试"
    echo "3. 报告生成模式测试"
    echo "4. 深度洞察模式测试"
    echo "5. 文件上传测试"
    echo "6. 获取聊天历史测试"
    echo "7. 清除聊天历史测试"
    echo "8. DeepInsight项目状态测试"
    echo "9. 运行所有测试"
    echo "0. 退出"
    echo ""
}

# 运行所有测试
run_all_tests() {
    echo "🔄 运行所有测试..."
    test_unauthorized
    test_invalid_mode
    test_report_mode
    test_deepinsight_mode
    test_file_upload
    test_chat_history
    test_clear_history
    test_deepinsight_projects
    
    echo "🎉 所有测试完成！"
    read -p "按回车键返回主菜单..."
}

# 主循环
while true; do
    show_menu
    read -p "请选择测试项目 (0-9): " choice
    
    case $choice in
        1) test_unauthorized ;;
        2) test_invalid_mode ;;
        3) test_report_mode ;;
        4) test_deepinsight_mode ;;
        5) test_file_upload ;;
        6) test_chat_history ;;
        7) test_clear_history ;;
        8) test_deepinsight_projects ;;
        9) run_all_tests ;;
        0) echo "退出测试，再见！"; exit 0 ;;
        *) echo "无效选择，请重新输入"; read -p "按回车键继续..." ;;
    esac
done