/**
 * Voice Recording Service
 * Handles audio recording using Web Audio API
 */

interface VoiceRecordingOptions {
    onDataAvailable?: (blob: Blob) => void;
    onError?: (error: Error) => void;
    maxDuration?: number; // in seconds
}

class VoiceRecordingService {
    private mediaRecorder: MediaRecorder | null = null;
    private audioChunks: Blob[] = [];
    private stream: MediaStream | null = null;
    private recordingTimeout: NodeJS.Timeout | null = null;

    /**
     * Start recording audio
     */
    async startRecording(options: VoiceRecordingOptions = {}): Promise<void> {
        try {
            // Request microphone access
            this.stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });

            // Create MediaRecorder
            const mimeType = this.getSupportedMimeType();
            this.mediaRecorder = new MediaRecorder(this.stream, { mimeType });
            this.audioChunks = [];

            // Handle data available
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };

            // Handle recording stop
            this.mediaRecorder.onstop = () => {
                const audioBlob = new Blob(this.audioChunks, { type: mimeType });
                if (options.onDataAvailable) {
                    options.onDataAvailable(audioBlob);
                }
                this.cleanup();
            };

            // Handle errors
            this.mediaRecorder.onerror = (event: Event) => {
                const error = new Error('Recording error occurred');
                console.error('[VoiceRecording] Error:', event);
                if (options.onError) {
                    options.onError(error);
                }
                this.cleanup();
            };

            // Start recording
            this.mediaRecorder.start();
            console.log('[VoiceRecording] Started recording');

            // Set max duration timeout if specified
            if (options.maxDuration) {
                this.recordingTimeout = setTimeout(() => {
                    this.stopRecording();
                }, options.maxDuration * 1000);
            }
        } catch (error) {
            console.error('[VoiceRecording] Failed to start recording:', error);
            if (options.onError && error instanceof Error) {
                options.onError(error);
            }
            throw error;
        }
    }

    /**
     * Stop recording audio
     */
    stopRecording(): void {
        if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            this.mediaRecorder.stop();
            console.log('[VoiceRecording] Stopped recording');
        }

        if (this.recordingTimeout) {
            clearTimeout(this.recordingTimeout);
            this.recordingTimeout = null;
        }
    }

    /**
     * Check if currently recording
     */
    isRecording(): boolean {
        return this.mediaRecorder !== null && this.mediaRecorder.state === 'recording';
    }

    /**
     * Get supported MIME type for recording
     */
    private getSupportedMimeType(): string {
        const types = [
            'audio/webm;codecs=opus',
            'audio/webm',
            'audio/ogg;codecs=opus',
            'audio/mp4',
            'audio/wav'
        ];

        for (const type of types) {
            if (MediaRecorder.isTypeSupported(type)) {
                return type;
            }
        }

        return 'audio/webm'; // fallback
    }

    /**
     * Cleanup resources
     */
    private cleanup(): void {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }

        if (this.recordingTimeout) {
            clearTimeout(this.recordingTimeout);
            this.recordingTimeout = null;
        }
    }

    /**
     * Convert audio blob to base64
     */
    async blobToBase64(blob: Blob): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64 = reader.result as string;
                resolve(base64.split(',')[1]); // Remove data:audio/xxx;base64, prefix
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }
}

export const voiceRecordingService = new VoiceRecordingService();
