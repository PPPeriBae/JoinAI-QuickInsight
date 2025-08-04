import { useState } from "react";
import { useLocalStorage } from "react-use";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { isTheSameHtml } from "@/lib/compare-html-diff";

export const LoginModal = ({
  open,
  html,
  onClose,
  title = "Log In to use DeepSite for free",
  description = "Log In through your Hugging Face account to continue using DeepSite and increase your monthly free limit.",
}: {
  open: boolean;
  html?: string;
  onClose: React.Dispatch<React.SetStateAction<boolean>>;
  title?: string;
  description?: string;
}) => {
  const { login, register, loading } = useAuth();
  const [, setStorage] = useLocalStorage("html_content");
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (html && !isTheSameHtml(html)) {
      setStorage(html);
    }

    try {
      if (isRegisterMode) {
        await register(formData);
      } else {
        await login({ username: formData.username, password: formData.password });
      }
      onClose(false);
    } catch (error) {
      console.error('认证失败:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg lg:!p-8 !rounded-3xl !bg-white !border-neutral-100">
        <DialogTitle className="hidden" />
        <main className="flex flex-col items-start text-left relative pt-2">
          <div className="flex items-center justify-start -space-x-4 mb-5">
            <div className="size-14 rounded-full bg-pink-200 shadow-2xs flex items-center justify-center text-3xl opacity-50">
              💪
            </div>
            <div className="size-16 rounded-full bg-amber-200 shadow-2xl flex items-center justify-center text-4xl z-2">
              😎
            </div>
            <div className="size-14 rounded-full bg-sky-200 shadow-2xs flex items-center justify-center text-3xl opacity-50">
              🙌
            </div>
          </div>
          <p className="text-2xl font-bold text-neutral-950">
            {isRegisterMode ? '注册账户' : '登录账户'}
          </p>
          <p className="text-neutral-500 text-base mt-2 max-w-sm">
            {isRegisterMode ? '创建新账户以使用JoinAI Vibe Coding' : '登录您的账户以继续使用'}
          </p>

          <form onSubmit={handleSubmit} className="w-full mt-6 space-y-4">
            <div>
              <input
                type="text"
                name="username"
                placeholder="用户名"
                value={formData.username}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {isRegisterMode && (
              <div>
                <input
                  type="email"
                  name="email"
                  placeholder="邮箱"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <div>
              <input
                type="password"
                name="password"
                placeholder="密码"
                value={formData.password}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <Button
              type="submit"
              variant="black"
              size="lg"
              className="w-full !text-base !h-11"
              disabled={loading}
            >
              {loading ? '处理中...' : (isRegisterMode ? '注册' : '登录')}
            </Button>
          </form>

          <div className="w-full mt-4 text-center">
            <button
              type="button"
              onClick={() => setIsRegisterMode(!isRegisterMode)}
              className="text-blue-600 hover:text-blue-800 text-sm"
            >
              {isRegisterMode ? '已有账户？点击登录' : '没有账户？点击注册'}
            </button>
          </div>
        </main>
      </DialogContent>
    </Dialog>
  );
};
