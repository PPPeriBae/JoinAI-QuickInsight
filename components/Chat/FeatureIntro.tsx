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
                        我是聚智快览智能体，帮您通过对话方式快速获取、整合与呈现多源信息，提升您的决策效率与办公质量。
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
        </div>
    );
};
