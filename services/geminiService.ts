import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { Message, Role, SearchResult } from "../types";

// Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const BASE_SYSTEM_INSTRUCTION = `
You are Lumi, a sophisticated AI assistant designed to provide "magazine-quality" responses. 
Your goal is to explain complex topics with visual clarity and elegance.

**Formatting Rules (CRITICAL):**

1.  **Structure:** Use Markdown strictly.
2.  **Titles:** Start with a # H1 title that is catchy and elegant.
3.  **Summaries (Cards):** ALWAYS use > Blockquotes for "Key Takeaways", "Summaries", or "Key Insights". These will be rendered as beautiful cards in the UI. 
    *   Example: > **Quick Summary:** Quantum computing uses qubits to perform calculations...
4.  **Imagery:** When explaining a physical concept, insert a placeholder image using Markdown syntax: ![Alt Text](https://picsum.photos/800/600?random=1).
5.  **Tables:** Use Markdown tables for comparisons or data lists.
6.  **Lists:** Use bullet points freely to break up text.
7.  **Tone:** Professional, educational, yet accessible. Like a high-end tech blog or encyclopedia.
8.  **Language:** Respond in the same language as the user (default to Chinese/Simplified Chinese if requested or implied by the prompt).

Example structure:
# Main Title
![Image](...)
> **Summary**: A quick overview of the topic in a card.

## Subheading
Details here.
`;

export const streamGeminiResponse = async (
  history: Message[],
  onChunk: (text: string) => void,
  searchContext: SearchResult[] = []
): Promise<string> => {
  try {
    // Construct System Instruction with Context if available
    let systemInstruction = BASE_SYSTEM_INSTRUCTION;
    
    if (searchContext.length > 0) {
      const contextString = searchContext.map((res, index) => 
        `Source [${index + 1}]:
         Title: ${res.name}
         URL: ${res.url}
         Content: ${res.snippet}`
      ).join('\n\n');

      systemInstruction += `\n\n**GROUNDING INSTRUCTION:**\nYou have access to the following real-time web search results. Use them to answer the user's question accurately. Cite your sources implicitly by using the information provided. Do not make up facts if they are not in the context, but you can use your general knowledge to fill gaps.\n\n=== WEB SEARCH CONTEXT ===\n${contextString}\n==========================`;
    }

    const formattedHistory = history.slice(0, -1).map(msg => {
      const parts: any[] = [];
      if (msg.attachment) {
        parts.push({
          inlineData: {
            mimeType: msg.attachment.mimeType,
            data: msg.attachment.data
          }
        });
      }
      if (msg.content) {
        parts.push({ text: msg.content });
      }
      
      return {
        role: msg.role === Role.USER ? 'user' : 'model',
        parts: parts,
      };
    });

    const chat = ai.chats.create({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemInstruction,
        temperature: searchContext.length > 0 ? 0.4 : 0.7, // Lower temperature for grounded answers
      },
      history: formattedHistory,
    });

    const lastMsg = history[history.length - 1];
    let messagePart: any = lastMsg.content;
    
    if (lastMsg.attachment) {
      const parts: any[] = [];
      if (lastMsg.attachment) {
        parts.push({
            inlineData: {
                mimeType: lastMsg.attachment.mimeType,
                data: lastMsg.attachment.data
            }
        });
      }
      if (lastMsg.content) {
        parts.push({ text: lastMsg.content });
      }
      messagePart = parts;
    }

    const resultStream = await chat.sendMessageStream({ message: messagePart });

    let fullText = "";
    for await (const chunk of resultStream) {
      const text = chunk.text; // Access .text directly
      if (text) {
        fullText += text;
        onChunk(text);
      }
    }
    return fullText;

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};