"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { VistaLogo } from "@/components/logo/VistaLogo";
import { useAuth } from "@/contexts/AuthContext";
import { Button, Field, Input, Notice } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg("أدخل البريد الإلكتروني وكلمة المرور.");
      return;
    }
    setLoading(true);
    setErrorMsg("");
    const res = await login(email.trim(), password);
    setLoading(false);
    if (res.success) {
      router.replace("/");
    } else {
      setErrorMsg(res.error || "تعذر تسجيل الدخول. تحقق من البيانات وحاول مرة أخرى.");
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm animate-page-in">
        <div className="mb-8 flex flex-col items-center text-center">
          <VistaLogo size="md" />
          <h1 className="mt-6 text-xl font-semibold text-zinc-900">تسجيل الدخول</h1>
          <p className="mt-1 text-sm text-zinc-500">لوحة إدارة Vista Hub</p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {errorMsg && <Notice tone="danger">{errorMsg}</Notice>}

            <Field label="البريد الإلكتروني" htmlFor="email">
              <Input
                id="email"
                type="email"
                dir="ltr"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                required
                autoFocus
              />
            </Field>

            <Field label="كلمة المرور" htmlFor="password">
              <Input
                id="password"
                type="password"
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </Field>

            <Button type="submit" variant="primary" loading={loading} className="w-full">
              {loading ? "جاري الدخول..." : "دخول"}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-zinc-400">
          بيئة الاختبار · <span className="ltr font-mono">api-staging.vistahub.bond</span>
        </p>
      </div>
    </div>
  );
}
