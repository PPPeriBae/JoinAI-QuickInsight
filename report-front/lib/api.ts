import axios from "axios";
import MY_TOKEN_KEY from "./get-cookie-name";

// API基础URL - 使用环境变量或默认相对路径
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/agentV2/general-agent/vibe-coding/backend';

export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    cache: "no-store",
  },
});

export const apiServer = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || API_BASE_URL,
  headers: {
    cache: "no-store",
  },
});

api.interceptors.request.use(
  async (config) => {
    // get the token from cookies
    const cookie_name = MY_TOKEN_KEY();
    const token = document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${cookie_name}=`))
      ?.split("=")[1];
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    // Handle the error
    return Promise.reject(error);
  }
);
