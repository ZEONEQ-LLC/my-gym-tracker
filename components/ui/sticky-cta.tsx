"use client";

import { Button } from "@/components/gt/controls";
import { ActionBar } from "@/components/gt/shell";

/** The one main action of a pushed screen, sticky at the bottom. */
export function StickyCta({
  children,
  onClick,
  disabled,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <ActionBar>
      <Button block size="lg" type={type} onClick={onClick} disabled={disabled}>
        {children}
      </Button>
    </ActionBar>
  );
}
