import { useState, useRef, useCallback, useEffect } from "react";
import { transcribeAudio } from "../api/interview";

export default function useVoiceInput({ onResult, onError } = {}) {
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const onResultRef = useRef(onResult);
  const onErrorRef = useRef(onError);

  useEffect(() => { onResultRef.current = onResult; }, [onResult]);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  const isSupported = typeof navigator !== "undefined"
    && !!navigator.mediaDevices?.getUserMedia;

  const clearError = useCallback(() => setError(null), []);

  const stopListening = useCallback(async () => {
    setIsListening(false);

    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") return;

    return new Promise((resolve) => {
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        chunksRef.current = [];

        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        mediaRecorderRef.current = null;

        if (blob.size < 1000) {
          resolve();
          return;
        }

        setIsTranscribing(true);
        try {
          const { text } = await transcribeAudio(blob);
          if (text && onResultRef.current) {
            onResultRef.current(text);
          } else if (!text) {
            const msg = "未检测到语音，请重新尝试";
            setError(msg);
            if (onErrorRef.current) onErrorRef.current(msg);
          }
        } catch (err) {
          const errorMsg = err.message || "语音转写失败";
          console.error("Transcription failed:", err);
          setError(errorMsg);
          if (onErrorRef.current) {
            onErrorRef.current(errorMsg);
          }
        } finally {
          setIsTranscribing(false);
        }
        resolve();
      };

      recorder.stop();
    });
  }, []);

  const startListening = useCallback(async () => {
    clearError();
    if (!isSupported) {
      const msg = "浏览器不支持语音输入";
      setError(msg);
      if (onErrorRef.current) onErrorRef.current(msg);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsListening(true);
    } catch (err) {
      console.error("Microphone access failed:", err);
      const msg = err.name === "NotAllowedError" 
        ? "麦克风权限被拒绝，请在浏览器设置中允许访问麦克风" 
        : "无法访问麦克风";
      setError(msg);
      if (onErrorRef.current) onErrorRef.current(msg);
      setIsListening(false);
    }
  }, [isSupported, clearError]);

  const toggle = useCallback(() => {
    if (isListening) {
      stopListening();
    } else if (!isTranscribing) {
      startListening();
    }
  }, [isListening, isTranscribing, startListening, stopListening]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (mediaRecorderRef.current?.state !== "inactive") {
        try { mediaRecorderRef.current?.stop(); } catch { /* cleanup */ }
      }
    };
  }, []);

  return { isListening, isTranscribing, isSupported, toggle, error, clearError };
}