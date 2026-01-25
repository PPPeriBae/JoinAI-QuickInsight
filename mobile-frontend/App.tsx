
import React, { useState, useRef, useEffect } from 'react';

import { Message, Role, AppConfig, NodeData } from './types';
import noAuthImage from './public/no-auth.png';

import { searchWeb } from './services/bochaService';
// import { generateReport, ReportEvent } from './services/reportService';
import { sendChatRequest, ChatEvent, getChatHistory, getChatTasks, getChatTaskSnapshot, stopChatTask } from './services/chatServices';
import { startProject, fetchProjectData } from './services/deepResearchService';
import { ModelMessage } from './components/Chat/ModelMessage';
import { UserMessage } from './components/Chat/UserMessage';
import { InputArea } from './components/Chat/InputArea';
import { FeatureIntro } from './components/Chat/FeatureIntro';
import { SuggestionCard } from './components/Chat/SuggestionCard';
import { SquarePen, Sun, Moon, ChevronDown, Sparkles } from './components/UI/Icons';
import { Header } from './components/Layout/Header';
import { verifyTicket } from './services/authService/index';
import { ResearchView } from './components/DeepResearch/ResearchView';
import { getFriendlyErrorMessage } from './utils/errorUtils';
import { getRuntimeConfig } from './src/utils/runtimeConfig';
import { saveResearchTask, removeResearchTask, updateResearchTask, getRunningTasks, cleanupOldTasks } from './utils/researchTaskManager';

