"use client";

import { cn } from "@/lib/cn";

const baseField =
  "h-[50px] w-full rounded-[13px] border border-line bg-surface px-3.5 fs-15 text-ink placeholder:text-placeholder focus:border-accent";

export function TextField(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(baseField, props.className)} />;
}
