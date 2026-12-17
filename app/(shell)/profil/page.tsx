"use client";

// Profil (design v2, Paket 6): e-mail in the Aqua top, the fields that save
// while typing, passkeys, the account. «Entwicklung» only exists in development.

import { useState } from "react";
import { Anchor, Button } from "@/components/gt/controls";
import { Notice, ScreenTop } from "@/components/gt/shell";
import { AvatarChoice } from "@/components/profile/avatar-choice";
import { DeleteAccount } from "@/components/profile/delete-account";
import { InstallSection } from "@/components/layout/install-hint";
import { DevTools } from "@/components/profile/dev-tools";
import { Passkeys } from "@/components/profile/passkeys";
import { ProfileFields } from "@/components/profile/profile-fields";
import { CenteredNote, LoadError } from "@/components/ui/states";
import { useClearCache, useGymData, usePasskeysAvailable } from "@/lib/data/hooks";
import { createClient } from "@/lib/supabase/client";
import { reloadTo } from "@/lib/supabase/reload-to";
import { useAuth } from "@/lib/supabase/use-user";

export default function ProfilPage() {
  const { user } = useAuth();
  const { data, isPending, isError, isFetching, refetch } = useGymData();
  const passkeysAvailable = usePasskeysAvailable();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);

  const clearCache = useClearCache();

  async function signOut() {
    setSigningOut(true);
    setSignOutFailed(false);
    // On a network error supabase-js keeps the session and returns an error;
    // going to /login then would only bounce back.
    const { error } = await createClient().auth.signOut();
    if (error) {
      setSigningOut(false);
      setSignOutFailed(true);
      return;
    }
    clearCache();
    reloadTo("/login");
  }

  return (
    <div className="gt-screen gt-profile">
      <ScreenTop title="Profil" action={data ? <AvatarChoice profile={data.profile} /> : undefined}>
        {user?.email ? <p className="label gt-profile__mail">{user.email}</p> : null}
      </ScreenTop>

      {isPending ? (
        <CenteredNote>Lädt …</CenteredNote>
      ) : isError || !data ? (
        <LoadError onRetry={() => refetch()} retrying={isFetching} />
      ) : (
        <ProfileFields key={user?.id} profile={data.profile} />
      )}

      {passkeysAvailable ? <Passkeys /> : null}

      <InstallSection />

      <section className="gt-profile__section">
        <h2 className="label gt-dim">Konto</h2>
        <Button variant="secondary" block busy={signingOut} onClick={signOut}>
          {signingOut ? "Meldet ab" : "Abmelden"}
        </Button>
        {signOutFailed ? (
          <Notice kind="error" title="Abmelden hat nicht geklappt">
            Du bist noch angemeldet. Prüfe die Verbindung und versuche es nochmals.
          </Notice>
        ) : null}
        <DeleteAccount />
      </section>

      {process.env.NODE_ENV === "development" && data ? <DevTools profile={data.profile} /> : null}

      <nav className="caption gt-profile__legal" aria-label="Rechtliches">
        <Anchor className="gt-link" href="/datenschutz">
          Datenschutz
        </Anchor>
        <Anchor className="gt-link" href="/impressum">
          Impressum
        </Anchor>
      </nav>
    </div>
  );
}
