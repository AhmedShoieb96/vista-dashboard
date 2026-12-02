"use client";

import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

interface ConfirmOptions {
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
}

interface PromptOptions extends ConfirmOptions {
  label: string;
  defaultValue?: string;
  inputType?: "text" | "number";
  placeholder?: string;
  min?: number;
}

type DialogState =
  | { kind: "confirm"; options: ConfirmOptions }
  | { kind: "prompt"; options: PromptOptions };

interface ConfirmContextType {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  prompt: (options: PromptOptions) => Promise<string | null>;
}

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [value, setValue] = useState("");
  const resolver = useRef<((v: boolean | string | null) => void) | null>(null);

  const close = (result: boolean | string | null) => {
    resolver.current?.(result);
    resolver.current = null;
    setDialog(null);
  };

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolver.current = (v) => resolve(v === true);
      setDialog({ kind: "confirm", options });
    });
  }, []);

  const prompt = useCallback((options: PromptOptions) => {
    return new Promise<string | null>((resolve) => {
      resolver.current = (v) => resolve(typeof v === "string" ? v : null);
      setValue(options.defaultValue ?? "");
      setDialog({ kind: "prompt", options });
    });
  }, []);

  const opts = dialog?.options;
  const cancel = () => close(dialog?.kind === "prompt" ? null : false);
  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (dialog?.kind === "prompt") {
      if (!value.trim()) return;
      close(value.trim());
    } else {
      close(true);
    }
  };

  return (
    <ConfirmContext.Provider value={{ confirm, prompt }}>
      {children}
      <Modal
        open={!!dialog}
        onClose={cancel}
        size="sm"
        title={opts?.title}
        description={opts?.description}
        footer={
          <>
            <Button variant="ghost" onClick={cancel}>
              {opts?.cancelLabel || "إلغاء"}
            </Button>
            <Button variant={opts?.tone === "danger" ? "danger" : "primary"} onClick={() => submit()}>
              {opts?.confirmLabel || "تأكيد"}
            </Button>
          </>
        }
      >
        {dialog?.kind === "prompt" && (
          <form onSubmit={submit}>
            <Field label={dialog.options.label}>
              <Input
                type={dialog.options.inputType || "text"}
                min={dialog.options.min}
                value={value}
                placeholder={dialog.options.placeholder}
                onChange={(e) => setValue(e.target.value)}
              />
            </Field>
          </form>
        )}
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used within ConfirmProvider");
  return ctx;
}