// Generate unique message ID to avoid key conflicts
let messageIdCounter = 0;
const generateMessageId = (): string => {
  return `${Date.now()}-${messageIdCounter++}-${Math.random().toString(36).substr(2, 9)}`;
};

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

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = localStorage.getItem('app_messages');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.map((m: Message) => ({ ...m, isStreaming: false }));
      }
      return [];
    } catch {
      return [];
    }
  });
  const [historyMessages, setHistoryMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  // Auth & UI State
  const [userInfo, setUserInfo] = useState<{ name?: string; staffCode: string; deputyNumber?: string } | null>(() => {
    try {
      const saved = localStorage.getItem('app_user_info');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isAuthorized, setIsAuthorized] = useState(() => !!userInfo);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [historyStatus, setHistoryStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [mode, setMode] = useState<'chat' | 'research'>(() => {
    return (localStorage.getItem('app_mode') as 'chat' | 'research') || 'chat';
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const staffCodeRef = useRef<string>(userInfo?.staffCode || '');
  const historyEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const stopGenerationRef = useRef(false);
  const activeResumeTaskIdsRef = useRef<Set<string>>(new Set());

  // Scroll to end of history when loaded
  useEffect(() => {
    if (historyStatus === 'loaded' && historyMessages.length > 0) {
      // Scroll to the divider (end of history) so user sees the recent history
      // Use setTimeout to ensure render
      setTimeout(() => {
        historyEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'center' });
      }, 100);
    }
  }, [historyStatus, historyMessages]);

  const loadHistory = async (code: string) => {
    if (!code) return;
    setHistoryStatus('loading');
    try {
      const history = await getChatHistory(code);

      // Filter out messages that already exist in current messages to avoid duplicate keys
      const currentMessageIds = new Set(messages.map(m => m.id));
      const uniqueHistory = history.filter(msg => !currentMessageIds.has(msg.id));

      setHistoryMessages(uniqueHistory);
      setHistoryStatus('loaded');
      if (uniqueHistory.length > 0) {
        setShowScrollBottom(true);
      }

      // Check for running research tasks in history and resume polling
      for (const msg of uniqueHistory) {
        if (msg.meta?.researchState) {
          const projectStatus = msg.meta.researchState.project?.status;
          const projectId = msg.meta.researchState.project?.id;

          if (projectStatus === 'running' && projectId) {
            console.log(`Found running research task in history: ${projectId}`);
            // Resume polling for this task
            resumeHistoryResearchTask({
              projectId,
              messageId: msg.id,
              userQuery: msg.meta.researchState.project.goal || '',
              staffCode: code
            });
          }
        }
      }

      await resumeRunningTasks(code);
    } catch (err) {
      console.error("Failed to load history", err);
      setHistoryStatus('error');
    }
  };

  // Auth Check
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ticket = params.get('ticket');
    console.log('获取到了路径中ticket=', ticket);
    if (!ticket) {
      if (userInfo?.staffCode) {
        // Restore session from storage
        setIsAuthorized(true);
        setIsLoadingAuth(false);
        staffCodeRef.current = userInfo.staffCode;
        return;
      }

      // BYPASS AUTH
      // console.log('No ticket found, bypassing auth for dev/testing...');
      // const mockUser = {
      //   name: 'Guest',
      //   staffCode: 'GUEST_001',
      //   deputyNumber: ''
      // };
      // setUserInfo(mockUser);
      // setIsAuthorized(true);
      // staffCodeRef.current = mockUser.staffCode;
      setIsLoadingAuth(false);
      setAuthError('缺少灵犀助手跳转的ticket，请从灵犀助手进入或使用下方按钮模拟。');
      return;
    }

    setAuthError(null);
    setHistoryStatus('idle');

    verifyTicket(ticket).then(async (res) => {
      if (res.success && res.user?.staffCode) {
        setIsAuthorized(true);
        staffCodeRef.current = res.user.staffCode;
        setUserInfo(res.user);
        setMessages([]);

        // Don't auto-load history
        // await loadHistory(res.user.staffCode);

        // Clean URL after success
        window.history.replaceState(null, '', window.location.pathname);
      } else {
        setIsAuthorized(false);
        setAuthError(res.error || '单点登录校验失败');
      }
      setIsLoadingAuth(false);
    });
  }, []);

  // Resume unfinished research tasks on mount
  useEffect(() => {
    if (!isAuthorized || !staffCodeRef.current) return;

    // Cleanup old tasks first
    cleanupOldTasks();

    // Get running tasks from localStorage
    const runningTasks = getRunningTasks();

    if (runningTasks.length > 0) {
      console.log(`Resuming ${runningTasks.length} research task(s)...`);

      // Resume each task
      runningTasks.forEach(task => {
        // Only resume if staffCode matches
        if (task.staffCode === staffCodeRef.current) {
          resumeResearchTask(task);
        }
      });
    }
  }, [isAuthorized]);

  // Resume running tasks on mount/return
  useEffect(() => {
    if (!isAuthorized || !staffCodeRef.current) return;
    resumeRunningTasks(staffCodeRef.current);
  }, [isAuthorized]);

  // Pull to refresh logic
  const [pullY, setPullY] = useState(0);
  const touchStartRef = useRef(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (mainRef.current?.scrollTop === 0) {
      touchStartRef.current = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const main = mainRef.current;
    if (!main) return;

    if (main.scrollTop === 0 && historyStatus === 'idle') {
      const y = e.touches[0].clientY;
      const diff = y - touchStartRef.current;
      if (diff > 0) {
        // Add resistance
        setPullY(Math.min(diff * 0.5, 100));
      }
    }
  };

  const handleTouchEnd = () => {
    if (pullY > 50 && historyStatus === 'idle' && staffCodeRef.current) {
      loadHistory(staffCodeRef.current);
    }
    setPullY(0);
  };



  // Persist State
  useEffect(() => {
    localStorage.setItem('app_messages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    if (userInfo) {
      localStorage.setItem('app_user_info', JSON.stringify(userInfo));
      if (userInfo.staffCode) staffCodeRef.current = userInfo.staffCode;
    }
  }, [userInfo]);

  useEffect(() => {
    localStorage.setItem('app_mode', mode);
  }, [mode]);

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
  };

  const scrollToBottom = (behavior: ScrollBehavior = 'auto') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    // Check if the last message is a DeepInsight message that's streaming
    const lastMessage = messages[messages.length - 1];
    const isDeepInsightStreaming = lastMessage?.meta?.researchState && lastMessage?.isStreaming;

    // Only auto-scroll for Report mode, not for DeepInsight mode
    if (!isDeepInsightStreaming) {
      scrollToBottom();
    }
  }, [messages]);

  // Initial scroll on load/restore
  useEffect(() => {
    if (isAuthorized && messages.length > 0) {
      // Use setTimeout to allow render to complete
      setTimeout(() => {
        scrollToBottom('auto');
      }, 100);
      // Double check after a bit longer in case of images/heavy rendering
      setTimeout(() => {
        scrollToBottom('auto');
      }, 500);
    }
  }, [isAuthorized]);

  // handle scroll event to hide/show scroll button
  const handleScroll = (e: React.UIEvent<HTMLElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    // If within 100px of bottom, hide button
    if (scrollHeight - scrollTop - clientHeight < 100) {
      setShowScrollBottom(false);
    } else {
      // If viewing history, show button
      if (historyMessages.length > 0) {
        setShowScrollBottom(true);
      }
    }
  };

  const handleReloadHistory = () => {
    if (staffCodeRef.current) {
      loadHistory(staffCodeRef.current);
    }
  };

  const handleStopGeneration = async () => {
    if (isLoading) {
      setIsLoading(false);
      stopGenerationRef.current = true;
      try {
        const lastModel = messages.slice().reverse().find(m => m.role === Role.MODEL);
        const taskId = lastModel?.meta?.taskId || lastModel?.meta?.backendId || '';
        if (taskId && staffCodeRef.current) {
          await stopChatTask(staffCodeRef.current, taskId);
        }
      } catch (err) {
        console.warn('Failed to stop task:', err);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      // Update the last MODEL message to show stopped status
      setMessages(prev => {
        const lastIndex = prev.length - 1;
        if (lastIndex >= 0 && prev[lastIndex].role === Role.MODEL) {
          const updated = [...prev];
          updated[lastIndex] = {
            ...updated[lastIndex],
            content: updated[lastIndex].content || '灵犀已停止思考',
            isStreaming: false,
            meta: {
              ...updated[lastIndex].meta,
              stopped: true,
              steps: updated[lastIndex].meta?.steps?.map(step => {
                if (step.status === 'loading') {
                  const duration = step.timestamp ? Math.floor((Date.now() - step.timestamp) / 1000) : 0;
                  return {
                    ...step,
                    status: 'error', // Use error or a new 'stopped' status to show red X or just stop
                    description: step.description + ' (已停止)',
                    duration: duration
                  };
                }
                return step;
              })
            }
          };
          return updated;
        }
        return prev;
      });
    }
  };

  const handleNewTopic = () => {
    setMessages(prev => [...prev, {
      id: generateMessageId(),
      role: Role.SYSTEM,
      content: '已开启新问题',
      timestamp: Date.now()
    }]);
  };

  const getProjectStatus = (data: any): string | undefined => {
    // Check both status and completion_status fields
    const status = data?.project?.status || data?.project?.completion_status;
    // Normalize status values - handle various failure states
    if (status === 'error' || status === 'failure' || status === 'failed') {
      return 'failed';
    }
    console.log('获取项目data:', data);
    console.log('获取项目状态Status:', status);
    return status;
  };

  // Resume research task from history messages
  const resumeHistoryResearchTask = async (task: { projectId: string; messageId: string; userQuery: string; staffCode: string }) => {
    try {
      // Fetch latest project data
      console.log('恢复研究任务:');
      const data = await fetchProjectData(task.projectId, task.staffCode);
      const initialStatus = getProjectStatus(data);

      // Update history message with latest research state
      setHistoryMessages(prev => prev.map(msg => {
        if (msg.id !== task.messageId) return msg;

        // Handle different status states
        let messageContent = msg.content;
        if (initialStatus === 'running') {
          messageContent = ''; // Content will be shown from ResearchView
        } else if (initialStatus === 'failed') {
          messageContent = '服务器繁忙，请稍后尝试';
        }

        return {
          ...msg,
          content: messageContent,
          isStreaming: initialStatus === 'running',
          meta: { ...msg.meta, researchState: data }
        };
      }));

      // If still running, continue polling
      if (initialStatus === 'running') {
        let isComplete = false;
        const pollIntervals = [2000, 5000, 10000];
        let pollIndex = 0;

        while (!isComplete && mainRef.current) {
          if (stopGenerationRef.current) break;

          try {
            await new Promise(r => setTimeout(r, pollIntervals[Math.min(pollIndex, pollIntervals.length - 1)]));
            const updatedData = await fetchProjectData(task.projectId, task.staffCode);

            if (stopGenerationRef.current) break;

            const updatedStatus = getProjectStatus(updatedData);

            // Update message based on status
            setHistoryMessages(prev => prev.map(msg => {
              if (msg.id !== task.messageId) return msg;

              let messageContent = msg.content;
              if (updatedStatus === 'failed') {
                messageContent = '服务器繁忙，请稍后尝试';
              } else if (updatedStatus === 'completed') {
                messageContent = ''; // Will show full_result from ResearchView
              }

              return {
                ...msg,
                content: messageContent,
                isStreaming: updatedStatus === 'running',
                meta: { ...msg.meta, researchState: updatedData }
              };
            }));

            if (updatedStatus !== 'running') {
              isComplete = true;
            } else {
              pollIndex += 1;
            }
          } catch (e) {
            console.error("History resume polling error", e);
            // Update message to show error
            setHistoryMessages(prev => prev.map(msg => {
              if (msg.id !== task.messageId) return msg;
              return {
                ...msg,
                content: '服务器繁忙，请稍后尝试',
                isStreaming: false,
                meta: {
                  ...msg.meta,
                  researchState: msg.meta.researchState ? {
                    ...msg.meta.researchState,
                    project: {
                      ...msg.meta.researchState.project,
                      status: 'failed'
                    }
                  } : msg.meta.researchState
                }
              };
            }));
            break;
          }
        }
      }
    } catch (err) {
      console.error("Failed to resume history research task:", err);
      // Update message to show error
      setHistoryMessages(prev => prev.map(msg => {
        if (msg.id !== task.messageId) return msg;
        return {
          ...msg,
          content: '服务器繁忙，请稍后尝试',
          isStreaming: false,
          meta: {
            ...msg.meta,
            researchState: msg.meta.researchState ? {
              ...msg.meta.researchState,
              project: {
                ...msg.meta.researchState.project,
                status: 'failed'
              }
            } : msg.meta.researchState
          }
        };
      }));
    }
  };

  const updateReportStep = (steps: any[], stepId: string, updates: any) => {
    if (!Array.isArray(steps)) return steps;
    return steps.map(step => step.id === stepId ? { ...step, ...updates } : step);
  };

  const mapRuntimeSteps = (runtimeSteps: any[], searchResultsPayload?: any) => {
    if (!Array.isArray(runtimeSteps)) return [];
    const sources = Array.isArray(searchResultsPayload?.sources)
      ? searchResultsPayload.sources.map((item: any) => ({
          title: item.title,
          url: item.url,
          snippet: item.snippet
        }))
      : [];
    return runtimeSteps.map(step => {
      const durationMs = typeof step.duration_ms === 'number' ? step.duration_ms : undefined;
      const updatedAt = step.updated_at ? new Date(step.updated_at).getTime() : undefined;
      return {
        ...step,
        sources: step.id === 'search' && sources.length > 0 ? sources : step.sources,
        duration: typeof durationMs === 'number' ? Math.floor(durationMs / 1000) : step.duration,
        timestamp: updatedAt || step.timestamp
      };
    });
  };

  const mapRuntimeSearchResults = (payload: any) => {
    if (!payload || !Array.isArray(payload.sources)) return [];
    return payload.sources.map((item: any) => ({
      id: item.id,
      name: item.title,
      url: item.url,
      snippet: item.snippet,
      siteName: item.site_name
    }));
  };

  const applyReportEventToHistory = (messageId: string, event: ChatEvent) => {
    setHistoryMessages(prev => prev.map(msg => {
      if (msg.id !== messageId) return msg;

      const meta = { ...(msg.meta || {}) };
      let steps = Array.isArray(meta.steps) ? [...meta.steps] : [];
      let content = msg.content || '';
      let isStreaming = msg.isStreaming;
      const eventType = event.event.toLowerCase();

      switch (eventType) {
        case 'search_start':
          steps = updateReportStep(steps, 'search', { status: 'loading', description: '正在搜索相关资料...' });
          isStreaming = true;
          break;
        case 'search_done':
          steps = updateReportStep(steps, 'search', {
            status: 'done',
            description: event.data?.message || '搜索完成'
          });
          if (event.data?.sources) {
            meta.searchResults = event.data.sources.map((item: any) => ({
              id: item.id,
              name: item.title,
              url: item.url,
              snippet: item.snippet,
              siteName: item.site_name
            }));
          }
          break;
        case 'generate_start':
          steps = updateReportStep(steps, 'generate', { status: 'loading', description: '正在生成内容...' });
          isStreaming = true;
          break;
        case 'content':
          if (event.data?.content) {
            content += event.data.content;
          }
          break;
        case 'image_ready':
          if (event.data?.placeholder_id) {
            const key = String(event.data.placeholder_id);
            meta.images = {
              ...(meta.images || {}),
              [key]: {
                url: normalizeImageUrl(event.data.url || event.data.original_url),
                alt: event.data.alt,
                originalAlt: event.data.original_alt,
                hostpageName: event.data.hostpage_name
              }
            };
          }
          break;
        case 'done':
          steps = updateReportStep(steps, 'generate', { status: 'done', description: '内容生成完成' });
          isStreaming = false;
          break;
        case 'error':
          steps = updateReportStep(steps, 'generate', { status: 'error', description: event.data?.message || '生成失败' });
          isStreaming = false;
          break;
      }

      return {
        ...msg,
        content,
        isStreaming,
        meta: { ...meta, steps }
      };
    }));
  };

  const findMessageById = (messageId: string) => {
    return messages.find(msg => msg.id === messageId) || historyMessages.find(msg => msg.id === messageId);
  };

  const resumeReportStream = async (
    taskId: string,
    staffCode: string,
    userMessageId: string,
    userQuery: string | undefined,
    model?: string
  ) => {
    if (activeResumeTaskIdsRef.current.has(taskId)) return;
    const userMsg = findMessageById(userMessageId);
    const queryText = userMsg?.content || userQuery || '';
    if (!queryText) return;

    activeResumeTaskIdsRef.current.add(taskId);
    try {
      await sendChatRequest({
        query: queryText,
        mode: 'report',
        model: model,
        message_id: taskId,
        use_search: userMsg?.meta?.use_search ?? true,
        search_type: userMsg?.meta?.search_type || 'ai'
      }, staffCode, (event: ChatEvent) => {
        const targetMessageId = event.data?.message_id || `assistant_${taskId}`;
        applyReportEventToHistory(targetMessageId, event);
      });
    } catch (err) {
      console.error("Resume report stream failed", err);
    } finally {
      activeResumeTaskIdsRef.current.delete(taskId);
    }
  };

  const mergeHistoryMessage = (incoming: Message) => {
    setHistoryMessages(prev => {
      const index = prev.findIndex(msg => msg.id === incoming.id);
      if (index >= 0) {
        const updated = [...prev];
        updated[index] = {
          ...updated[index],
          ...incoming,
          meta: { ...updated[index].meta, ...incoming.meta }
        };
        return updated;
      }
      return [...prev, incoming];
    });
  };

  const resumeRunningTasks = async (staffCode: string) => {
    try {
      const tasks = await getChatTasks(staffCode, { status: 'running' });
      if (!tasks.length) return;

      for (const task of tasks) {
        if (task.mode === 'report') {
          const snapshot = await getChatTaskSnapshot(staffCode, task.task_id, true, 2000);
          const runtime = snapshot?.runtime || {};
          const content = runtime.content_partial || '';
          const searchResultsPayload = runtime.search_results || {};
          const steps = mapRuntimeSteps(runtime.steps || [], searchResultsPayload);
          const searchResults = mapRuntimeSearchResults(searchResultsPayload);
          const images = runtime.images || {};

          if (task.assistant_message_id) {
            mergeHistoryMessage({
              id: task.assistant_message_id,
              role: Role.MODEL,
              content: content || '灵犀正在思考',
              mode: 'report',
              timestamp: Date.now(),
              isStreaming: true,
              meta: {
                steps,
                searchResults,
                images,
                taskId: task.task_id,
                backendId: task.assistant_message_id
              }
            });
          }
          if (task.user_message_id) {
            await resumeReportStream(
              task.task_id,
              staffCode,
              task.user_message_id,
              task.user_query,
              task.model
            );
          }
        } else if (task.mode === 'deepinsight' && task.project_id && task.assistant_message_id) {
          const data = await fetchProjectData(task.project_id, staffCode);
          mergeHistoryMessage({
            id: task.assistant_message_id,
            role: Role.MODEL,
            content: '',
            mode: 'deepinsight',
            timestamp: Date.now(),
            isStreaming: true,
            meta: { researchState: data }
          });

          resumeHistoryResearchTask({
            projectId: task.project_id,
            messageId: task.assistant_message_id,
            userQuery: data?.project?.goal || '',
            staffCode: staffCode
          });
        }
      }
    } catch (err) {
      console.error("Failed to resume running tasks", err);
    }
  };

  // Resume research task from localStorage
  const resumeResearchTask = async (task: { projectId: string; messageId: string; userQuery: string; staffCode: string }) => {
    try {
      // Check if message already exists to avoid duplicates
      const existingMsg = messages.find(m => m.id === task.messageId);

      // Fetch latest project data
      const data = await fetchProjectData(task.projectId, task.staffCode);
      const initialStatus = getProjectStatus(data);

      if (existingMsg) {
        // Update existing message with latest research state
        setMessages(prev => prev.map(msg => {
          if (msg.id !== task.messageId) return msg;

          // Handle different status states
          let messageContent = msg.content;
          if (initialStatus === 'running') {
            messageContent = ''; // Content will be shown from ResearchView
          } else if (initialStatus === 'failed') {
            messageContent = '服务器繁忙，请稍后尝试';
          }

          return {
            ...msg,
            content: messageContent,
            isStreaming: initialStatus === 'running',
            meta: { ...msg.meta, researchState: data }
          };
        }));
      } else {
        // Create message with research state
        let messageContent = '';
        if (initialStatus === 'failed') {
          messageContent = '服务器繁忙，请稍后尝试';
        }

        const restoredMessage: Message = {
          id: task.messageId,
          role: Role.MODEL,
          content: messageContent,
          timestamp: Date.now(),
          isStreaming: initialStatus === 'running',
          meta: {
            researchState: data
          }
        };

        setMessages(prev => [...prev, restoredMessage]);
      }

      // If still running, continue polling
      if (initialStatus === 'running') {
        let isComplete = false;
        const pollIntervals = [2000, 5000, 10000];
        let pollIndex = 0;

        while (!isComplete && mainRef.current) {
          if (stopGenerationRef.current) break;

          try {
            await new Promise(r => setTimeout(r, pollIntervals[Math.min(pollIndex, pollIntervals.length - 1)]));
            const updatedData = await fetchProjectData(task.projectId, task.staffCode);

            if (stopGenerationRef.current) break;

            const updatedStatus = getProjectStatus(updatedData);

            // Update message based on status
            setMessages(prev => prev.map(msg => {
              if (msg.id !== task.messageId) return msg;

              let messageContent = msg.content;
              if (updatedStatus === 'failed') {
                messageContent = '服务器繁忙，请稍后尝试';
              } else if (updatedStatus === 'completed') {
                messageContent = ''; // Will show full_result from ResearchView
              }

              return {
                ...msg,
                content: messageContent,
                isStreaming: updatedStatus === 'running',
                meta: { ...msg.meta, researchState: updatedData }
              };
            }));

            if (updatedStatus !== 'running') {
              isComplete = true;
              removeResearchTask(task.projectId);
            } else {
              pollIndex += 1;
            }
          } catch (e) {
            console.error("Resume polling error", e);
            // Update message to show error
            setMessages(prev => prev.map(msg => {
              if (msg.id !== task.messageId) return msg;
              return {
                ...msg,
                content: '服务器繁忙，请稍后尝试',
                isStreaming: false,
                meta: {
                  ...msg.meta,
                  researchState: msg.meta.researchState ? {
                    ...msg.meta.researchState,
                    project: {
                      ...msg.meta.researchState.project,
                      status: 'failed'
                    }
                  } : msg.meta.researchState
                }
              };
            }));
            removeResearchTask(task.projectId);
            break;
          }
        }
      } else {
        // Task already completed or failed, remove from localStorage
        removeResearchTask(task.projectId);
      }
    } catch (err) {
      console.error("Failed to resume research task:", err);
      // Update message to show error
      setMessages(prev => prev.map(msg => {
        if (msg.id === task.messageId) {
          return {
            ...msg,
            content: '服务器繁忙，请稍后尝试',
            isStreaming: false,
            meta: {
              ...msg.meta,
              researchState: msg.meta.researchState ? {
                ...msg.meta.researchState,
                project: {
                  ...msg.meta.researchState.project,
                  status: 'failed'
                }
              } : msg.meta.researchState
            }
          };
        }
        return msg;
      }));
      removeResearchTask(task.projectId);
    }
  };

  // Normalize image URL so mobile clients can fetch backend images via the same origin.
  const normalizeImageUrl = (rawUrl: string): string => {
    const runtimeConfig = getRuntimeConfig();
    const apiPrefix = runtimeConfig.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2';
    const normalizedPrefix = apiPrefix.replace(/\/$/, '');
    const rewriteAgentV2Path = (pathWithQuery: string) => {
      if (!pathWithQuery.startsWith('/agentV2/')) return null;
      return `${window.location.origin}${normalizedPrefix}${pathWithQuery.replace(/^\/agentV2/, '')}`;
    };

    if (rawUrl.startsWith('/agentV2/')) {
      return rewriteAgentV2Path(rawUrl) || rawUrl;
    }

    try {
      const parsed = new URL(rawUrl);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        const rewritten = rewriteAgentV2Path(`${parsed.pathname}${parsed.search}${parsed.hash}`);
        if (rewritten) return rewritten;
        parsed.hostname = window.location.hostname;
        parsed.port = window.location.port;
        parsed.protocol = window.location.protocol;
        return parsed.toString();
      }
      return rawUrl;
    } catch {
      return rawUrl;
    }
  };

  const handleSendMessage = async (text: string, file: File | null = null, attachment?: { mimeType: string; data: string }, useSearch: boolean = false, researchConfig?: AppConfig, model?: string) => {
    if (!staffCodeRef.current) {
      setMessages(prev => [...prev, {
        id: generateMessageId(),
        role: Role.SYSTEM,
        content: '请先通过灵犀助手完成单点登录。',
        timestamp: Date.now()
      }]);
      return;
    }

    stopGenerationRef.current = false;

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
      id: generateMessageId(),
      role: Role.USER,
      content: text,
      timestamp: Date.now(),
      attachment: finalAttachment
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    // --- Research Mode Handler ---
    if (mode === 'research' && researchConfig) {
      const modelMsgId = generateMessageId();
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
        const fallbackConfig = {
          llm: { provider: 'openai', model: 'gpt-4', temperature: 0.5, timeout: 60, max_retries: 3 },
          execution: { max_concurrent_nodes: 2, max_execution_steps: 30, max_recursion_depth: 3, task_timeout_seconds: 120 },
          cache: { enabled: true, ttl_seconds: 3600, max_size: 1000, cache_type: 'memory' },
          project: { goal: text, max_steps: 30 }
        };
        const effectiveConfig = researchConfig || fallbackConfig;
        const deepinsightModel = model || effectiveConfig.llm.model;

        const project = await startProject(
          {
            goal: text,
            max_steps: effectiveConfig.execution.max_execution_steps || 30,
            config: {
              ...effectiveConfig,
              project: { ...effectiveConfig.project, goal: text }
            }
          },
          {
            staffCode: staffCodeRef.current,
            messageId: userMsg.id,
            model: deepinsightModel,
            file
          }
        );

        // Save research task to localStorage for recovery
        saveResearchTask({
          projectId: project.id,
          messageId: modelMsgId,
          userQuery: text,
          timestamp: Date.now(),
          status: 'running',
          staffCode: staffCodeRef.current
        });

        setMessages(prev => prev.map(msg => {
          if (msg.id !== modelMsgId) return msg;
          return {
            ...msg,
            meta: {
              ...msg.meta,
              researchState: {
                project,
                state: { all_nodes: {}, graphs: {}, overall_project_goal: text, root_graph_id: 'root' }
              }
            }
          };
        }));

        // Poll for updates
        let isComplete = false;
        const pollIntervals = [2000, 5000, 10000];
        let pollIndex = 0;
        while (!isComplete && mainRef.current) { // Basic mounted check
          if (stopGenerationRef.current) {
            // Update message state before breaking
            // setMessages(prev => prev.map(msg => {
            //   if (msg.id !== modelMsgId) return msg;
            //   return {
            //     ...msg,
            //     content: msg.content || '灵犀已停止思考',
            //     isStreaming: false,
            //     meta: { ...msg.meta }
            //   };
            // }));
            break;
          }
          try {
            const data = await fetchProjectData(project.id, staffCodeRef.current);

            if (stopGenerationRef.current) {
              // Update message state before breaking
              // setMessages(prev => prev.map(msg => {
              //   if (msg.id !== modelMsgId) return msg;
              //   return {
              //     ...msg,
              //     content: msg.content || '灵犀已停止思考',
              //     isStreaming: false,
              //     meta: { ...msg.meta, researchState: data }
              //   };
              // }));
              break;
            }

            const updatedStatus = getProjectStatus(data);

            setMessages(prev => prev.map(msg => {
              if (msg.id !== modelMsgId) return msg;

              let messageContent = msg.content;
              if (updatedStatus === 'failed') {
                messageContent = '服务器繁忙，请稍后尝试';
              } else if (updatedStatus === 'completed') {
                messageContent = '';
              }

              return {
                ...msg,
                content: messageContent,
                isStreaming: updatedStatus === 'running',
                meta: { ...msg.meta, researchState: data }
              };
            }));

            if (updatedStatus !== 'running') {
              isComplete = true;
              // Remove completed task from localStorage
              removeResearchTask(data.project.id);
            } else {
              const waitMs = pollIntervals[Math.min(pollIndex, pollIntervals.length - 1)];
              pollIndex += 1;
              await new Promise(r => setTimeout(r, waitMs));
            }
          } catch (e) {
            console.error("Polling error", e);
            setMessages(prev => prev.map(msg => {
              if (msg.id !== modelMsgId) return msg;
              return {
                ...msg,
                content: '服务器繁忙，请稍后尝试',
                isStreaming: false,
                meta: {
                  ...msg.meta,
                  researchState: msg.meta.researchState ? {
                    ...msg.meta.researchState,
                    project: {
                      ...msg.meta.researchState.project,
                      status: 'failed'
                    }
                  } : msg.meta.researchState
                }
              };
            }));
            // Remove failed task from localStorage
            removeResearchTask(project.id);
            break;
          }
        }
      } catch (err) {
        console.error("Research failed", err);
        const errorMsg = err instanceof Error ? err.message : String(err);
        const friendlyMsg = getFriendlyErrorMessage(errorMsg);
        setMessages(prev => prev.map(msg => msg.id === modelMsgId ? { ...msg, content: friendlyMsg, isStreaming: false } : msg));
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

      abortControllerRef.current = new AbortController();

      await sendChatRequest({
        query: text,
        mode: 'report',
        model: model,
        file: file,
        use_search: true
      }, staffCodeRef.current, (event: ChatEvent) => {
        setMessages(prev => prev.map(msg => {
          if (msg.id !== modelMsgId) return msg;

          const newMeta = { ...msg.meta };
          const newSteps = [...(newMeta.steps || [])];
          let newContent = msg.content;
          let newIsStreaming = msg.isStreaming;

          // Normalize event type to lowercase to match existing logic
          const eventType = event.event.toLowerCase();

          switch (eventType) {
            case 'init':
              if (event.data.message_id) {
                newMeta.backendId = event.data.message_id;
              }
              if (event.data.task_id) {
                newMeta.taskId = event.data.task_id;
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
                } else if (event.data.type === 'search' && !event.data.result && !event.data.sources) {
                  // Handle search_done without explicit results (e.g. from new router)
                  // If result_count is present, use it.
                  sourceCount = event.data.result_count || 0;
                }


                newSteps[0] = {
                  ...newSteps[0],
                  status: 'done',
                  description: `已完成资料搜索，找到 ${sourceCount} 条结果`,// (耗时 ${durationText})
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
              const { placeholder_id, url, original_url, alt, original_alt, hostpage_name } = event.data;
              const imageUrl = url || original_url;
              if (placeholder_id && imageUrl) {
                const key = String(placeholder_id);
                newMeta.images = {
                  ...newMeta.images,
                  [key]: {
                    url: normalizeImageUrl(imageUrl),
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
                  description: `内容生成完成`,// (耗时 ${durationText})
                  timestamp: Date.now(),
                  duration: duration
                };
              }
              newIsStreaming = false;
              break;
            case 'error':
              const friendlyMsg = getFriendlyErrorMessage(event.data.message);
              // Avoid technical error dumps in the message body, show friendly tip
              newContent += `${friendlyMsg}`;

              // Update step status to error if it was loading
              if (newSteps[0] && newSteps[0].status === 'loading') {
                newSteps[0] = { ...newSteps[0], status: 'error', description: friendlyMsg };
              }
              if (newSteps[1] && newSteps[1].status === 'loading') {
                newSteps[1] = { ...newSteps[1], status: 'error', description: friendlyMsg };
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
      }, abortControllerRef.current.signal);
    } catch (error) {
      setMessages(prev =>
        prev.map(msg =>
          msg.id === modelMsgId
            ? { ...msg, content: "聚智快览小助手遇到了一点小错误，请重试。", isStreaming: false }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleSimulateLingxiJump = () => {
    const mockTicket = `mock-ticket-${Date.now()}`;
    const url = new URL(window.location.href);
    url.searchParams.set('ticket', mockTicket);
    window.location.href = url.toString();
  };

  const handleRegenerate = async (messageId: string) => {
    // TODO: Implement regenerate using the new backend service
    console.log("Regenerate feature pending implementation for new backend");
  };

  if (isLoadingAuth) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#f8fafc] dark:bg-slate-950 text-gray-500">
        <div className="flex flex-col items-center gap-2">
          {/* <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div> */}
          {/* <span>正在验证权限...</span> */}
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#f8fafc] dark:bg-slate-950 p-4">
        <img
          src={noAuthImage}
          alt="无权限"
          className="max-w-full object-contain"
          style={{ width: 280, height: 'auto' }}
        />
        <div
          className="mt-4 mb-8 text-center px-4"
          style={{ fontSize: 18, color: '#666666' }}
        >
          {'抱歉,您暂无访问权限'}
        </div>
        {/* <button
          onClick={() => window.history.back()}
          className="flex items-center justify-center rounded-lg text-white active:scale-95 transition-transform"
          style={{ width: 280, height: 48, backgroundColor: '#4A90E5', fontSize: 16 }}
        >
          返回
        </button> */}
      </div>
    );
  }

  return (
    <div
      className="h-[100dvh] w-full dark:bg-slate-950 text-gray-900 dark:text-gray-100 font-sans flex flex-col transition-colors duration-300 overflow-hidden bg-app-gradient"
    >
      {/* Header */}
      {/* <Header title={mode === 'research' ? "深度研究" : "聚智快览"} onBack={() => window.history.back()} isDarkMode={isDarkMode} onToggleTheme={toggleTheme} mode={mode} onToggleMode={handleToggleMode} /> */}
      {/* <Header title="聚智快览" onBack={() => window.history.back()} isDarkMode={isDarkMode} onToggleTheme={toggleTheme} onToggleMode={handleToggleMode} /> */}
      {/* Content Wrapper */}
      <div className="flex-1 flex flex-col overflow-hidden relative w-full">
        {/* Feature Intro Bar */}
        {/* <FeatureIntro onClose={() => { }} /> */}

        {/* Main Chat Area */}
        <main
          ref={mainRef}
          className="flex-1 w-full overflow-y-auto overflow-x-hidden relative scroll-smooth no-scrollbar"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onScroll={handleScroll}
        >
          {/* Container for messages with bottom padding to avoid input overlap */}
          <div className="w-full pb-4 pt-0">

            {/* Pull Indicator / Load History Button */}
            <div
              style={{
                height: pullY > 0 ? pullY : 'auto',
                minHeight: historyStatus === 'idle' ? '40px' : '0',
                opacity: 1,
                transition: pullY === 0 ? 'all 0.3s' : 'none'
              }}
              className="w-full flex items-center justify-center overflow-hidden transition-all"
            >
              {/* Clickable button for loading history (works on desktop) */}
              {pullY === 0 && historyStatus === 'idle' && (
                <button
                  onClick={() => staffCodeRef.current && loadHistory(staffCodeRef.current)}
                  className="text-[10px] text-gray-400 dark:text-gray-500 hover:text-blue-500 dark:hover:text-blue-400 flex items-center gap-2 py-3 transition-colors duration-200 cursor-pointer active:scale-95"
                >
                  <ChevronDown size={14} />
                  <span>点击加载历史消息</span>
                </button>
              )}

              {/* Pull indicator (for mobile touch) */}
              {pullY > 0 && (
                <div className="text-[10px] text-gray-400 dark:text-gray-500 flex items-center gap-2 py-3">
                  {pullY > 50 ? <Sparkles size={14} className="animate-spin" /> : <ChevronDown size={14} />}
                  {pullY > 50 ? '释放加载历史' : '下拉加载历史消息'}
                </div>
              )}
            </div>

            {/* {userInfo?.staffCode && (
              <div className="px-4 pt-2 text-[12px] text-gray-500 dark:text-gray-400">
                已通过单点登录，当前工号：{userInfo.staffCode}
              </div>
            )} */}

            {historyStatus === 'loading' && (
              <div className="w-full flex items-center justify-center py-[10px] text-[12px] text-[#a2a2a2]">
                正在同步历史消息...
              </div>
            )}

            {historyStatus === 'error' && (
              <div className="w-full flex flex-col items-center justify-center gap-2 py-[10px] text-[12px] text-[#a2a2a2]">
                <span>历史消息加载失败</span>
                <button
                  onClick={handleReloadHistory}
                  className="px-3 py-1 rounded-lg bg-blue-600 text-white text-xs active:scale-95"
                >
                  重新加载
                </button>
              </div>
            )}

            {historyStatus === 'loaded' && historyMessages.length > 0 && (
              <>
                {historyMessages.map((msg) => {
                  if (msg.role === Role.SYSTEM) {
                    return (
                      <div key={msg.id} className="w-full flex items-center justify-center py-[10px]">
                        <div className="h-[1px] flex-1 bg-gray-200 dark:bg-slate-800 mx-4"></div>
                        <span className="text-[10px] text-[#a2a2a2]">{msg.content}</span>
                        <div className="h-[1px] flex-1 bg-gray-200 dark:bg-slate-800 mx-4"></div>
                      </div>
                    );
                  }

                  // Check for DeepInsight Research View
                  if (msg.meta?.researchState) {
                    const nodes = Object.values(msg.meta.researchState.state?.all_nodes || {}) as NodeData[];
                    const rootNode = nodes.find(n => n.task_id === 'root');
                    const finalReport = (rootNode?.aux_data?.full_result && typeof rootNode.aux_data.full_result === 'string')
                      ? rootNode.aux_data.full_result
                      : null;

                    // Check task status
                    const projectStatus = msg.meta.researchState.project?.status;
                    const isTaskRunning = projectStatus === 'running' && !msg.meta?.stopped;
                    const isTaskFailed = projectStatus === 'failed';
                    const isTaskCompleted = projectStatus === 'completed';

                    // Determine content to display
                    let displayContent = '';
                    if (isTaskFailed) {
                      displayContent = msg.content || '服务器繁忙，请稍后尝试';
                    } else if (isTaskCompleted && finalReport) {
                      displayContent = finalReport;
                    } else if (!isTaskRunning && msg.content) {
                      displayContent = msg.content;
                    }

                    return (
                      <React.Fragment key={msg.id}>
                        <div className="w-full max-w-3xl mx-auto px-4 mb-[20px] animate-fade-in">
                          <ResearchView data={msg.meta.researchState} isStreaming={isTaskRunning} />
                        </div>
                        {(displayContent || isTaskRunning) && (
                          <ModelMessage
                            id={`${msg.id}-report`}
                            content={displayContent}
                            isStreaming={isTaskRunning}
                          />
                        )}
                      </React.Fragment>
                    );
                  }

                  return msg.role === Role.MODEL ? (
                    <ModelMessage
                      key={msg.id}
                      id={msg.id}
                      content={msg.content}
                      isStreaming={msg.isStreaming}
                      mode={msg.mode}
                      steps={msg.meta?.steps}
                      images={msg.meta?.images}
                      searchResults={msg.meta?.searchResults}
                      sourceCount={msg.meta?.sourceCount}
                    />
                  ) : (
                    <UserMessage key={msg.id} content={msg.content} />
                  );
                })}
                <div ref={historyEndRef} className="w-full flex items-center justify-center py-[10px]">
                  {/* <div className="h-[1px] flex-1 bg-gray-200 dark:bg-slate-800 mx-4"></div>
                  <span className="text-[10px] text-[#a2a2a2]">以上是历史消息</span>
                  <div className="h-[1px] flex-1 bg-gray-200 dark:bg-slate-800 mx-4"></div> */}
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

                // Check task status
                const projectStatus = msg.meta.researchState.project?.status;
                const isTaskRunning = projectStatus === 'running' && !msg.meta?.stopped;
                const isTaskFailed = projectStatus === 'failed';
                const isTaskCompleted = projectStatus === 'completed';

                // Determine content to display
                let displayContent = '';
                if (isTaskFailed) {
                  displayContent = msg.content || '服务器繁忙，请稍后尝试';
                } else if (isTaskCompleted && finalReport) {
                  displayContent = finalReport;
                } else if (!isTaskRunning && msg.content) {
                  displayContent = msg.content;
                }

                return (
                  <React.Fragment key={msg.id}>
                    <div className="w-full max-w-3xl mx-auto px-4 mb-[20px] animate-fade-in">
                      <ResearchView data={msg.meta.researchState} isStreaming={isTaskRunning} />
                    </div>
                    {(displayContent || isTaskRunning) && (
                      <ModelMessage
                        id={`${msg.id}-report`}
                        content={displayContent}
                        isStreaming={isTaskRunning}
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
