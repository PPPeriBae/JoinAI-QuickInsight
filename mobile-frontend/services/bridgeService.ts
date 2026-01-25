
interface BridgeHandler {
    (data: any, responseCallback?: (responseData: any) => void): void;
}

class BridgeService {
    private isAndroid = /Android/i.test(navigator.userAgent);
    private isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);

    constructor() {
        this.init();
    }

    private init() {
        // Setup for Android/iOS specific initialization if needed
        // Common WebViewJavascriptBridge setup for iOS
        if (this.isIOS) {
            this.setupWebViewJavascriptBridge((bridge: any) => {
                try {
                    bridge.init((message: any, responseCallback: any) => {
                        console.log('JSBridge init message:', message);
                        if (responseCallback) {
                            responseCallback({ 'JS Responds': 'Init Success' });
                        }
                    });
                } catch (e) {
                    // might be already initialized
                }
            });
        }
    }

    // IOS WebViewJavascriptBridge boilerplate
    private setupWebViewJavascriptBridge(callback: (bridge: any) => void) {
        if ((window as any).WebViewJavascriptBridge) {
            return callback((window as any).WebViewJavascriptBridge);
        }
        if ((window as any).WVJBCallbacks) {
            return (window as any).WVJBCallbacks.push(callback);
        }
        (window as any).WVJBCallbacks = [callback];
        const WVJBIframe = document.createElement('iframe');
        WVJBIframe.style.display = 'none';
        WVJBIframe.src = 'https://__bridge_loaded__';
        document.documentElement.appendChild(WVJBIframe);
        setTimeout(() => {
            document.documentElement.removeChild(WVJBIframe);
        }, 0);
    }

    /**
     * Call a native handler
     * @param handlerName The name of the method registered in native code
     * @param data Data to send to native
     */
    callHandler<T = any>(handlerName: string, data?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            // console.log(`[Bridge] Calling ${handlerName}`, data);

            // iOS Strategy
            if (this.isIOS) {
                this.setupWebViewJavascriptBridge((bridge) => {
                    bridge.callHandler(handlerName, data, (response: any) => {
                        resolve(response);
                    });
                });
                return;
            }

            // Android Strategy (Assuming WebViewJavascriptBridge or injected object)
            if (this.isAndroid) {
                if ((window as any).WebViewJavascriptBridge) {
                    (window as any).WebViewJavascriptBridge.callHandler(handlerName, data, (response: any) => {
                        resolve(response);
                    });
                } else if ((window as any).AndroidBridge && typeof (window as any).AndroidBridge[handlerName] === 'function') {
                    // Direct injection fallback
                    try {
                        // Some Android bridges expect stringified JSON
                        const result = (window as any).AndroidBridge[handlerName](typeof data === 'object' ? JSON.stringify(data) : data);
                        resolve(result);
                    } catch (e) {
                        reject(e);
                    }
                } else {
                    // Attempt prompt based bridge or other schemes if needed
                    console.warn('[Bridge] Android bridge not found');
                    resolve(null as any);
                }
                return;
            }

            // Web/Dev Fallback
            console.log(`[Bridge-Mock] ${handlerName} called with:`, data);
            resolve(null as any);
        });
    }

    /**
     * Register a handler for native to call
     * @param handlerName Name of the handler
     * @param handler Function to execute
     */
    registerHandler(handlerName: string, handler: BridgeHandler) {
        if (this.isIOS) {
            this.setupWebViewJavascriptBridge((bridge) => {
                bridge.registerHandler(handlerName, handler);
            });
        } else if (this.isAndroid) {
            if ((window as any).WebViewJavascriptBridge) {
                (window as any).WebViewJavascriptBridge.registerHandler(handlerName, handler);
            } else {
                // Expose directly to window for simple injection
                (window as any)[handlerName] = (data: any) => {
                    let parsed = data;
                    try { parsed = typeof data === 'string' ? JSON.parse(data) : data; } catch (e) { }
                    handler(parsed);
                };
            }
        } else {
            (window as any)[handlerName] = handler;
        }
    }
    /**
     * Check if running in MOA Bridge environment
     */
    private isBridgeEnvironment(): boolean {
        const hasMoa = typeof (window as any).moaBridge !== 'undefined';
        const hasVersionMethod = hasMoa && typeof (window as any).moaBridge.getVersionByUA === 'function';

        // console.log(`[BridgeCheck] moaBridge exists: ${hasMoa}, has version method: ${hasVersionMethod}`);

        return hasMoa && hasVersionMethod;
    }

    /**
     * Check if native bridge (JsBridge/WebViewJavascriptBridge) exists
     * Required for advanced features like speech recognition
     */
    private hasNativeBridge(): boolean {
        const hasJsBridge = typeof (window as any).JsBridge !== 'undefined';
        const hasWVJBridge = typeof (window as any).WebViewJavascriptBridge !== 'undefined';
        const hasAndroidBridge = typeof (window as any).AndroidBridge !== 'undefined';

        return hasJsBridge || hasWVJBridge || hasAndroidBridge;
    }

    /**
     * Check if MOA Bridge version meets minimum requirement
     * @param major Minimum major version
     * @param minor Minimum minor version
     * @param patch Minimum patch version
     */
    private checkBridgeVersion(major: number, minor: number, patch: number): boolean {
        if (!this.isBridgeEnvironment()) {
            return false;
        }

        try {
            const version = (window as any).moaBridge.getVersionByUA();
            if (!version) {
                console.warn('[Bridge] Version not returned');
                return false;
            }

            const versionList = version.split('.').map((item: string) => parseInt(item));
            if (versionList.length !== 3) {
                console.warn('[Bridge] Invalid version format:', version);
                return false;
            }

            // Version comparison logic
            if (versionList[0] > major) return true;
            if (versionList[0] === major && versionList[1] > minor) return true;
            if (versionList[0] === major && versionList[1] === minor && versionList[2] >= patch) return true;

            console.warn(`[Bridge] Version too low: ${version}. Required: ${major}.${minor}.${patch}+`);
            return false;
        } catch (e) {
            console.error('[Bridge] Failed to check version:', e);
            return false;
        }
    }

    /**
     * Determine if we should mock bridge functionality (for development)
     */
    private shouldMock(): boolean {
        // In development environment, mock bridge functionality
        // In production, return false if bridge is not available
        const isDev = process.env.NODE_ENV === 'development' ||
                      typeof process === 'undefined' ||
                      !process.env.NODE_ENV;
        return isDev && !this.isBridgeEnvironment();
    }

    /**
     * Check Album Permission using moaBridge
     * Requires MOA Bridge version >= 3.2.20
     */
    checkAlbumPermission(): Promise<boolean> {
        return new Promise((resolve) => {
            if (!this.isBridgeEnvironment()) {
                const mockValue = this.shouldMock();
                console.log(`[Bridge] Native bridge not found, mocking Album permission: ${mockValue}`);
                resolve(mockValue);
                return;
            }

            // Check version requirement (3.2.20+)
            if (!this.checkBridgeVersion(3, 2, 20)) {
                console.warn('[Bridge] Album permission check requires version 3.2.20+');
                resolve(false);
                return;
            }

            const callbackName = `onGotAlbumAuthority_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
            (window as any)[callbackName] = (state: any) => {
                console.log('[Bridge] getAlbumAuthorityState callback:', state);
                const isGranted = String(state) === 'true' || state === true;
                resolve(isGranted);
                // Cleanup
                delete (window as any)[callbackName];
            };

            try {
                (window as any).moaBridge.getAlbumAuthorityState({
                    callback: callbackName
                });
            } catch (e) {
                console.error('[Bridge] Failed to call getAlbumAuthorityState', e);
                resolve(false);
            }
        });
    }

    /**
     * Check Camera Permission using moaBridge
     * Requires MOA Bridge version >= 3.2.20
     */
    checkCameraPermission(): Promise<boolean> {
        return new Promise((resolve) => {
            if (!this.isBridgeEnvironment()) {
                const mockValue = this.shouldMock();
                console.log(`[Bridge] Native bridge not found, mocking Camera permission: ${mockValue}`);
                resolve(mockValue);
                return;
            }

            // Check version requirement (3.2.20+)
            if (!this.checkBridgeVersion(3, 2, 20)) {
                console.warn('[Bridge] Camera permission check requires version 3.2.20+');
                resolve(false);
                return;
            }

            const callbackName = `onGotCameraAuthority_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
            (window as any)[callbackName] = (state: any) => {
                console.log('[Bridge] getCameraAuthorityState callback:', state);
                const isGranted = String(state) === 'true' || state === true;
                resolve(isGranted);
                delete (window as any)[callbackName];
            };

            try {
                (window as any).moaBridge.getCameraAuthorityState({
                    callback: callbackName
                });
            } catch (e) {
                console.error('[Bridge] Failed to call getCameraAuthorityState', e);
                resolve(false);
            }
        });
    }

    /**
     * Check Microphone Permission using moaBridge
     * Requires MOA Bridge version >= 3.2.20 (iOS only in early versions)
     */
    checkMicrophonePermission(): Promise<boolean> {
        return new Promise((resolve) => {
            if (!this.isBridgeEnvironment()) {
                const mockValue = this.shouldMock();
                console.log(`[Bridge] Native bridge not found, mocking Microphone permission: ${mockValue}`);
                resolve(mockValue);
                return;
            }

            // Check version requirement (3.2.20+)
            if (!this.checkBridgeVersion(3, 2, 20)) {
                console.warn('[Bridge] Microphone permission check requires version 3.2.20+');
                resolve(false);
                return;
            }

            try {
                // Direct callback (as per documentation method 2)
                (window as any).moaBridge.getAudioAuthorizeState((state: any) => {
                    console.log('[Bridge] getAudioAuthorizeState callback:', state);
                    const isGranted = String(state) === 'true' || state === true;
                    resolve(isGranted);
                });
            } catch (e) {
                console.error('[Bridge] Failed to call getAudioAuthorizeState', e);
                resolve(false);
            }
        });
    }

    /**
     * File Preview
     */
    previewFile(url: string, fileName: string, cookie?: string) {
        if (!this.isBridgeEnvironment()) {
            console.log('[Bridge] Preview File Mock:', url, fileName);
            window.open(url, '_blank');
            return;
        }
        try {
            (window as any).moaBridge.preview({
                url,
                fileName,
                cookie
            });
        } catch (e) {
            console.error('[Bridge] Failed to preview file', e);
        }
    }

    /**
     * File Download
     */
    downloadFile(options: { fileName: string, url?: string, base64?: string, cookie?: string, uid?: string }) {
        if (!this.isBridgeEnvironment()) {
            console.log('[Bridge] Download File Mock:', options);
            return;
        }
        try {
            (window as any).moaBridge.download({
                ...options,
                enableUploadToKnowledgeBase: false
            });
        } catch (e) {
            console.error('[Bridge] Failed to download file', e);
        }
    }

    /**
     * File Selector
     */
    selectFile(): Promise<any> {
        return new Promise((resolve, reject) => {
            if (!this.isBridgeEnvironment()) {
                console.log('[Bridge] File Selector Mock');
                // Mock return ? or reject?
                reject('Bridge not available');
                return;
            }
            try {
                (window as any).moaBridge.fileSelector((data: any) => {
                    console.log('[Bridge] fileSelector result:', data);
                    resolve(data);
                });
            } catch (e) {
                console.error('[Bridge] Failed to call fileSelector', e);
                reject(e);
            }
        });
    }

    /**
     * Initialize Speech Recognition Floating Window
     * Requires MOA Bridge version >= 3.2.86 and native bridge (JsBridge)
     * @param callback Callback function to receive speech recognition results
     */
    initSpeechFloating(callback: (data: {
        operationType: string; // 0=取消 1=时间太短 2=成功
        voiceMessage?: {
            messageType: string; // 0=文字 1=音频
            messageText: string;
            messageVoiceFilePath: string;
        }
    }) => void): void {
        if (!this.isBridgeEnvironment()) {
            console.warn('[Bridge] MOA bridge not found, cannot init speech floating');
            return;
        }

        // Check version requirement (3.2.86+)
        if (!this.checkBridgeVersion(3, 2, 86)) {
            console.warn('[Bridge] Speech recognition requires version 3.2.86+');
            return;
        }

        // Check native bridge requirement
        if (!this.hasNativeBridge()) {
            console.warn('[Bridge] Native bridge (JsBridge/WebViewJavascriptBridge) not found. Speech recognition only works in MOA App, not in desktop browsers.');
            return;
        }

        try {
            (window as any).moaBridge.initSpeechFloating({
                floatingType: "1",
                callback: (data: any) => {
                    console.log('[Bridge] Speech recognition result:', data);
                    callback(data);
                }
            });
            console.log('[Bridge] Speech floating initialized');
        } catch (e) {
            console.error('[Bridge] Failed to init speech floating:', e);
        }
    }

    /**
     * Show Speech Recognition Floating Window
     * Requires MOA Bridge version >= 3.2.86 and native bridge
     */
    showSpeechFloatWithAnimation(): void {
        if (!this.isBridgeEnvironment()) {
            console.warn('[Bridge] MOA bridge not found, cannot show speech floating');
            return;
        }

        // Check version requirement (3.2.86+)
        if (!this.checkBridgeVersion(3, 2, 86)) {
            console.warn('[Bridge] Speech floating display requires version 3.2.86+');
            return;
        }

        // Check native bridge requirement
        if (!this.hasNativeBridge()) {
            console.warn('[Bridge] Native bridge not found. This feature only works in MOA App.');
            return;
        }

        try {
            (window as any).moaBridge.showSpeechFloatWithAnimation();
            console.log('[Bridge] Speech floating shown');
        } catch (e) {
            console.error('[Bridge] Failed to show speech floating:', e);
        }
    }

    /**
     * Hide Speech Recognition Floating Window
     * Requires MOA Bridge version >= 3.2.86 and native bridge
     */
    hideSpeechFloatWithAnimation(): void {
        if (!this.isBridgeEnvironment()) {
            console.warn('[Bridge] MOA bridge not found, cannot hide speech floating');
            return;
        }

        // Check version requirement (3.2.86+)
        if (!this.checkBridgeVersion(3, 2, 86)) {
            console.warn('[Bridge] Speech floating hide requires version 3.2.86+');
            return;
        }

        // Check native bridge requirement
        if (!this.hasNativeBridge()) {
            console.warn('[Bridge] Native bridge not found. This feature only works in MOA App.');
            return;
        }

        try {
            (window as any).moaBridge.hideSpeechFloatWithAnimation();
            console.log('[Bridge] Speech floating hidden');
        } catch (e) {
            console.error('[Bridge] Failed to hide speech floating:', e);
        }
    }

    /**
     * Dismiss Speech Recognition Floating Window
     * Requires MOA Bridge version >= 3.2.86 and native bridge
     */
    dismissSpeechFloating(): void {
        if (!this.isBridgeEnvironment()) {
            console.warn('[Bridge] MOA bridge not found, cannot dismiss speech floating');
            return;
        }

        // Check version requirement (3.2.86+)
        if (!this.checkBridgeVersion(3, 2, 86)) {
            console.warn('[Bridge] Speech floating dismiss requires version 3.2.86+');
            return;
        }

        // Check native bridge requirement
        if (!this.hasNativeBridge()) {
            console.warn('[Bridge] Native bridge not found. This feature only works in MOA App.');
            return;
        }

        try {
            (window as any).moaBridge.dismissSpeechFloating();
            console.log('[Bridge] Speech floating dismissed');
        } catch (e) {
            console.error('[Bridge] Failed to dismiss speech floating:', e);
        }
    }
}

export const bridgeService = new BridgeService();

// Expose to window for debugging (development only)
if (typeof window !== 'undefined') {
    (window as any).bridgeService = bridgeService;
}
