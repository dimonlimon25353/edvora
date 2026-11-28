"use client";

import { useRef, useState } from "react";
import { Loader2, Mic, Square, Trash2 } from "lucide-react";

export function VoiceRecorder({
  value,
  onChange,
  readOnly = false,
}: {
  value: string;
  onChange: (url: string) => void;
  readOnly?: boolean;
}) {
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  async function start() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        stream.getTracks().forEach((track) => track.stop());
        setUploading(true);
        try {
          const body = new FormData();
          body.append("file", new File([blob], `speaking-${Date.now()}.webm`, { type: "audio/webm" }));
          const response = await fetch("/api/upload", { method: "POST", body });
          const data = (await response.json()) as { url?: string; error?: string };
          if (!response.ok || !data.url) throw new Error(data.error || "Ошибка загрузки");
          onChange(data.url);
        } catch (recordError) {
          setError(recordError instanceof Error ? recordError.message : "Не удалось сохранить запись");
        } finally {
          setUploading(false);
        }
      };
      recorder.start();
      setRecording(true);
    } catch {
      setError("Не удалось получить доступ к микрофону. Разрешите доступ или прикрепите аудиофайл.");
    }
  }

  function stop() {
    recorderRef.current?.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    setRecording(false);
  }

  if (value) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e8edf6] bg-[#fbfcff] p-3">
        <audio src={value} controls className="h-10 min-w-0 flex-1" />
        {!readOnly ? (
          <button
            type="button"
            onClick={() => onChange("")}
            className="btn btn-ghost btn-icon text-[#d45160]"
            aria-label="Удалить запись"
          >
            <Trash2 size={16} />
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      {!readOnly ? (
        <button
          type="button"
          onClick={recording ? stop : start}
          disabled={uploading}
          className={`btn ${recording ? "btn-danger" : "btn-secondary"}`}
        >
          {uploading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : recording ? (
            <Square size={15} />
          ) : (
            <Mic size={16} />
          )}
          {uploading
            ? "Сохраняем запись..."
            : recording
              ? "Остановить запись"
              : "Записать ответ"}
        </button>
      ) : (
        <p className="text-[12.5px] text-[#9aa4b8]">Аудиоответ не прикреплён</p>
      )}
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  );
}
