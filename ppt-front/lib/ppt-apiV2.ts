import { toast } from "sonner";

export interface UploadResponse {
  message: string;
  session_dir: string;
  prompt: string;
}

export const createPPTApiClient = () => {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

  const handleResponse = async (response: Response) => {
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: `请求失败，状态码: ${response.status}` }));
      throw new Error(errorData.detail || "未知错误");
    }
    return response.json();
  };
  
  const handleStreamResponse = async (
    response: Response, 
    onData: (data: any) => void
  ) => {
    if (!response.ok || !response.body) {
      const errorData = await response.json().catch(() => ({ detail: "流式请求失败" }));
      throw new Error(errorData.detail || "流式请求失败");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            onData(data);
            if (data.done) return;
          } catch (e) { /* 忽略解析错误 */ }
        }
      }
    }
  };

  return {
    uploadFile: async (file: File, prompt: string): Promise<UploadResponse> => {
      const formData = new FormData();
      formData.append("file", file, file.name);
      formData.append("prompt", prompt);
      const response = await fetch(`${baseUrl}/ppt/upload`, { method: 'POST', body: formData });
      return handleResponse(response);
    },

    generateOutline: (sessionDir: string, prompt: string, onData: (data: any) => void) => {
      const formData = new FormData();
      formData.append("session_dir", sessionDir);
      formData.append("model", "gpt-4-turbo"); // or from config
      formData.append("prompt", prompt);
      return fetch(`${baseUrl}/ppt/generate_outline`, { method: 'POST', body: formData })
        .then(response => handleStreamResponse(response, onData));
    },

    generatePPT: (sessionDir: string, prompt: string, onData: (data: any) => void) => {
      const formData = new FormData();
      formData.append("session_dir", sessionDir);
      formData.append("model", "gpt-4-turbo");
      formData.append("prompt", prompt);
      return fetch(`${baseUrl}/ppt/generate_ppt`, { method: 'POST', body: formData })
        .then(response => handleStreamResponse(response, onData));
    },

    downloadPPT: async (sessionDir: string): Promise<Blob> => {
      const formData = new FormData();
      formData.append("session_dir", sessionDir);
      const response = await fetch(`${baseUrl}/ppt/download`, { method: 'POST', body: formData });
      if (!response.ok) {
        throw new Error("下载失败");
      }
      return response.blob();
    }
  };
};