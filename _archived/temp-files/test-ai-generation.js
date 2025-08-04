/**
 * Playwright自动化测试 - AI代码生成功能
 * 测试前端与后端API的完整流程
 */

// 使用浏览器自动化测试
const puppeteer = require('puppeteer');

async function testAIGeneration() {
  console.log('🚀 开始测试AI代码生成功能...\n');
  
  const browser = await chromium.launch({ 
    headless: false, // 显示浏览器窗口以便观察
    slowMo: 1000 // 减慢操作速度便于观察
  });
  
  const context = await browser.newContext();
  const page = await context.newPage();
  
  // 监听网络请求
  const networkRequests = [];
  const networkResponses = [];
  
  page.on('request', request => {
    networkRequests.push({
      url: request.url(),
      method: request.method(),
      headers: request.headers(),
      postData: request.postData()
    });
    console.log(`📤 请求: ${request.method()} ${request.url()}`);
  });
  
  page.on('response', response => {
    networkResponses.push({
      url: response.url(),
      status: response.status(),
      headers: response.headers()
    });
    console.log(`📥 响应: ${response.status()} ${response.url()}`);
  });
  
  // 监听控制台日志
  page.on('console', msg => {
    console.log(`🖥️  控制台: ${msg.text()}`);
  });
  
  try {
    // 步骤1: 访问前端应用
    console.log('1️⃣ 访问前端应用...');
    await page.goto('http://localhost:3010', { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    
    // 检查页面是否正常加载
    const title = await page.title();
    console.log(`   页面标题: ${title}`);
    
    // 步骤2: 查找AI输入框和生成按钮
    console.log('\n2️⃣ 查找AI输入框和生成按钮...');
    
    // 尝试多种可能的选择器
    const inputSelectors = [
      'textarea[placeholder*="prompt"]',
      'textarea[placeholder*="输入"]',
      'input[placeholder*="prompt"]',
      'input[placeholder*="输入"]',
      '[data-testid="ai-input"]',
      '[data-testid="prompt-input"]',
      'textarea',
      '.prompt-input',
      '#prompt'
    ];
    
    let inputElement = null;
    for (const selector of inputSelectors) {
      try {
        inputElement = await page.waitForSelector(selector, { timeout: 2000 });
        if (inputElement) {
          console.log(`   ✅ 找到输入框: ${selector}`);
          break;
        }
      } catch (e) {
        console.log(`   ❌ 未找到: ${selector}`);
      }
    }
    
    if (!inputElement) {
      console.log('   🔍 尝试查找所有可能的输入元素...');
      const allInputs = await page.$$('input, textarea');
      console.log(`   找到 ${allInputs.length} 个输入元素`);
      
      for (let i = 0; i < allInputs.length; i++) {
        const placeholder = await allInputs[i].getAttribute('placeholder');
        const type = await allInputs[i].getAttribute('type');
        const tagName = await allInputs[i].evaluate(el => el.tagName);
        console.log(`   输入元素 ${i}: ${tagName}, type=${type}, placeholder="${placeholder}"`);
      }
      
      // 使用第一个textarea或最后一个input
      const textareas = await page.$$('textarea');
      if (textareas.length > 0) {
        inputElement = textareas[0];
        console.log('   ✅ 使用第一个textarea');
      } else if (allInputs.length > 0) {
        inputElement = allInputs[allInputs.length - 1];
        console.log('   ✅ 使用最后一个input');
      }
    }
    
    if (!inputElement) {
      throw new Error('无法找到AI输入框');
    }
    
    // 查找生成按钮
    const buttonSelectors = [
      'button[type="submit"]',
      'button:has-text("生成")',
      'button:has-text("Generate")',
      'button:has-text("发送")',
      'button:has-text("Send")',
      '[data-testid="generate-button"]',
      '[data-testid="submit-button"]',
      'button[aria-label*="生成"]',
      'button[aria-label*="generate"]'
    ];
    
    let generateButton = null;
    for (const selector of buttonSelectors) {
      try {
        generateButton = await page.waitForSelector(selector, { timeout: 2000 });
        if (generateButton) {
          console.log(`   ✅ 找到生成按钮: ${selector}`);
          break;
        }
      } catch (e) {
        console.log(`   ❌ 未找到按钮: ${selector}`);
      }
    }
    
    if (!generateButton) {
      console.log('   🔍 尝试查找所有按钮...');
      const allButtons = await page.$$('button');
      console.log(`   找到 ${allButtons.length} 个按钮`);
      
      for (let i = 0; i < allButtons.length; i++) {
        const text = await allButtons[i].textContent();
        const ariaLabel = await allButtons[i].getAttribute('aria-label');
        console.log(`   按钮 ${i}: "${text}", aria-label="${ariaLabel}"`);
      }
      
      // 使用最后一个按钮
      if (allButtons.length > 0) {
        generateButton = allButtons[allButtons.length - 1];
        console.log('   ✅ 使用最后一个按钮');
      }
    }
    
    if (!generateButton) {
      throw new Error('无法找到生成按钮');
    }
    
    // 步骤3: 输入测试查询
    console.log('\n3️⃣ 输入测试查询...');
    const testQuery = '创建一个红色按钮';
    await inputElement.fill(testQuery);
    console.log(`   ✅ 输入内容: "${testQuery}"`);
    
    // 步骤4: 监听网络请求并点击生成按钮
    console.log('\n4️⃣ 点击生成按钮并监听网络请求...');
    
    // 清空之前的请求记录
    networkRequests.length = 0;
    networkResponses.length = 0;
    
    // 点击生成按钮
    await generateButton.click();
    console.log('   ✅ 已点击生成按钮');
    
    // 等待网络请求
    await page.waitForTimeout(5000);
    
    // 步骤5: 分析网络请求
    console.log('\n5️⃣ 分析网络请求...');
    
    const aiRequests = networkRequests.filter(req => 
      req.url.includes('/api/ai/generate') || req.url.includes('/api/ask-ai')
    );
    
    console.log(`   发现 ${aiRequests.length} 个AI相关请求:`);
    aiRequests.forEach((req, index) => {
      console.log(`   请求 ${index + 1}:`);
      console.log(`     URL: ${req.url}`);
      console.log(`     方法: ${req.method}`);
      console.log(`     请求体: ${req.postData ? req.postData.substring(0, 200) + '...' : '无'}`);
    });
    
    // 检查是否使用了正确的API端点
    const correctAPIUsed = aiRequests.some(req => req.url.includes('/api/ai/generate'));
    const incorrectAPIUsed = aiRequests.some(req => req.url.includes('/api/ask-ai'));
    
    console.log(`   ✅ 使用正确API (/api/ai/generate): ${correctAPIUsed}`);
    console.log(`   ❌ 使用错误API (/api/ask-ai): ${incorrectAPIUsed}`);
    
    // 步骤6: 检查响应
    console.log('\n6️⃣ 检查API响应...');
    
    const aiResponses = networkResponses.filter(res => 
      res.url.includes('/api/ai/generate') || res.url.includes('/api/ask-ai')
    );
    
    aiResponses.forEach((res, index) => {
      console.log(`   响应 ${index + 1}:`);
      console.log(`     URL: ${res.url}`);
      console.log(`     状态码: ${res.status}`);
      console.log(`     Content-Type: ${res.headers['content-type'] || '未知'}`);
    });
    
    // 步骤7: 检查编辑器内容更新
    console.log('\n7️⃣ 检查编辑器内容更新...');
    
    // 等待内容更新
    await page.waitForTimeout(10000);
    
    // 尝试查找编辑器
    const editorSelectors = [
      '.monaco-editor',
      '[data-testid="code-editor"]',
      '.code-editor',
      'textarea[data-language="html"]',
      'pre code',
      '.editor'
    ];
    
    let editorContent = '';
    for (const selector of editorSelectors) {
      try {
        const editor = await page.waitForSelector(selector, { timeout: 3000 });
        if (editor) {
          editorContent = await editor.textContent();
          console.log(`   ✅ 找到编辑器: ${selector}`);
          console.log(`   编辑器内容长度: ${editorContent.length} 字符`);
          if (editorContent.length > 0) {
            console.log(`   内容预览: ${editorContent.substring(0, 200)}...`);
          }
          break;
        }
      } catch (e) {
        console.log(`   ❌ 未找到编辑器: ${selector}`);
      }
    }
    
    // 步骤8: 检查预览区域
    console.log('\n8️⃣ 检查预览区域...');
    
    const previewSelectors = [
      'iframe',
      '[data-testid="preview"]',
      '.preview',
      '.preview-container',
      '#preview'
    ];
    
    let previewFound = false;
    for (const selector of previewSelectors) {
      try {
        const preview = await page.waitForSelector(selector, { timeout: 3000 });
        if (preview) {
          console.log(`   ✅ 找到预览区域: ${selector}`);
          previewFound = true;
          break;
        }
      } catch (e) {
        console.log(`   ❌ 未找到预览: ${selector}`);
      }
    }
    
    // 步骤9: 生成测试报告
    console.log('\n📊 测试报告:');
    console.log('='.repeat(50));
    
    const report = {
      pageLoaded: title.length > 0,
      inputFound: !!inputElement,
      buttonFound: !!generateButton,
      correctAPIUsed: correctAPIUsed,
      incorrectAPIUsed: incorrectAPIUsed,
      responseReceived: aiResponses.length > 0,
      editorUpdated: editorContent.length > 0,
      previewFound: previewFound,
      totalRequests: networkRequests.length,
      aiRequests: aiRequests.length
    };
    
    Object.entries(report).forEach(([key, value]) => {
      const status = value ? '✅' : '❌';
      console.log(`${status} ${key}: ${value}`);
    });
    
    console.log('\n🔍 详细分析:');
    if (!correctAPIUsed && incorrectAPIUsed) {
      console.log('❌ 问题: 前端仍在使用旧的 /api/ask-ai 接口，需要修改为 /api/ai/generate');
    }
    
    if (aiRequests.length === 0) {
      console.log('❌ 问题: 没有发现任何AI API请求，可能是按钮点击或事件绑定有问题');
    }
    
    if (aiResponses.some(res => res.status !== 200)) {
      console.log('❌ 问题: API响应状态码异常，需要检查后端服务');
    }
    
    if (editorContent.length === 0) {
      console.log('❌ 问题: 编辑器内容未更新，可能是流式数据解析有问题');
    }
    
    console.log('\n✅ 测试完成!');
    
  } catch (error) {
    console.error('❌ 测试过程中发生错误:', error.message);
  } finally {
    await browser.close();
  }
}

// 运行测试
testAIGeneration().catch(console.error);
