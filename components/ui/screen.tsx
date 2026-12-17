"use client";

// Frame of a pushed sub-screen. Header and footer span the full width, the
// content stays one column (gt-screen--page). The /uebung screens render in the
// tab shell's detail column (InColumn): below 1080px it covers list and rail,
// from 1080px it stands next to the list. Elsewhere (Archiv, legal pages) the
// screen brings its own .gt-app and <main>.

import { useRouter } from "next/navigation";
import { createContext, useContext } from "react";
import { ScreenHeader as GtScreenHeader } from "@/components/gt/shell";
import { cn } from "@/lib/cn";

/** True inside AppShell's detail column, which already is the container and the main landmark. */
export const InColumn = createContext(false);

/** Outer wrapper for a pushed sub-screen. */
export function Screen({ children, className, root }: {
  children: React.ReactNode;
  className?: string;
  /** The Gerät screen: next to the list (from 1080px) it needs no back button. */
  root?: boolean;
}) {
  const cls = cn("gt-screen gt-screen--pushed gt-screen--page", root && "gt-screen--root", className);
  if (useContext(InColumn)) return <div className={cls}>{children}</div>;
  return (
    <div className="gt-app">
      <main className={cls}>{children}</main>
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
