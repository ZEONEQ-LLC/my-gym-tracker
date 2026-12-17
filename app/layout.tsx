import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { QueryProvider } from "@/lib/data/query-provider";
import { GtProvider } from "@/components/gt/provider";
import { InstallListener } from "@/components/layout/install-hint";
import { AuthProvider } from "@/lib/supabase/use-user";

// Variable fonts, self-hosted (SIL Open Font License, see app/fonts/). The
// design animates weight and width, so the files keep both axes.
const anybody = localFont({
  src: "./fonts/Anybody-Variable.woff2",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "50% 150%" }],
  variable: "--font-anybody",
  display: "swap",
});

const hanken = localFont({
  src: "./fonts/HankenGrotesk-Variable.woff2",
  weight: "100 900",
  variable: "--font-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gym Tracker",
  description: "Trainings-Protokoll – Übungen, Einstellungen und Verlauf.",
  // iPhone: full screen from the home screen. The goal is an aqua status bar with
  // black text; whether iOS shows it so only a real iPhone tells (Paket 9).
  appleWebApp: { capable: true, title: "Gym Tracker", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#85ced1",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={`${anybody.variable} ${hanken.variable}`}>
      <body>
        <AuthProvider>
          <QueryProvider>
            <GtProvider>{children}</GtProvider>
            <InstallListener />
          </QueryProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
