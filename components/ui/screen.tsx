"use client";

// Frame of a pushed sub-screen (everything outside the tab shell). Header and
// footer span the full width, the content stays one column (gt-screen--page).

import { useRouter } from "next/navigation";
import { ScreenHeader as GtScreenHeader } from "@/components/gt/shell";
import { cn } from "@/lib/cn";

/** Outer wrapper for a pushed sub-screen. */
export function Screen({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className="gt-app">
      <main className={cn("gt-screen gt-screen--pushed gt-screen--page", className)}>{children}</main>
    </div>
  );
}

type ScreenHeaderProps = {
  title?: string;
  subtitle?: string;
  /** Spoken label of the back button, e.g. «Abbrechen» on forms. */
  backLabel?: string;
  onBack?: () => void;
  /** One action on the right, usually an IconButton with tone="fill". */
  right?: React.ReactNode;
  /** Show the title only once the big title below has scrolled away. */
  reveal?: boolean;
};

/** Sticky top bar; «back» returns to where the user came from. */
export function ScreenHeader({ onBack, right, ...rest }: ScreenHeaderProps) {
  const router = useRouter();
  return <GtScreenHeader {...rest} onBack={onBack ?? (() => router.back())} action={right} />;
}
