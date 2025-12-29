import React from 'react';
import { X, AlertCircle } from 'lucide-react';

interface PermissionDialogProps {
    isOpen: boolean;
    onClose: () => void;
    permissionType: 'camera' | 'album' | 'microphone';
}

export const PermissionDialog: React.FC<PermissionDialogProps> = ({ isOpen, onClose, permissionType }) => {
    if (!isOpen) return null;

    const permissionNames = {
        camera: '相机',
        album: '相册',
        microphone: '麦克风'
    };

    const permissionName = permissionNames[permissionType];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Dialog */}
            <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-scale-in">
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                >
                    <X size={20} />
                </button>

                {/* Icon */}
                <div className="flex justify-center mb-4">
                    <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center">
                        <AlertCircle size={32} className="text-orange-500" />
                    </div>
                </div>

                {/* Title */}
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 text-center mb-2">
                    需要{permissionName}权限
                </h3>

                {/* Description */}
                <p className="text-sm text-gray-600 dark:text-gray-400 text-center mb-6 leading-relaxed">
                    请在系统设置中允许"聚智快览"访问您的{permissionName}，以便使用此功能。
                </p>

                {/* Steps */}
                <div className="bg-gray-50 dark:bg-slate-800 rounded-xl p-4 mb-6">
                    <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">设置步骤：</p>
                    <ol className="text-xs text-gray-600 dark:text-gray-400 space-y-1 list-decimal list-inside">
                        <li>打开手机"设置"</li>
                        <li>找到"聚智快览"应用</li>
                        <li>点击"权限管理"</li>
                        <li>开启"{permissionName}"权限</li>
                    </ol>
                </div>

                {/* Action Button */}
                <button
                    onClick={onClose}
                    className="w-full py-3 bg-[#4A90E5] hover:bg-[#3A7BC8] text-white font-medium rounded-xl transition-colors active:scale-95"
                >
                    我知道了
                </button>
            </div>
        </div>
    );
};
