"use client";

// Frame of the signed-out pages and of /passwort-neu (Bild 07): aqua stage,
// light theme, one column. In the browser the app icon leads to / (the landing
// page for signed-out visitors); in the installed app it is only a picture.

import Link from "next/link";
import { AppIcon } from "@/components/gt/webapp";
import { useStandalone } from "@/components/layout/use-standalone";

export function AuthScreen({ children }: { children: React.ReactNode }) {
  const installed = useStandalone();
  return (
    <div className="gt-app" data-theme="light">
      <main className="gt-screen gt-screen--auth gt-screen--page">
        {installed ? (
          <AppIcon size={72} />
        ) : (
          <Link href="/" className="gt-auth__home" aria-label="Gym Tracker, Startseite">
            <AppIcon size={72} />
          </Link>
        )}
        {children}
      </main>
    </div>
  );
}

/** Title and intro of an auth page. */
export function AuthHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div>
      <h1 className="screen-title">{title}</h1>
      {children}
    </div>
  );
}
