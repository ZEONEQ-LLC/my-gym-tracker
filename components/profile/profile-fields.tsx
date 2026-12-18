"use client";

// Name, Ziel and Aufwärmen on Profil. They save while typing: a short pause or
// leaving the field writes the newest values. The fields keep their own draft,
// so typing never waits for the server, and a failed save leaves the text
// standing (three save states: normal, «Sichert», Notice with a retry).

import { useEffect, useRef, useState } from "react";
import { TextField } from "@/components/gt/controls";
import { Notice } from "@/components/gt/shell";
import { useUpdateProfile } from "@/lib/data/hooks";
import type { Profile } from "@/lib/domain/types";

type Fields = Pick<Profile, "name" | "goal" | "warmup">;

/** Pause after the last keystroke before saving. */
const SAVE_DELAY_MS = 700;

const same = (a: Fields, b: Fields) => a.name === b.name && a.goal === b.goal && a.warmup === b.warmup;

export function ProfileFields({ profile }: { profile: Profile }) {
  const updateProfile = useUpdateProfile();
  const [draft, setDraft] = useState<Fields>(() => ({ name: profile.name, goal: profile.goal, warmup: profile.warmup }));
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  // Refs, so a save that ends after more typing still sees the newest values.
  const latest = useRef(draft);
  const saved = useRef(draft);
  const running = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function save() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (running.current) return; // the running save picks up newer values when it ends
    const next = latest.current;
    if (same(next, saved.current)) {
      setState("idle");
      return;
    }
    running.current = true;
    setState("busy");
    try {
      await updateProfile(next);
      saved.current = next;
      running.current = false;
      if (same(latest.current, next)) setState("idle");
      else void save();
    } catch {
      running.current = false;
      setState("failed");
      // Text typed while this save ran gets its own attempt after the pause.
      if (!same(latest.current, next)) timer.current = setTimeout(() => void save(), SAVE_DELAY_MS);
    }
  }

  function change(key: keyof Fields, value: string) {
    const next = { ...latest.current, [key]: value };
    latest.current = next;
    setDraft(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), SAVE_DELAY_MS);
  }

  // Leaving the screen with unsaved text (within the pause, or after a failed
  // save) still sends it once.
  const flush = useRef(save);
  useEffect(() => {
    flush.current = save;
  });
  useEffect(() => {
    return () => {
      if (!same(latest.current, saved.current)) void flush.current();
    };
  }, []);

  return (
    <>
      <TextField
        label="Name"
        placeholder="Dein Name"
        autoComplete="given-name"
        value={draft.name}
        onChange={(e) => change("name", e.target.value)}
        onBlur={() => void save()}
      />
      <TextField
        label="Ziel"
        placeholder="Mehr Kraft in den Beinen"
        value={draft.goal}
        onChange={(e) => change("goal", e.target.value)}
        onBlur={() => void save()}
      />
      <TextField
        label="Aufwärmen"
        multiline
        placeholder="5 Minuten Velo, danach Schultern und Hüfte mobilisieren"
        value={draft.warmup}
        onChange={(e) => change("warmup", e.target.value)}
        onBlur={() => void save()}
      />
      {state === "failed" ? (
        <Notice kind="error" title="Nicht gesichert" action="Nochmals versuchen" onAction={() => void save()}>
          Deine Eingaben bleiben stehen. Prüfe die Verbindung.
        </Notice>
      ) : (
        <p className="caption gt-dim gt-profile__state" role="status">
          {state === "busy" ? "Sichert" : ""}
        </p>
      )}
    </>
  );
}
