
import React, { useState, useRef, useEffect } from 'react';
import { SendHorizontal, Mic, Plus, Globe, X, Camera, FileText, FileSpreadsheet, File as FileIcon, FileCode, Square, ArrowDown, Sparkles } from '../UI/Icons';
import { HiChevronDoubleDown } from "react-icons/hi";
import { Folder, Image as LucideImage, FileDigit, FileType, Brain, Settings, MessageSquare, MessageCircleMore } from 'lucide-react';
import { bridgeService } from '../../services/bridgeService';
import { PermissionDialog } from '../UI/PermissionDialog';
import { AppConfig } from '../../types';
import { ConfigModal } from '../../components/DeepResearch/ConfigModal';
import { SUPPORTED_MODELS, DEFAULT_MODEL } from '../../services/modelList';

interface InputAreaProps {
  onSend: (message: string, file?: File | null, attachment?: { mimeType: string; data: string }, useSearch?: boolean, researchConfig?: AppConfig, model?: string) => void;
  isLoading: boolean;
  onStopGeneration?: () => void;
  onNewTopic?: () => void;
  onScrollToBottom?: () => void;
  showScrollButton?: boolean;
  mode?: 'chat' | 'research';
  onModeChange?: (mode: 'chat' | 'research') => void;
}

interface SelectedFile {
  id: string;
  file: File;
  name: string;
  size: string;
  type: 'pdf' | 'excel' | 'word' | 'image' | 'other';
  preview?: string;
}

const DEFAULT_RESEARCH_CONFIG: AppConfig = {
  llm: { provider: 'openai', model: 'gpt-4', temperature: 0.7, timeout: 30, max_retries: 3 },
  execution: { max_concurrent_nodes: 6, max_execution_steps: 100, max_recursion_depth: 2, task_timeout_seconds: 300 },
  cache: { enabled: true, ttl_seconds: 3600, max_size: 1000, cache_type: 'memory' },
  project: { goal: '', max_steps: 100 }
};

