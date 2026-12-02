"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { VistaLogo } from "@/components/logo/VistaLogo";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { KeyIcon, SparklesIcon } from "@/components/icons";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { error: toastError, success: toastSuccess } = useToast();

  const [email, setEmail] = useState("staging-admin@vistahub.local");
  const [password, setPassword] = useState("b51e727fc19c4ebbcfaab267f5ef3510f1b1a9ae57df9da6ebfce98e589cd504");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg("يرجى إدخال البريد الإلكتروني وكلمة المرور");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    const res = await login(email, password);
    setLoading(false);

    if (res.success) {
      toastSuccess("تم تسجيل الدخول بنجاح! مرحباً بك في لوحة تحكم Vista Hub");
      router.push("/");
    } else {
      setErrorMsg(res.error || "فشل تسجيل الدخول. يرجى التحقق من صحة البيانات.");
      toastError(res.error || "خطأ في تسجيل الدخول");
    }
  };

  const handleFillStaging = () => {
    setEmail("staging-admin@vistahub.local");
    setPassword("b51e727fc19c4ebbcfaab267f5ef3510f1b1a9ae57df9da6ebfce98e589cd504");
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-slate-50 relative overflow-hidden">
      {/* Subtle Light Amber Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-b from-orange-200/40 via-orange-100/10 to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 shadow-lg">
        {/* Logo & Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <VistaLogo size="lg" showTagline={true} />
          <h2 className="text-xl font-black text-slate-900 mt-6">
            لوحة تحكم الإدارة
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Vista Hub Admin Console • Staging Environment
          </p>
        </div>

        {/* Quick Fill Preset Badge */}
        <div className="mb-6 p-3 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FD8504] animate-pulse" />
            <span className="text-[11px] text-slate-700 font-bold">حساب مسؤول Staging جاهز</span>
          </div>
          <button
            type="button"
            onClick={handleFillStaging}
            className="flex items-center gap-1 text-[11px] text-[#FD8504] hover:text-[#e57500] font-bold transition cursor-pointer"
          >
            <SparklesIcon className="w-3.5 h-3.5" />
            <span>تعبئة تلقائية</span>
          </button>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 animate-in fade-in">
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              البريد الإلكتروني / Admin Email
            </label>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@vistahub.local"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-medium focus:outline-none focus:border-[#FD8504] focus:bg-white placeholder-slate-400"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              كلمة المرور / Password
            </label>
            <input
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••••••"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:outline-none focus:border-[#FD8504] focus:bg-white placeholder-slate-400"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-xs btn-vista-primary flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition shadow-xs mt-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>جاري تسجيل الدخول...</span>
              </>
            ) : (
              <>
                <KeyIcon className="w-4 h-4" />
                <span>تسجيل الدخول</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-5 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-400">
            Backend API: <span className="font-mono text-slate-600 font-bold">api-staging.vistahub.bond</span> (Staging v1)
          </p>
        </div>
      </div>
    </div>
  );
}
