"use client";

import { Button } from "@/components/gt/controls";
import type { IconName } from "@/components/gt/controls";
import { ActionBar } from "@/components/gt/shell";

/** The one main action of a pushed screen, sticky at the bottom. With `busy`
 *  the button shows a spinner and ignores further taps, so a second tap can't
 *  save twice; pass the busy wording («Sichert») as children. */
export function StickyCta({
  children,
  onClick,
  disabled,
  busy,
  icon,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  busy?: boolean;
  icon?: IconName;
  type?: "button" | "submit";
}) {
  return (
    <ActionBar>
      <Button block size="lg" type={type} onClick={onClick} disabled={disabled} busy={busy} icon={icon}>
        {children}
      </Button>
    </ActionBar>
  );
}
