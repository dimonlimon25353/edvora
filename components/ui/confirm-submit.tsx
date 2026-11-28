"use client";

import { useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "./modal";
import { cn } from "@/lib/utils";

export function ConfirmSubmit({
  children,
  title = "Вы уверены?",
  description = "Это действие нельзя отменить.",
  confirmLabel = "Подтвердить",
  variant = "danger",
  className = "btn btn-danger btn-sm",
  formAction,
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
  confirmLabel?: string;
  variant?: "danger" | "primary";
  className?: string;
  formAction?: (formData: FormData) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  function confirm() {
    setOpen(false);
    const form = buttonRef.current?.form;
    if (!form) return;
    if (formAction) {
      const data = new FormData(form);
      void formAction(data);
    } else {
      form.requestSubmit();
    }
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={className}
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={description}
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setOpen(false)}
            >
              Отмена
            </button>
            <button
              type="button"
              className={cn(
                "btn btn-sm",
                variant === "danger" ? "btn-danger" : "btn-primary",
              )}
              onClick={confirm}
            >
              {confirmLabel}
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3 rounded-xl bg-[#fff8f8] p-4 text-[13px] leading-6 text-[#9c4b55]">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <span>{description}</span>
        </div>
      </Modal>
    </>
  );
}
