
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
    private isBridgeEnvironment(): boolean {
        // Log environment for debugging
        const hasMoa = typeof (window as any).moaBridge !== 'undefined';
        const hasJsBridge = typeof (window as any).JsBridge !== 'undefined';
        const hasWVJBridge = typeof (window as any).WebViewJavascriptBridge !== 'undefined';
        const hasAndroidBridge = typeof (window as any).AndroidBridge !== 'undefined';

        // console.log(`[BridgeCheck] moa:${hasMoa}, JsBridge:${hasJsBridge}, WVJB:${hasWVJBridge}, AndroidBridge:${hasAndroidBridge}`);

        // moaBridge relies on the underlying native bridge. 
        // We consider it a valid bridge environment if moaBridge exists AND at least one native bridge mechanism is present.
        return hasMoa && (hasJsBridge || hasWVJBridge || hasAndroidBridge);
    }

    /**
     * Check Album Permission using moaBridge
     */
    checkAlbumPermission(): Promise<boolean> {
        return new Promise((resolve) => {
            if (!this.isBridgeEnvironment()) {
                console.log('[Bridge] Native bridge not found, mocking Album permission: true');
                resolve(true); // Mock true for dev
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
     */
    checkCameraPermission(): Promise<boolean> {
        return new Promise((resolve) => {
            if (!this.isBridgeEnvironment()) {
                console.log('[Bridge] Native bridge not found, mocking Camera permission: true');
                resolve(true); // Mock true for dev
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
     */
    checkMicrophonePermission(): Promise<boolean> {
        return new Promise((resolve) => {
            if (!this.isBridgeEnvironment()) {
                console.log('[Bridge] Native bridge not found, mocking Microphone permission: true');
                resolve(true); // Mock true for dev
                return;
            }

            try {
                // Way 2: Direct callback
                (window as any).moaBridge.getAudioAuthorizeState((state: any) => {
                    console.log('[Bridge] getAudioAuthorizeState callback:', state);
                    const isGranted = String(state) === 'true' || state === true;
                    resolve(isGranted);
                });
            } catch (e) {
                // Fallback for older versions or error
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
            console.log('[Bridge] Native bridge not found, cannot init speech floating');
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
     */
    showSpeechFloatWithAnimation(): void {
        if (!this.isBridgeEnvironment()) {
            console.log('[Bridge] Native bridge not found, cannot show speech floating');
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
     */
    hideSpeechFloatWithAnimation(): void {
        if (!this.isBridgeEnvironment()) {
            console.log('[Bridge] Native bridge not found, cannot hide speech floating');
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
     */
    dismissSpeechFloating(): void {
        if (!this.isBridgeEnvironment()) {
            console.log('[Bridge] Native bridge not found, cannot dismiss speech floating');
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
