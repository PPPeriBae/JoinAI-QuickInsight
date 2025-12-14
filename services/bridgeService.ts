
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
     * Check Album Permission using moaBridge
     */
    checkAlbumPermission(): Promise<boolean> {
        return new Promise((resolve) => {
            if (typeof (window as any).moaBridge === 'undefined') {
                console.log('[Bridge] moaBridge not found, mocking Album permission: true');
                resolve(true);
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
            if (typeof (window as any).moaBridge === 'undefined') {
                console.log('[Bridge] moaBridge not found, mocking Camera permission: true');
                resolve(true);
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
     * Check Album and Camera Permission synchronously using moaBridge
     */
    checkAlbumAndCameraPermission(): Promise<boolean> {
        return new Promise((resolve) => {
            if (typeof (window as any).moaBridge === 'undefined') {
                console.log('[Bridge] moaBridge not found, mocking Album&Camera permission: true');
                resolve(true);
                return;
            }

            // Generate a unique callback name
            const callbackName = `onGotAlbumAndCameraAuthority_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

            // Define global callback
            (window as any)[callbackName] = (state: any) => {
                console.log('[Bridge] getAlbumAndCameraAuthority callback:', state);
                const isGranted = String(state) === 'true' || state === true;
                resolve(isGranted);
                // Cleanup
                delete (window as any)[callbackName];
            };

            try {
                (window as any).moaBridge.getAlbumAndCameraAuthority({
                    callback: callbackName
                });
            } catch (e) {
                console.error('[Bridge] Failed to call getAlbumAndCameraAuthority', e);
                resolve(false);
            }
        });
    }

    /**
     * Check Microphone Permission using moaBridge
     */
    checkMicrophonePermission(): Promise<boolean> {
        return new Promise((resolve) => {
            if (typeof (window as any).moaBridge === 'undefined') {
                console.log('[Bridge] moaBridge not found, mocking Microphone permission: true');
                resolve(true);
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
        if (typeof (window as any).moaBridge === 'undefined') {
            console.log('[Bridge] moaBridge not found, cannot init speech floating');
            return;
        }

        try {
            (window as any).moaBridge.initSpeechFloating({
                floatingType: "1", // 只可输入文字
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
        if (typeof (window as any).moaBridge === 'undefined') {
            console.log('[Bridge] moaBridge not found, cannot show speech floating');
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
        if (typeof (window as any).moaBridge === 'undefined') {
            console.log('[Bridge] moaBridge not found, cannot hide speech floating');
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
        if (typeof (window as any).moaBridge === 'undefined') {
            console.log('[Bridge] moaBridge not found, cannot dismiss speech floating');
            return;
        }

        try {
            (window as any).moaBridge.dismissSpeechFloating();
            console.log('[Bridge] Speech floating dismissed');
        } catch (e) {
            console.error('[Bridge] Failed to dismiss speech floating:', e);
        }
    }

    /**
     * Transfer Audio to Text
     * @param base64Audio Base64 encoded audio string
     */
    transferAudioToTxt(base64Audio: string): Promise<string> {
        return new Promise((resolve, reject) => {
            if (typeof (window as any).moaBridge === 'undefined') {
                console.log('[Bridge] moaBridge not found, mocking transferAudioToTxt');
                // Mock execution delay
                setTimeout(() => {
                    resolve("这是一个模拟的语音转文字结果");
                }, 1000);
                return;
            }

            try {
                (window as any).moaBridge.transferAudioToTxt({
                    audioFile: base64Audio,
                    callBack: (data: any) => {
                        console.log('[Bridge] transferAudioToTxt result:', data);
                        // Data format: { success: "1", text: "result", errorMsg: "" }
                        if (data && String(data.success) === "1") {
                            resolve(data.text || "");
                        } else {
                            reject(new Error(data.errorMsg || "Speech to text failed"));
                        }
                    }
                });
            } catch (e) {
                console.error('[Bridge] Failed to call transferAudioToTxt', e);
                reject(e);
            }
        });
    }

    /**
     * Select Files using Native File Selector
     */
    fileSelector(): Promise<Array<{
        file_size: string;
        app_uuid: string;
        file_hash: string;
        file_path: string;
    }>> {
        return new Promise((resolve, reject) => {
            if (typeof (window as any).moaBridge === 'undefined') {
                console.log('[Bridge] moaBridge not found, mocking fileSelector');
                // Mock return
                setTimeout(() => {
                    resolve([{
                        file_size: "1024",
                        app_uuid: "mock_uuid",
                        file_hash: "mock_hash",
                        file_path: "/mock/path/file.txt"
                    }]);
                }, 500);
                return;
            }

            try {
                (window as any).moaBridge.fileSelector((data: any) => {
                    console.log('[Bridge] fileSelector result:', data);
                    if (data && data.result) {
                        resolve(data.result);
                    } else {
                        reject(new Error("No files selected or invalid response"));
                    }
                });
            } catch (e) {
                console.error('[Bridge] Failed to call fileSelector', e);
                reject(e);
            }
        });
    }
}

export const bridgeService = new BridgeService();
