"use client";

import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { CheckIcon, XIcon, AlertCircleIcon, InfoIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

export type ToastType = "success" | "error" | "info" | "warning";

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const styles: Record<ToastType, { icon: React.ReactNode; tone: string }> = {
  success: { icon: <CheckIcon className="size-3.5" />, tone: "bg-emerald-100 text-emerald-700" },
  error: { icon: <AlertCircleIcon className="size-3.5" />, tone: "bg-red-100 text-red-700" },
  warning: { icon: <AlertCircleIcon className="size-3.5" />, tone: "bg-amber-100 text-amber-700" },
  info: { icon: <InfoIcon className="size-3.5" />, tone: "bg-zinc-100 text-zinc-700" },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, type: ToastType = "info") => {
      const id = nextId.current++;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      window.setTimeout(() => removeToast(id), type === "error" ? 6000 : 3500);
    },
    [removeToast]
  );

  const success = useCallback((msg: string) => toast(msg, "success"), [toast]);
  const error = useCallback((msg: string) => toast(msg, "error"), [toast]);
  const info = useCallback((msg: string) => toast(msg, "info"), [toast]);

  return (
    <ToastContext.Provider value={{ toast, success, error, info }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 left-4 right-4 z-[60] flex flex-col items-center gap-2 sm:right-auto sm:items-start"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            className="pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-3 rounded-xl border border-zinc-200 bg-white px-3.5 py-3 shadow-lg shadow-zinc-950/10"
          >
            <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", styles[t.type].tone)}>
              {styles[t.type].icon}
            </span>
            <p className="flex-1 break-words text-sm leading-relaxed text-zinc-800">{t.message}</p>
            <button
              onClick={() => removeToast(t.id)}
              aria-label="إغلاق"
              className="-me-1 cursor-pointer rounded p-1 text-zinc-400 transition-colors hover:text-zinc-700"
            >
              <XIcon className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider");
  return context;
}
