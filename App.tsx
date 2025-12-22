
import React, { useState, useRef, useEffect } from 'react';
import { Message, Role, AppConfig, NodeData } from './types';

import { searchWeb } from './services/bochaService';
import { generateReport, ReportEvent } from './services/reportService';
import { ModelMessage } from './components/Chat/ModelMessage';
import { UserMessage } from './components/Chat/UserMessage';
import { InputArea } from './components/Chat/InputArea';
import { FeatureIntro } from './components/Chat/FeatureIntro';
import { SuggestionCard } from './components/Chat/SuggestionCard';
import { SquarePen, Sun, Moon, ChevronDown, Sparkles } from './components/UI/Icons';
import { Header } from './components/Layout/Header';
import { verifyTicket } from './services/authService';
import { ResearchView } from './components/DeepResearch/ResearchView';
import { fetchProjectData, startProject } from './services/deepResearchService';


const INITIAL_MESSAGE: Message = {
  id: 'welcome',
  role: Role.MODEL,
  content: `# Hello, I'm Lumi.

  > ** Your Creative Companion **
> I am designed to help you explore ideas with clarity.I can explain complex topics, draft professional emails, or simply chat.

Try asking me something like:
* "Explain Quantum Computing like I'm 5"
  * "What are the benefits of Mediterranean diet?"
  * "Design a workout plan for beginners"

I'll format my responses beautifully for you with images, cards, and tables.`,
  timestamp: Date.now(),
  meta: { sourceCount: 0 }
};

