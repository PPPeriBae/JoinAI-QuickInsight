/**
 * MOA Bridge Service
 * Wraps the global moaBridge functionality and version checking.
 */

// Declare the global moaBridge object
declare global {
    interface Window {
        moaBridge?: {
            getVersionByUA: () => string;
            preview: (config: { url: string; fileName: string; cookie?: string }) => void;
            [key: string]: any;
        };
    }
}

// Ensure moaBridge is recognized if accessed directly
declare const moaBridge: {
    getVersionByUA: () => string;
    preview: (config: { url: string; fileName: string; cookie?: string }) => void;
    [key: string]: any;
} | undefined;

export const checkMoaBridgeVersion = (): boolean => {
    const major = 3;
    const minor = 2;
    const patch = 20;

    // Check if moaBridge exists
    if (typeof moaBridge === 'undefined' && typeof window.moaBridge === 'undefined') {
        // console.warn('MOA Bridge not found. Not in MOA environment?'); // Suppress noise in dev
        return false;
    }

    const bridge = typeof moaBridge !== 'undefined' ? moaBridge : window.moaBridge;

    if (!bridge || !bridge.getVersionByUA) {
        // console.warn('MOA Bridge found but getVersionByUA missing.');
        return false;
    }

    const version = bridge.getVersionByUA();
    if (!version) {
        // console.warn('MOA Bridge version not returned.');
        return false;
    }

    const versionList = version.split('.').map((item: string) => parseInt(item));
    if (versionList.length !== 3) {
        console.warn('Invalid MOA Bridge version format:', version);
        return false;
    }

    // Version check logic from manual
    if (versionList[0] > major) return true;
    if (versionList[0] === major && versionList[1] > minor) return true;
    if (versionList[0] === major && versionList[1] === minor && versionList[2] >= patch) return true;

    console.warn(`MOA Bridge version too low: ${version}. Required: ${major}.${minor}.${patch}+`);
    return false;
};

export const initMoaBridge = () => {
    if (checkMoaBridgeVersion()) {
        console.log('MOA Bridge initialized successfully.');
        // Initialize other moa capabilities here if needed
        return true;
    }
    return false;
};

/**
 * Preview a file using the MOA Bridge capability.
 * @param url The download URL of the file.
 * @param fileName (Optional) The name of the file to display.
 * @param cookie (Optional) Authentication cookie if required.
 */
export const previewFile = (url: string, fileName?: string, cookie?: string) => {
    // If check passes, try to use bridge
    if (checkMoaBridgeVersion()) {
        try {
            const bridge = typeof moaBridge !== 'undefined' ? moaBridge : window.moaBridge;
            if (bridge && bridge.preview) {
                bridge.preview({
                    url: url,
                    fileName: fileName || '文件预览',
                    cookie: cookie // Optional, bridge might handle it or use doc cookie
                });
                console.log('Called moaBridge.preview', { url, fileName });
                return;
            }
        } catch (error) {
            console.error('Error invoking moaBridge.preview:', error);
        }
    }

    // Fallback behavior if bridge unavailable or fails
    console.warn('MOA Bridge preview not available. Returning control or fallback.');
    // Decide whether to fallback to window.open or do nothing.
    // For "preview", window.open is a reasonable fallback for standard files.
    // Decide whether to fallback to window.open or do nothing.
    // For "preview", window.open is a reasonable fallback for standard files.
    window.open(url, '_blank');
};

/**
 * Start the full native voice input flow:
 * Check Permission -> Show Float -> Init & Listen
 * @param onResult Callback for text result
 * @param onCancel Callback for cancellation
 * @param onError Callback for errors
 */
import { bridgeService } from './bridgeService';

export const startVoiceInput = async (
    onResult: (text: string) => void,
    onCancel?: () => void,
    onError?: (error: any) => void
) => {
    // Check if Bridge is available first
    if (!checkMoaBridgeVersion()) {
        const error = new Error("MOA Bridge environment not detected");
        if (onError) onError(error);
        return;
    }

    // 1. Check Permission
    try {
        const hasPermission = await bridgeService.checkMicrophonePermission();
        if (!hasPermission) {
            if (onError) onError(new Error("Microphone permission denied"));
            return;
        }

        // 2. Show Floating Window
        bridgeService.showSpeechFloatWithAnimation();

        // 3. Init Recognition
        bridgeService.initSpeechFloating((data) => {
            // operationType: 0=cancel, 1=too short, 2=success
            if (data.operationType === "2") {
                if (data.voiceMessage) {
                    // Even if type is '1' (audio), try to use the messageText if available
                    if (data.voiceMessage.messageText) {
                        onResult(data.voiceMessage.messageText);
                    } else {
                        console.warn("Voice message received but no text content found.", data);
                    }
                }
            } else if (data.operationType === "0") {
                if (onCancel) onCancel();
                // Usually implies hiding the float, but let's be safe
                bridgeService.hideSpeechFloatWithAnimation();
            } else if (data.operationType === "1") {
                console.log("Voice input too short");
            }
        });
    } catch (e) {
        console.error("Failed to start voice input:", e);
        if (onError) onError(e);
    }
};
