import { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { OpenAI } from "openai";
import {
  DIVIDER,
  FOLLOW_UP_SYSTEM_PROMPT,
  INITIAL_SYSTEM_PROMPT,
  REPLACE_END,
  SEARCH_START,
  PPT_INITIAL_SYSTEM_PROMPT,
  PPT_FOLLOWUP_SYSTEM_PROMPT,
} from "@/lib/prompts";
import { MODELS, getServerProviderConfig } from "@/lib/providers";

// 根据模型名称获取对应的provider配置
function getProviderConfig(modelValue: string) {
  const model = MODELS.find(m => m.value === modelValue);
  if (!model) {
    // 如果没找到模型，使用默认配置
    console.warn(`Model ${modelValue} not found, using default deepseek`);
    const defaultConfig = getServerProviderConfig("deepseek");
    return {
      ...defaultConfig,
      modelName: "deepseek-chat"
    };
  }
  
  const providerId = model.autoProvider || model.providers?.[0];
  if (!providerId) {
    console.warn(`No provider found for model ${modelValue}, using default deepseek`);
    const defaultConfig = getServerProviderConfig("deepseek");
    return {
      ...defaultConfig,
      modelName: "deepseek-chat"
    };
  }
  
  try {
    const config = getServerProviderConfig(providerId);
    return {
      ...config,
      modelName: modelValue
    };
  } catch (error) {
    console.warn(`Provider ${providerId} config error, using default deepseek:`, error);
    const defaultConfig = getServerProviderConfig("deepseek");
    return {
      ...defaultConfig,
      modelName: "deepseek-chat"
    };
  }
}

// 创建OpenAI客户端
function createOpenAIClient(modelValue: string) {
  const config = getProviderConfig(modelValue);
  console.log(`[ASK-AI] Using provider: ${config.name}, baseUrl: ${config.baseUrl}, model: ${config.modelName}`);
  
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseUrl,
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { prompt, redesignMarkdown, html, mode, model = "deepseek-chat" } = body;

  // 根据选择的模型创建客户端和获取配置
  const openai = createOpenAIClient(model);
  const config = getProviderConfig(model);

  // Debug log: 是否为PPT mode
  console.log("[ASK-AI][POST] mode:", mode);
  console.log("[ASK-AI][POST] prompt:", prompt?.substring(0, 100) + "...");
  console.log("[ASK-AI][POST] using model:", config.modelName);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let completeResponse = "";

      try {
        const openaiStream = await openai.chat.completions.create({
          model: config.modelName,
          messages: [
            {
              role: "system",
              content: mode === "ppt" ? PPT_INITIAL_SYSTEM_PROMPT : INITIAL_SYSTEM_PROMPT,
            },
            {
              role: "user",
              content: redesignMarkdown
                ? `Here is my current design as a markdown:\n\n${redesignMarkdown}\n\nNow, please create a new design based on this markdown.`
                : html
                ? `Here is my current HTML code:\n\n\`\`\`html\n${html}\n\`\`\`\n\nNow, please create a new design based on this HTML.`
                : prompt,
            },
          ],
          stream: true,
        });

        for await (const chunk of openaiStream) {
          const content = chunk.choices[0]?.delta?.content || "";
          try {
            controller.enqueue(encoder.encode(content));
          } catch (e) {
            // Controller might be closed, ignore the error
            console.log("[ASK-AI] Controller closed, stopping stream");
            break;
          }
          completeResponse += content;

          if (completeResponse.includes("</html>")) {
            break;
          }
        }
        try {
          controller.close();
        } catch (e) {
          // Controller might already be closed
          console.log("[ASK-AI] Controller already closed");
        }
      } catch (err: any) {
        console.error("[ASK-AI][POST] Error:", err.message);
        console.error("[ASK-AI][POST] Full error:", err);
        const errorMessage = JSON.stringify({ ok: false, message: err.message });
        controller.enqueue(encoder.encode(errorMessage));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

export async function PUT(request: NextRequest) {
  const body = await request.json();
  const { prompt, html, previousPrompt, selectedElementHtml, mode, model = "deepseek-chat" } = body;

  if (!prompt || !html) {
    return NextResponse.json(
      { ok: false, error: "Missing required fields" },
      { status: 400 }
    );
  }

  // 根据选择的模型创建客户端和获取配置
  const openai = createOpenAIClient(model);
  const config = getProviderConfig(model);

  try {
    const response = await openai.chat.completions.create({
      model: config.modelName,
      messages: [
        { role: "system", content: mode === "ppt" ? PPT_FOLLOWUP_SYSTEM_PROMPT : FOLLOW_UP_SYSTEM_PROMPT },
        {
          role: "user",
          content:
            previousPrompt ||
            "You are modifying the HTML file based on the user's request.",
        },
        {
          role: "assistant",
          content: `The current code is: \n\`\`\`html\n${html}\n\`\`\`${
            selectedElementHtml
              ? `\n\nYou have to update ONLY the following element, NOTHING ELSE: \n\n\`\`\`html\n${selectedElementHtml}\n\`\`\``
              : ""
          }`,
        },
        { role: "user", content: prompt },
      ],
      stream: true,
    });

    let fullContent = "";

    // 读取流式数据
    for await (const part of response) {
      // part.choices[0].delta.content 是增量内容
      const chunk = part.choices?.[0]?.delta?.content;
      if (chunk) {
        fullContent += chunk;
      }
    }

    if (!fullContent) {
      return NextResponse.json(
        { ok: false, message: "No content returned from the model" },
        { status: 400 }
      );
    }

    // 解析替换内容，逻辑同之前
    const { updatedHtml, updatedLines } = applyReplacements(fullContent, html);

    return NextResponse.json({
      ok: true,
      html: updatedHtml,
      updatedLines,
    });
  } catch (error: any) {
    if (
      error.message?.includes("exceeded your monthly included credits") ||
      error.message?.includes("insufficient quota")
    ) {
      return NextResponse.json(
        {
          ok: false,
          openProModal: true,
          message: error.message,
        },
        { status: 402 }
      );
    }
    return NextResponse.json(
      {
        ok: false,
        openSelectProvider: true,
        message: error.message || "An error occurred while processing your request.",
      },
      { status: 500 }
    );
  }
}

// 抽离的替换函数
function applyReplacements(chunk: string, originalHtml: string) {
  let updatedHtml = originalHtml;
  const updatedLines: number[][] = [];
  let position = 0;

  while (true) {
    const start = chunk.indexOf(SEARCH_START, position);
    if (start === -1) break;

    const divider = chunk.indexOf(DIVIDER, start);
    const end = chunk.indexOf(REPLACE_END, divider);

    if (divider === -1 || end === -1) break;

    const searchBlock = chunk
      .slice(start + SEARCH_START.length, divider)
      .trim();
    const replaceBlock = chunk.slice(divider + DIVIDER.length, end).trim();

    if (!searchBlock) {
      updatedHtml = `${replaceBlock}\n${updatedHtml}`;
      updatedLines.push([1, replaceBlock.split("\n").length]);
    } else {
      const blockIndex = updatedHtml.indexOf(searchBlock);
      if (blockIndex !== -1) {
        const beforeText = updatedHtml.slice(0, blockIndex);
        const startLineNumber = beforeText.split("\n").length;
        const replaceLines = replaceBlock.split("\n").length;
        const endLineNumber = startLineNumber + replaceLines - 1;

        updatedLines.push([startLineNumber, endLineNumber]);
        updatedHtml = updatedHtml.replace(searchBlock, replaceBlock);
      }
    }

    position = end + REPLACE_END.length;
  }

  return { updatedHtml, updatedLines };
}