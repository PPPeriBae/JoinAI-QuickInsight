import React, { useState } from 'react';
import { Mail, ChevronUp, X } from '../UI/Icons';
import logo from '/logo.png';

interface FeatureIntroProps {
    onClose: () => void;
}

export const FeatureIntro: React.FC<FeatureIntroProps> = ({ onClose }) => {
    const [isExpanded, setIsExpanded] = useState(true);

    if (!isExpanded) return null; // Or show a collapsed state? User said "can be closed".

    return (
        <div
            className="relative w-full p-4 pb-2"
        >
            <div className="flex gap-3">
                <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white shadow-sm mt-1">
                    <img src={logo} alt="Logo" className="w-6 h-6 object-contain" />
                </div>
                <div className="flex-1">
                    <p className="text-sm text-gray-700 leading-relaxed font-medium">
                        嗨～欢迎来到「聚智快览」！ ✨我是你的智能小助手，能用两种超棒的模式帮你搞定知识：<br />
                        🚀 快速生成：一键get核心要点，高效省时！<br />
                        🔍 深度分析：生成完整图文报告，清晰透彻！<br />
                        快告诉我你想了解什么吧，我这就去联网搜索，为你整理一份好看又好懂的答案！
                    </p>
                </div>
                <button
                    onClick={() => {
                        setIsExpanded(false);
                        onClose();
                    }}
                    className="flex-shrink-0 text-gray-400 hover:text-gray-600 self-start"
                >
                    <ChevronUp size={20} />
                </button>
            </div>
        </div >
    );
};
