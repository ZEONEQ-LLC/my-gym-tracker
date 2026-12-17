"use client";

import Link from "next/link";
import { LinkContext } from "./controls";

/** Alles mit `href` in components/gt läuft über next/link. */
export function GtProvider({ children }: { children: React.ReactNode }) {
  return <LinkContext.Provider value={Link}>{children}</LinkContext.Provider>;
}
