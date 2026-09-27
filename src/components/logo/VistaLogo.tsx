"use client";

import React from "react";
import Image from "next/image";

interface VistaLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showTagline?: boolean;
  className?: string;
}

export function VistaLogo({
  size = "md",
  showTagline = false,
  className = "",
}: VistaLogoProps) {
  const sizeClasses = {
    sm: "h-7 w-auto max-w-[110px]",
    md: "h-9 w-auto max-w-[130px]",
    lg: "h-12 w-auto max-w-[170px]",
    xl: "h-16 w-auto max-w-[220px]",
  };

  return (
    <div className={`flex flex-col select-none ${className}`}>
      <div className="flex items-center gap-2">
        <Image
          src="/logo.png"
          alt="Vista Hub"
          width={608}
          height={280}
          className={`${sizeClasses[size]} object-contain`}
          priority
        />
      </div>
      {showTagline && (
        <span className="text-[10px] font-semibold text-gray-500 tracking-wide mt-1">
          رحلتك الذكية في الصين • Smart Travel
        </span>
      )}
    </div>
  );
}