export const InputArea: React.FC<InputAreaProps> = ({ onSend, isLoading, onStopGeneration, onNewTopic, onScrollToBottom, showScrollButton, mode = 'chat', onModeChange }) => {
  const [input, setInput] = useState('');
  const [isSearchEnabled, setIsSearchEnabled] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>(DEFAULT_MODEL);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [permissionDialog, setPermissionDialog] = useState<{ isOpen: boolean; type: 'camera' | 'album' | 'microphone' | null }>({ isOpen: false, type: null });

  // Research Config State
  const [showConfig, setShowConfig] = useState(false);
  const [researchConfig, setResearchConfig] = useState<AppConfig>(DEFAULT_RESEARCH_CONFIG);
  const configRef = useRef<HTMLDivElement>(null);

  // Refs
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null); // For "Album"
  const docInputRef = useRef<HTMLInputElement>(null);   // For "File"
  const cameraInputRef = useRef<HTMLInputElement>(null); // For "Camera"
  const isComposing = useRef(false);
  const modelSelectorRef = useRef<HTMLDivElement>(null);

  // Close model/config selector when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modelSelectorRef.current && !modelSelectorRef.current.contains(event.target as Node)) {
        setShowModelSelector(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Initialize speech recognition floating window
  useEffect(() => {
    bridgeService.initSpeechFloating((data) => {
      console.log('[InputArea] Speech recognition result:', data);

      if (data.operationType === '2' && data.voiceMessage) {
        // Successfully got speech result
        if (data.voiceMessage.messageType === '0') {
          // Text message
          const text = data.voiceMessage.messageText;
          if (text) {
            // Set the text to input or send directly
            setInput(text);
          }
        } else if (data.voiceMessage.messageType === '1') {
          // Audio message - could handle audio file path if needed
          console.log('[InputArea] Audio file path:', data.voiceMessage.messageVoiceFilePath);
        }
      } else if (data.operationType === '1') {
        // Speaking time too short
        console.log('[InputArea] Speaking time too short');
      } else if (data.operationType === '0') {
        // Cancelled
        console.log('[InputArea] Speech recognition cancelled');
      }
    });

    // Cleanup on unmount
    return () => {
      bridgeService.dismissSpeechFloating();
    };
  }, []);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'pdf': return <FileText size={24} className="text-red-500" />;
      case 'excel': return <FileSpreadsheet size={24} className="text-green-500" />;
      case 'word': return <FileText size={24} className="text-blue-500" />;
      case 'image': return <LucideImage size={24} className="text-purple-500" />;
      default: return <FileIcon size={24} className="text-gray-500" />;
    }
  };

  const getFileType = (filename: string, mime: string): SelectedFile['type'] => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (mime.startsWith('image/')) return 'image';
    if (ext === 'pdf') return 'pdf';
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) return 'excel';
    if (['doc', 'docx'].includes(ext || '')) return 'word';
    return 'other';
  };

  const handleSend = () => {
    if ((input.trim() || selectedFiles.length > 0) && !isLoading) {

      let attachmentData = undefined;
      let fileToSend: File | null = null;

      if (selectedFiles.length > 0) {
        const first = selectedFiles[0];
        fileToSend = first.file;
        if (first.type === 'image' && first.preview) {
          const base64Data = first.preview.split(',')[1];
          attachmentData = { mimeType: first.file.type, data: base64Data };
        }
      }

      const textToSend = input.trim();

      // Update goal in config if research mode
      let finalResearchConfig = undefined;
      if (mode === 'research') {
        finalResearchConfig = {
          ...researchConfig,
          project: { ...researchConfig.project, goal: textToSend }
        };
      }

      onSend(textToSend, fileToSend, attachmentData, isSearchEnabled, finalResearchConfig, selectedModel);

      setInput('');
      setSelectedFiles([]);
      setIsMenuOpen(false);
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, isImageInput: boolean = false) => {
    if (e.target.files) {
      const newFiles: SelectedFile[] = Array.from(e.target.files).map(file => {
        const type = getFileType(file.name, file.type);
        let preview = undefined;
        if (type === 'image') {
          preview = URL.createObjectURL(file);
        }
        return {
          id: Math.random().toString(36).substr(2, 9),
          file,
          name: file.name,
          size: formatFileSize(file.size),
          type,
          preview
        };
      });

      if (isImageInput) {
        const invalid = newFiles.some(f => f.type !== 'image');
        if (invalid) {
          alert('Please select valid image files.');
          return;
        }
        const file = newFiles[0].file;
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64String = reader.result as string;
          setSelectedFiles(prev => prev.map(f => f.id === newFiles[0].id ? { ...f, preview: base64String } : f));
        };
        reader.readAsDataURL(file);
      }

      setSelectedFiles(prev => [...prev, ...newFiles]);
      setIsMenuOpen(false);
    }
    e.target.value = '';
  };

  const removeFile = (id: string) => {
    setSelectedFiles(prev => prev.filter(f => f.id !== id));
  };


  const handleCameraClick = async () => {
    const hasPermission = await bridgeService.checkCameraPermission();
    if (hasPermission) {
      cameraInputRef.current?.click();
    } else {
      setPermissionDialog({ isOpen: true, type: 'camera' });
    }
  };

  const handleAlbumClick = async () => {
    const hasPermission = await bridgeService.checkAlbumPermission();
    if (hasPermission) {
      imageInputRef.current?.click();
    } else {
      setPermissionDialog({ isOpen: true, type: 'album' });
    }
  };

  const handleVoiceClick = async () => {
    const hasPermission = await bridgeService.checkMicrophonePermission();
    if (hasPermission) {
      bridgeService.showSpeechFloatWithAnimation();
    } else {
      setPermissionDialog({ isOpen: true, type: 'microphone' });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing.current && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      if (input === '') {
        textareaRef.current.style.height = '24px';
      } else {
        textareaRef.current.style.height = 'auto';
        const newHeight = Math.min(textareaRef.current.scrollHeight, 96);
        textareaRef.current.style.height = `${newHeight}px`;
      }
    }
  }, [input]);

  return (
    <div
      className="w-full relative bg-white dark:bg-slate-950 z-50 transition-all duration-300 safe-area-bottom px-3 " //shadow-[0_-2px_10px_rgba(0,0,0,0.05)] dark:shadow-[0_-2px_10px_rgba(0,0,0,0.2)]
      style={{ paddingBottom: isMenuOpen ? '0px' : '16px', paddingTop: '16px' }}
    >
      <div className="max-w-3xl mx-auto relative">
        {/* Floating Function Bar */}
        <div className="absolute bottom-full left-0 w-full flex justify-center pb-3 z-20 pointer-events-none">
          <div className="flex items-center gap-3 pointer-events-auto">
            {/* ... (Keep floating buttons same as existing logic) ... */}
            {!isLoading && !showScrollButton && (
              <button
                onClick={onNewTopic}
                className="h-[38px] px-4 bg-white dark:bg-slate-800 rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.08)] border border-gray-100 dark:border-slate-700 flex items-center gap-2  text-return text-gray-return dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors active:scale-95"
              >
                <MessageCircleMore size={18} className="text-primary" />
                开启新问题
              </button>
            )}

            {isLoading && (
              <button
                onClick={onStopGeneration}
                className="h-[38px] px-4 bg-white dark:bg-slate-800 rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.08)] border border-gray-100 dark:border-slate-700 flex items-center gap-2 text-return text-gray-return dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors active:scale-95"
              >
                <Square size={18} className="text-red-500 fill-red-500" />
                停止生成
              </button>
            )}

            {showScrollButton && (
              <button
                onClick={() => onScrollToBottom?.()}
                className="h-[38px] px-4 bg-white dark:bg-slate-800 rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.08)] border border-gray-100 dark:border-slate-700 flex items-center gap-2 text-return text-gray-return hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors active:scale-95"
              >

                <HiChevronDoubleDown size={18} className="text-primary" />回到最新消息
              </button>
            )}
          </div>
        </div>

        {/* File Cards Container */}
        {selectedFiles.length > 0 && (
          <div className="w-full pointer-events-auto animate-fade-in pb-2">
            <div className="flex overflow-x-auto gap-3 px-1 no-scrollbar">
              {selectedFiles.map(file => (
                <div key={file.id} className="relative flex-shrink-0 w-[220px] bg-white dark:bg-slate-900 rounded-xl p-3 shadow-lg border border-gray-100 dark:border-slate-800 flex items-start gap-3 group">
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-50 dark:bg-slate-800 flex items-center justify-center">
                    {file.type === 'image' && file.preview && !file.preview.startsWith('data') ? (
                      <img src={file.preview} alt="preview" className="w-full h-full object-cover rounded-lg" />
                    ) : getFileIcon(file.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-medium text-gray-800 dark:text-gray-200 truncate">{file.name}</p>
                    <p className="text-[12px] text-gray-400 mt-0.5">{file.size}</p>
                  </div>
                  <button
                    onClick={() => removeFile(file.id)}
                    className="absolute top-1 right-1 p-1 text-gray-400 hover:text-red-500 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main Input Container */}
        <div className={`
          bg-BGWHITE-0 dark:bg-slate-900 rounded-lg shadow-sm border transition-all duration-300 flex items-center gap-1.5
          ${isSearchEnabled ? 'border-blue-300 dark:border-blue-800 ring-2 ring-blue-100 dark:ring-blue-900/30' : 'border-gray-200 dark:border-slate-800'}
        `}
          style={{ minHeight: '58px' }}
        >

          {/* Left Actions */}
          <div className="flex items-center gap-0.5 pl-2 h-[58px]">
            {/* Hidden Inputs */}
            <input type="file" ref={imageInputRef} onChange={(e) => handleFileSelect(e, true)} className="hidden" accept="image/*" />
            <input type="file" ref={docInputRef} onChange={(e) => handleFileSelect(e, false)} className="hidden" multiple />
            <input type="file" ref={cameraInputRef} onChange={(e) => handleFileSelect(e, true)} className="hidden" accept="image/*" capture="environment" />

            {mode === 'chat' && (
              <>
                <button
                  onClick={() => onModeChange?.('research')}
                  className={`p-2.5 rounded-full transition-all duration-300 flex-shrink-0 active:scale-95 text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800`}
                  title="Switch to Deep Research"
                >
                  <Globe size={20} />
                </button>

                {/* Model Selector */}
                <div className="relative" ref={modelSelectorRef}>
                  <button
                    onClick={() => setShowModelSelector(!showModelSelector)}
                    className={`p-2.5 rounded-full transition-all duration-300 flex-shrink-0 active:scale-95 ${showModelSelector ? 'text-primary bg-blue-50 dark:bg-blue-900/20' : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'}`}
                    title="Select Model"
                  >
                    <Brain size={20} />
                  </button>

                  {/* Model Popup Menu */}
                  {showModelSelector && (
                    <div className="absolute bottom-full left-0 mb-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-100 dark:border-slate-700 py-1 z-30 overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-64 overflow-y-auto custom-scrollbar">
                      <div className="px-3 py-2 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider sticky top-0 bg-white dark:bg-slate-800 z-10">
                        选择模型
                      </div>
                      {SUPPORTED_MODELS.map(model => (
                        <button
                          key={model}
                          onClick={() => {
                            setSelectedModel(model);
                            setShowModelSelector(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors
                                 ${selectedModel === model ? 'text-primary font-medium bg-blue-50/50 dark:bg-blue-900/10' : 'text-gray-700 dark:text-gray-200'}
                              `}
                        >
                          <span className="truncate">{model}</span>
                          {selectedModel === model && <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0 ml-2" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className={`p-2.5 rounded-full transition-all duration-300 flex-shrink-0 active:scale-95 ${isMenuOpen ? 'rotate-45 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300' : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'}`}
                  title="More Actions"
                >
                  <Plus size={20} />
                </button>
              </>
            )}

            {mode === 'research' && (
              <div className="flex items-center gap-0.5" ref={configRef}>
                <button
                  onClick={() => onModeChange?.('chat')}
                  className={`p-2.5 rounded-full transition-all duration-300 flex-shrink-0 active:scale-95 text-primary bg-blue-50 dark:bg-blue-900/20`}
                  title="Deep Research Mode Active"
                >
                  <Globe size={20} />
                </button>

                <button
                  onClick={() => setShowConfig(!showConfig)}
                  className={`p-2.5 rounded-full transition-all duration-300 flex-shrink-0 active:scale-95 ${showConfig ? 'text-primary bg-blue-50 dark:bg-blue-900/20' : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'}`}
                  title="Configuration"
                >
                  <Settings size={20} />
                </button>
              </div>
            )}
          </div>

          {/* Text Input */}
          <div className="flex-1 min-w-0 py-[17px]">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onClick={() => setIsMenuOpen(false)}
              onCompositionStart={() => isComposing.current = true}
              onCompositionEnd={() => isComposing.current = false}
              placeholder={mode === 'research' ? "Enter Research Goal..." : (isSearchEnabled ? "Search..." : "Message...")}
              className="w-full bg-transparent border-none focus:ring-0 outline-none text-gray-input text-input dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 resize-none overflow-y-auto p-0 leading-[24px]"
              style={{ maxHeight: '96px' }}
              rows={1}
            />
          </div>

          {/* Right Actions */}
          <div className="flex items-center pr-1 h-[50px]">
            <button
              onClick={handleSend}
              disabled={isLoading || (!input.trim() && selectedFiles.length === 0)}
              className={`p-2.5 rounded-full transition-all duration-300 active:scale-95 ${isLoading || (!input.trim() && selectedFiles.length === 0)
                ? 'bg-gray-200 dark:bg-slate-700 text-gray-400 cursor-not-allowed'
                : 'bg-primary text-white hover:bg-primary/80 shadow-md'
                }`}
            >
              {/* <SendHorizontal size={20} /> */}
              发送
            </button>
          </div>
        </div>

        {/* AI Disclaimer */}
        {/* <div className="text-center">
          <span className="text-[10px] text-gray-400 dark:text-gray-500">内容由AI生成，请仔细甄别</span>
        </div> */}

        {/* Action Menu Panel */}
        <div className={`w-full bg-BGWHITE-0 dark:bg-slate-950 backdrop-blur-md bg-white/50 overflow-hidden transition-all duration-300 ease-in-out ${isMenuOpen ? 'h-[148px] opacity-100 border-t border-gray-100 dark:border-slate-800' : 'h-0 opacity-0 border-none'}`}>
          <div className="grid grid-cols-4 gap-4 px-4 pt-4 pb-5">
            <button className="flex flex-col items-center group active:scale-95 transition-transform" onClick={handleCameraClick}>
              <div className="w-16 h-16 bg-BGGRAY-1 dark:bg-slate-800 rounded-[20px] flex items-center justify-center shadow-sm group-hover:bg-[#EAEAEA] transition-colors">
                <Camera size={32} className="text-gray-333 dark:text-gray-200" />
              </div>
              <span className="mt-2 text-[17px] text-gray-333 dark:text-gray-300 font-normal leading-5 whitespace-nowrap">拍摄</span>
            </button>

            <button className="flex flex-col items-center group active:scale-95 transition-transform" onClick={handleAlbumClick}>
              <div className="w-16 h-16 bg-BGGRAY-1 dark:bg-slate-800 rounded-[20px] flex items-center justify-center shadow-sm group-hover:bg-[#EAEAEA] transition-colors">
                <LucideImage size={32} className="text-gray-333 dark:text-gray-200" />
              </div>
              <span className="mt-2 text-[17px] text-gray-333 dark:text-gray-300 font-normal leading-5 whitespace-nowrap">相册</span>
            </button>

            <button className="flex flex-col items-center group active:scale-95 transition-transform" onClick={() => docInputRef.current?.click()}>
              <div className="w-16 h-16 bg-BGGRAY-1 dark:bg-slate-800 rounded-[20px] flex items-center justify-center shadow-sm group-hover:bg-[#EAEAEA] transition-colors">
                <Folder size={32} className="text-gray-333 dark:text-gray-200" />
              </div>
              <span className="mt-2 text-[17px] text-gray-333 dark:text-gray-300 font-normal leading-5 whitespace-nowrap">文件</span>
            </button>

            <button className="flex flex-col items-center group active:scale-95 transition-transform" onClick={handleVoiceClick}>
              <div className="w-16 h-16 bg-BGGRAY-1 dark:bg-slate-800 rounded-[20px] flex items-center justify-center shadow-sm group-hover:bg-[#EAEAEA] transition-colors">
                <Mic size={32} className="text-gray-333 dark:text-gray-200" />
              </div>
              <span className="mt-2 text-[17px] text-gray-333 dark:text-gray-300 font-normal leading-5 whitespace-nowrap">语音输入</span>
            </button>
          </div>
        </div>
      </div>

      {/* Permission Dialog */}
      <PermissionDialog
        isOpen={permissionDialog.isOpen}
        onClose={() => setPermissionDialog({ isOpen: false, type: null })}
        permissionType={permissionDialog.type || 'camera'}
      />

      {/* Config Modal */}
      <ConfigModal
        isOpen={showConfig}
        onClose={() => setShowConfig(false)}
        initialConfig={researchConfig}
        onSave={(newConfig) => setResearchConfig(newConfig)}
      />
    </div >
  );
};