const FAKE_HISTORY: Message[] = [
  { id: 'h1', role: Role.USER, content: 'Hi, can you help me write an email?', timestamp: Date.now() - 100000 },
  { id: 'h2', role: Role.MODEL, content: 'Of course! I can help you draft a professional email. detailed requirements?', timestamp: Date.now() - 99000 },
  { id: 'h3', role: Role.USER, content: 'It is for a meeting invitation.', timestamp: Date.now() - 98000 },
  { id: 'h4', role: Role.MODEL, content: 'Got it. Here is a template for a meeting invitation...', timestamp: Date.now() - 97000 },
];

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [historyMessages, setHistoryMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  // Auth & UI State
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [mode, setMode] = useState<'chat' | 'research'>('chat');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const ticketRef = useRef<string>('');

  // Auth Check
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ticket = params.get('ticket');

    if (!ticket) {
      setIsLoadingAuth(false);
      return;
    }

    verifyTicket(ticket).then((res) => {
      if (res.success) {
        setIsAuthorized(true);
        ticketRef.current = ticket;
        // Clean URL after success
        window.history.replaceState(null, '', window.location.pathname);
      }
      setIsLoadingAuth(false);
    });
  }, []);

  // Theme Handling
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    } else {
      setIsDarkMode(false);
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    if (isDarkMode) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDarkMode(true);
    }
  }


  const handleToggleMode = () => {
    setMode(prev => prev === 'chat' ? 'research' : 'chat');
  };

  const handleNewChat = () => {
    if (isLoading) return; // Prevent resetting while generating
    setMessages([INITIAL_MESSAGE]);
    setHistoryMessages([]);
    setHistoryLoaded(false);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleLoadHistory = () => {
    // Simulate loading delay
    setTimeout(() => {
      setHistoryMessages(FAKE_HISTORY);
      setHistoryLoaded(true);
      setShowScrollBottom(true); // Show "Back to latest" when history is loaded (simulation)
    }, 500);
  };

  const handleStopGeneration = () => {
    if (isLoading) {
      setIsLoading(false);
      // Update the last MODEL message to show stopped status
      setMessages(prev => {
        const lastIndex = prev.length - 1;
        if (lastIndex >= 0 && prev[lastIndex].role === Role.MODEL) {
          const updated = [...prev];
          updated[lastIndex] = {
            ...updated[lastIndex],
            content: updated[lastIndex].content || '灵犀已停止思考...',
            isStreaming: false
          };
          return updated;
        }
        return prev;
      });
    }
  };

  const handleNewTopic = () => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role: Role.SYSTEM,
      content: '已开启新问题',
      timestamp: Date.now()
    }]);
  };

  // Normalize image URL so mobile clients (not on localhost) can fetch backend images
  const normalizeImageUrl = (rawUrl: string): string => {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        parsed.hostname = window.location.hostname;
      }
      return parsed.toString();
    } catch {
      return rawUrl;
    }
  };

  const handleSendMessage = async (text: string, file: File | null = null, attachment?: { mimeType: string; data: string }, useSearch: boolean = false, researchConfig?: AppConfig) => {
    let finalAttachment: Message['attachment'] = attachment;
    if (file) {
      const formatSize = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
      };
      finalAttachment = {
        mimeType: file.type || 'application/octet-stream',
        data: attachment?.data || '',
        fileName: file.name,
        fileSize: formatSize(file.size)
      };
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      role: Role.USER,
      content: text,
      timestamp: Date.now(),
      attachment: finalAttachment
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    // --- Research Mode Handler ---
    if (mode === 'research' && researchConfig) {
      const modelMsgId = (Date.now() + 1).toString();
      const modelMsgPlaceholder: Message = {
        id: modelMsgId,
        role: Role.MODEL,
        content: '', // Research view handles content
        timestamp: Date.now(),
        isStreaming: true,
        meta: {
          researchState: {
            project: { ...researchConfig.project, status: 'running', completion_status: 'running' } as any,
            state: { all_nodes: {}, graphs: {}, overall_project_goal: text, root_graph_id: 'root' }
          }
        }
      };
      setMessages(prev => [...prev, modelMsgPlaceholder]);

      try {
        // Start Project (Mock)
        const response = await startProject({
          goal: text,
          max_steps: researchConfig?.execution.max_execution_steps || 30,
          config: researchConfig || {
            llm: { provider: 'openai', model: 'gpt-4', temperature: 0.5, timeout: 60, max_retries: 3 },
            execution: { max_concurrent_nodes: 2, max_execution_steps: 30, max_recursion_depth: 3, task_timeout_seconds: 120 },
            cache: { enabled: true, ttl_seconds: 3600, max_size: 1000, cache_type: 'memory' },
            project: { goal: text, max_steps: 30 }
          }
        });
        // Poll for updates
        let isComplete = false;
        while (!isComplete && mainRef.current) { // Basic mounted check
          try {
            const data = await fetchProjectData();

            setMessages(prev => prev.map(msg => {
              if (msg.id !== modelMsgId) return msg;
              return {
                ...msg,
                isStreaming: data.project.status === 'running',
                meta: { ...msg.meta, researchState: data }
              };
            }));

            if (data.project.status !== 'running') {
              isComplete = true;
            } else {
              await new Promise(r => setTimeout(r, 2000)); // Poll every 2s
            }
          } catch (e) {
            console.error("Polling error", e);
            break;
          }
        }
      } catch (err) {
        console.error("Research failed", err);
        setMessages(prev => prev.map(msg => msg.id === modelMsgId ? { ...msg, content: "Research failed to start.", isStreaming: false } : msg));
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // --- Standard Chat Handler ---
    const modelMsgId = (Date.now() + 1).toString();
    const modelMsgPlaceholder: Message = {
      id: modelMsgId,
      role: Role.MODEL,
      content: '',
      timestamp: Date.now(),
      isStreaming: true,
      meta: {
        searchResults: [],
        steps: [
          { title: '搜索资料', status: 'pending' },
          { title: '生成内容', status: 'pending' }
        ],
        images: {}
      }
    };

    setMessages(prev => [...prev, modelMsgPlaceholder]);

    try {
      // Track start times for each step
      const stepStartTimes: Record<number, number> = {};

      await generateReport(text, file, { useSearch: true }, ticketRef.current, (event: ReportEvent) => {
        setMessages(prev => prev.map(msg => {
          if (msg.id !== modelMsgId) return msg;

          const newMeta = { ...msg.meta };
          const newSteps = [...(newMeta.steps || [])];
          let newContent = msg.content;
          let newIsStreaming = msg.isStreaming;

          switch (event.event) {
            case 'init':
              if (event.data.message_id) {
                newMeta.backendId = event.data.message_id;
              }
              break;
            case 'search_start':
              stepStartTimes[0] = Date.now();
              if (newSteps[0]) newSteps[0] = {
                ...newSteps[0],
                status: 'loading',
                description: '正在搜索相关资料...',
                timestamp: stepStartTimes[0] // Set Start Timestamp for live timer
              };
              break;
            case 'search_done':
              if (newSteps[0]) {
                const duration = stepStartTimes[0] ? Math.floor((Date.now() - stepStartTimes[0]) / 1000) : 0;
                const durationText = duration >= 60
                  ? `${Math.floor(duration / 60)}分${duration % 60}秒`
                  : `${duration}秒`;

                let sourceCount = 0;
                let stepSources: any[] = [];

                if (event.data.sources && Array.isArray(event.data.sources)) {
                  sourceCount = event.data.sources.length;

                  // Full Metadata
                  newMeta.searchResults = event.data.sources.map((item: any) => ({
                    id: item.id,
                    name: item.title,
                    url: item.url,
                    snippet: item.snippet,
                    siteName: item.site_name
                  }));

                  // Step Sources
                  stepSources = event.data.sources.map((item: any) => ({
                    title: item.title,
                    url: item.url,
                    snippet: item.snippet
                  }));

                } else if (event.data.result && Array.isArray(event.data.result)) {
                  sourceCount = event.data.result.length;

                  newMeta.searchResults = event.data.result.map((item: any) => ({
                    name: item.title,
                    url: item.url,
                    snippet: item.summary
                  }));

                  stepSources = event.data.result.map((item: any) => ({
                    title: item.title,
                    url: item.url,
                    snippet: item.summary
                  }));
                }

                newSteps[0] = {
                  ...newSteps[0],
                  status: 'done',
                  description: `已完成资料搜索，找到 ${sourceCount} 条结果 (耗时 ${durationText})`,
                  timestamp: Date.now(),
                  duration: duration,
                  sources: stepSources
                };
              }
              break;
            case 'generate_start':
              stepStartTimes[1] = Date.now();
              if (newSteps[1]) newSteps[1] = {
                ...newSteps[1],
                status: 'loading',
                description: '正在生成内容...',
                timestamp: stepStartTimes[1] // Set Start Timestamp
              };
              break;
            case 'content':
              if (event.data.content) {
                newContent += event.data.content;
              }
              break;
            case 'image_ready':
              const { placeholder_id, url, alt, original_alt, hostpage_name } = event.data;
              if (placeholder_id && url) {
                const key = String(placeholder_id);
                newMeta.images = {
                  ...newMeta.images,
                  [key]: {
                    url: normalizeImageUrl(url), // normalizeImageUrl(url)
                    alt,
                    originalAlt: original_alt,
                    hostpageName: hostpage_name
                  }
                };
              }
              break;
            case 'done':
              if (newSteps[1]) {
                const duration = stepStartTimes[1] ? Math.floor((Date.now() - stepStartTimes[1]) / 1000) : 0;
                const durationText = duration >= 60
                  ? `${Math.floor(duration / 60)}分${duration % 60}秒`
                  : `${duration}秒`;
                newSteps[1] = {
                  ...newSteps[1],
                  status: 'done',
                  description: `内容生成完成 (耗时 ${durationText})`,
                  timestamp: Date.now(),
                  duration: duration
                };
              }
              newIsStreaming = false;
              break;
            case 'error':
              newContent += `\n[Error: ${event.data.message}]`;
              // Update step status to error if it was loading
              if (newSteps[0] && newSteps[0].status === 'loading') {
                newSteps[0] = { ...newSteps[0], status: 'error', description: `搜索失败: ${event.data.message}` };
              }
              if (newSteps[1] && newSteps[1].status === 'loading') {
                newSteps[1] = { ...newSteps[1], status: 'error', description: `生成失败: ${event.data.message}` };
              }
              newIsStreaming = false;
              break;
          }

          return {
            ...msg,
            content: newContent,
            isStreaming: newIsStreaming,
            meta: { ...newMeta, steps: newSteps }
          };
        }));
      });
    } catch (error) {
      setMessages(prev =>
        prev.map(msg =>
          msg.id === modelMsgId
            ? { ...msg, content: "I encountered an error. Please try again.", isStreaming: false }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = async (messageId: string) => {
    // TODO: Implement regenerate using the new backend service
    console.log("Regenerate feature pending implementation for new backend");
  };

  if (isLoadingAuth) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#f8fafc] dark:bg-slate-950 text-gray-500">
        <div className="flex flex-col items-center gap-2">
          <div className="w-6 h-6 border-2 border-[#4A90E5] border-t-transparent rounded-full animate-spin"></div>
          <span>Verifying access...</span>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#f8fafc] dark:bg-slate-950">
        <div className="flex flex-col items-center gap-6 max-w-sm text-center px-4 animate-fade-in">
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center mb-2 shadow-sm">
            <Sparkles className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">聚智速览</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              企业级智能助手，助您高效办公
            </p>
          </div>

          <button
            onClick={() => {
              const ticket = 'ticket-' + Math.random().toString(36).substring(2) + Date.now();
              window.location.search = `?ticket=${ticket}`;
            }}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-xl transition-all shadow-lg hover:shadow-blue-500/25 flex items-center justify-center gap-2 active:scale-95"
          >
            <span>进入应用 (模拟SSO)</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-[100dvh] w-full dark:bg-slate-950 text-gray-900 dark:text-gray-100 font-sans flex flex-col transition-colors duration-300 overflow-hidden"
      style={{ background: !isDarkMode ? 'radial-gradient(ellipse 120% 25% at 50% 0%, #D9E9FF 0%, #E8E7FF 50%, #ffffff 100%)' : undefined }}
    >
      {/* Header */}
      {/* <Header title={mode === 'research' ? "深度研究" : "聚智速览"} onBack={() => window.history.back()} isDarkMode={isDarkMode} onToggleTheme={toggleTheme} mode={mode} onToggleMode={handleToggleMode} /> */}
      <Header title="聚智速览" onBack={() => window.history.back()} isDarkMode={isDarkMode} onToggleTheme={toggleTheme} onToggleMode={handleToggleMode} />
      {/* Content Wrapper */}
      <div className="flex-1 flex flex-col pt-[44px] overflow-hidden relative w-full">
        {/* Feature Intro Bar */}
        <FeatureIntro onClose={() => { }} />

        {/* Main Chat Area */}
        <main
          ref={mainRef}
          className="flex-1 w-full overflow-y-auto overflow-x-hidden relative scroll-smooth no-scrollbar"
        >
          {/* Container for messages with bottom padding to avoid input overlap */}
          <div className="w-full pb-4 pt-0">

            {!historyLoaded ? (
              <div
                onClick={handleLoadHistory}
                className="w-full flex items-center justify-center py-[10px] cursor-pointer active:opacity-70"
              >
                <div className="h-[1px] flex-1 bg-gray-200 dark:bg-slate-800 mx-4"></div>
                <span className="text-[10px] text-[#a2a2a2] flex items-center gap-1">
                  下拉查看历史消息
                </span>
                <div className="h-[1px] flex-1 bg-gray-200 dark:bg-slate-800 mx-4"></div>
              </div>
            ) : (
              <>
                {historyMessages.map((msg) => (
                  msg.role === Role.MODEL ? (
                    <ModelMessage key={msg.id} id={msg.id} content={msg.content} />
                  ) : (
                    <UserMessage key={msg.id} content={msg.content} />
                  )
                ))}
                <div className="w-full flex items-center justify-center py-[10px]">
                  <div className="h-[1px] flex-1 bg-gray-200 dark:bg-slate-800 mx-4"></div>
                  <span className="text-[10px] text-[#a2a2a2]">以上是历史消息</span>
                  <div className="h-[1px] flex-1 bg-gray-200 dark:bg-slate-800 mx-4"></div>
                </div>
              </>
            )}

            {/* Suggestion Card */}
            <SuggestionCard onSelect={(text) => handleSendMessage(text)} />

            {/* Regular Messages */}
            {messages.map((msg, index) => {
              if (msg.role === Role.SYSTEM) {
                return (
                  <div key={msg.id} className="w-full flex items-center justify-center py-[10px]">
                    <div className="h-[1px] flex-1 bg-gray-200 dark:bg-slate-800 mx-4"></div>
                    <span className="text-[10px] text-[#a2a2a2]">{msg.content}</span>
                    <div className="h-[1px] flex-1 bg-gray-200 dark:bg-slate-800 mx-4"></div>
                  </div>
                );
              }

              // Check for Research View
              if (msg.meta?.researchState) {
                const nodes = Object.values(msg.meta.researchState.state?.all_nodes || {}) as NodeData[];
                const rootNode = nodes.find(n => n.task_id === 'root');
                const finalReport = (rootNode?.aux_data?.full_result && typeof rootNode.aux_data.full_result === 'string')
                  ? rootNode.aux_data.full_result
                  : null;

                return (
                  <React.Fragment key={msg.id}>
                    <div className="w-full max-w-3xl mx-auto px-4 py-4 animate-fade-in">
                      <ResearchView data={msg.meta.researchState} isStreaming={msg.isStreaming} />
                    </div>
                    {finalReport && (
                      <ModelMessage
                        id={`${msg.id}-report`}
                        content={finalReport}
                      />
                    )}
                  </React.Fragment>
                );
              }

              const lastUserMessageId = [...messages].reverse().find(m => m.role === Role.USER)?.id;

              return msg.role === Role.MODEL ? (
                <ModelMessage
                  key={msg.id}
                  id={msg.id}
                  content={msg.content}
                  isStreaming={msg.isStreaming}
                  sourceCount={msg.meta?.sourceCount}
                  searchResults={msg.meta?.searchResults}
                  steps={msg.meta?.steps}
                  images={msg.meta?.images}
                  onRegenerate={() => handleRegenerate(msg.id)}
                />
              ) : (
                <UserMessage
                  key={msg.id}
                  content={msg.content}
                  attachment={msg.attachment}
                  isLatest={msg.id === lastUserMessageId}
                />
              );
            })}
            <div ref={messagesEndRef} />
            <div ref={messagesEndRef} />
          </div>
        </main>
      </div>

      {/* Input */}
      <InputArea
        onSend={handleSendMessage}
        isLoading={isLoading}
        mode={mode}
        onModeChange={setMode}
        onStopGeneration={handleStopGeneration}
        onNewTopic={handleNewTopic}
        onScrollToBottom={scrollToBottom}
        showScrollButton={showScrollBottom}
      />
    </div>
  );
};

export default App;
