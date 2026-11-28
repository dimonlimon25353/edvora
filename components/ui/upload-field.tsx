"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, Paperclip, Trash2, UploadCloud } from "lucide-react";

export function UploadField({
  value,
  onChange,
  accept = "image/*",
  label = "Загрузить файл",
  help = "PNG, JPG, WEBP до 20 МБ",
  kind = "image",
  compact = false,
}: {
  value: string;
  onChange: (url: string) => void;
  accept?: string;
  label?: string;
  help?: string;
  kind?: "image" | "audio" | "video" | "file" | "any";
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setError("");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/upload", { method: "POST", body });
      const data = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !data.url) {
        throw new Error(data.error || "Не удалось загрузить файл");
      }
      onChange(data.url);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Ошибка загрузки");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#e8edf6] bg-[#fbfcff] p-3">
          {kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt="Загруженный файл"
              className="h-14 w-20 rounded-lg object-cover"
            />
          ) : kind === "audio" ? (
            <audio src={value} controls className="h-10 min-w-0 flex-1" />
          ) : kind === "video" ? (
            <video src={value} controls className="h-16 w-28 rounded-lg object-cover" />
          ) : (
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#eaf3ff] text-[#2f80ed]">
              <FileText size={20} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-semibold text-[#3a455f]">
              Файл загружен
            </p>
            <a
              href={value}
              target="_blank"
              rel="noreferrer"
              className="truncate text-[11.5px] text-[#2f80ed] hover:underline"
            >
              Открыть
            </a>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon shrink-0 text-[#d75c68]"
            onClick={() => onChange("")}
            aria-label="Удалить файл"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={`flex w-full items-center gap-3 rounded-xl border border-dashed border-[#d7e2f2] bg-[#fbfcff] text-left transition hover:border-[#9bc9ff] hover:bg-[#f5faff] ${
            compact ? "p-3" : "p-4"
          }`}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf3ff] text-[#2f80ed]">
            {uploading ? (
              <Loader2 size={19} className="animate-spin" />
            ) : (
              <UploadCloud size={19} />
            )}
          </span>
          <span className="min-w-0">
            <span className="block text-[12.5px] font-semibold text-[#3a455f]">
              {uploading ? "Загружаем..." : label}
            </span>
            {!compact ? (
              <span className="mt-0.5 block text-[11.5px] text-[#929cb0]">{help}</span>
            ) : null}
          </span>
        </button>
      )}
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  );
}

export function FileAnswerUpload({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  return (
    <div>
      <UploadField
        value={value}
        onChange={onChange}
        accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip,image/*,audio/*"
        label="Прикрепить файл к ответу"
        help="PDF, DOCX, PPTX, изображения или архив до 20 МБ"
        kind="file"
      />
      {value ? (
        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-[#5f6b82]">
          <Paperclip size={13} /> Файл сохранён в ответе
        </p>
      ) : null}
    </div>
  );
}
