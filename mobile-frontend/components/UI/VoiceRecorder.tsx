import React, { useState, useEffect } from 'react';
import { Mic, X, Send } from 'lucide-react';
import { voiceRecordingService } from '../../services/voiceRecordingService';

interface VoiceRecorderProps {
    isOpen: boolean;
    onClose: () => void;
    onSend: (audioBlob: Blob) => void;
    maxDuration?: number; // in seconds, default 60
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
    isOpen,
    onClose,
    onSend,
    maxDuration = 60
}) => {
    const [isRecording, setIsRecording] = useState(false);
    const [duration, setDuration] = useState(0);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let interval: NodeJS.Timeout;

        if (isRecording) {
            interval = setInterval(() => {
                setDuration(prev => {
                    if (prev >= maxDuration) {
                        // Auto stop when max duration reached
                        return prev;
                    }
                    return prev + 1;
                });
            }, 1000);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [isRecording, maxDuration]);

    useEffect(() => {
        if (duration >= maxDuration && isRecording) {
            handleStopRecording();
        }
    }, [duration, maxDuration, isRecording]);

    const handleStartRecording = async () => {
        try {
            setError(null);
            setAudioBlob(null); // Clear previous recording
            setDuration(0); // Reset duration
            await voiceRecordingService.startRecording({
                maxDuration,
                onDataAvailable: (blob) => {
                    setAudioBlob(blob);
                    setIsRecording(false);
                },
                onError: (err) => {
                    setError(err.message);
                    setIsRecording(false);
                }
            });
            setIsRecording(true);
        } catch (err) {
            setError('无法启动录音，请检查麦克风权限');
            console.error('[VoiceRecorder] Failed to start recording:', err);
        }
    };

    const handleStopRecording = () => {
        voiceRecordingService.stopRecording();
        setIsRecording(false);
    };

    const handleSend = () => {
        if (audioBlob) {
            onSend(audioBlob);
            handleClose();
        }
    };

    const handleClose = () => {
        setIsRecording(false);
        setDuration(0);
        setAudioBlob(null);
        onClose();
    };

    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-end justify-center animate-fade-in">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={handleClose}
            />

            {/* Recorder Panel */}
            <div className="relative bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl w-full max-w-3xl p-6 pb-8 animate-slide-up safe-area-bottom">
                {/* Close Button */}
                <button
                    onClick={handleClose}
                    className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                >
                    <X size={20} />
                </button>

                {/* Title */}
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6">
                    语音输入
                </h3>

                {/* Recording Status */}
                <div className="flex flex-col items-center mb-8">
                    {/* Animated Mic Icon */}
                    <div className={`relative mb-4 ${isRecording ? 'animate-pulse' : ''}`}>
                        <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-colors ${isRecording
                            ? 'bg-red-500 shadow-lg shadow-red-500/50'
                            : 'bg-[#4A90E5] shadow-lg shadow-blue-500/50'
                            }`}>
                            <Mic size={32} className="text-white" />
                        </div>

                        {/* Recording Indicator */}
                        {isRecording && (
                            <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 rounded-full animate-ping" />
                        )}
                    </div>

                    {/* Duration */}
                    <div className="text-3xl font-mono font-semibold text-gray-900 dark:text-gray-100 mb-2">
                        {formatTime(duration)}
                    </div>

                    {/* Status Text */}
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {isRecording ? '正在录音...' : audioBlob ? '录音完成' : '点击开始录音'}
                    </p>

                    {/* Progress Bar */}
                    <div className="w-full max-w-xs h-1 bg-gray-200 dark:bg-slate-700 rounded-full mt-4 overflow-hidden">
                        <div
                            className="h-full bg-[#4A90E5] transition-all duration-300"
                            style={{ width: `${(duration / maxDuration) * 100}%` }}
                        />
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                    {!isRecording && !audioBlob && (
                        <button
                            onClick={handleStartRecording}
                            className="flex-1 py-3 bg-[#4A90E5] hover:bg-[#3A7BC8] text-white font-medium rounded-xl transition-colors active:scale-95 flex items-center justify-center gap-2"
                        >
                            <Mic size={20} />
                            开始录音
                        </button>
                    )}

                    {isRecording && (
                        <button
                            onClick={handleStopRecording}
                            className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-xl transition-colors active:scale-95"
                        >
                            停止录音
                        </button>
                    )}

                    {audioBlob && (
                        <>
                            <button
                                onClick={() => {
                                    setAudioBlob(null);
                                    setDuration(0);
                                }}
                                className="flex-1 py-3 bg-gray-200 dark:bg-slate-700 hover:bg-gray-300 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 font-medium rounded-xl transition-colors active:scale-95"
                            >
                                重新录制
                            </button>
                            <button
                                onClick={handleSend}
                                className="flex-1 py-3 bg-[#4A90E5] hover:bg-[#3A7BC8] text-white font-medium rounded-xl transition-colors active:scale-95 flex items-center justify-center gap-2"
                            >
                                <Send size={20} />
                                发送
                            </button>
                        </>
                    )}
                </div>

                {/* Hint */}
                <p className="text-xs text-gray-400 dark:text-gray-500 text-center mt-4">
                    最长录音时间 {maxDuration} 秒
                </p>
            </div>
        </div>
    );
};
