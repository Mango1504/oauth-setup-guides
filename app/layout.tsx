import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OAuth Setup Guides — know the path before you build",
  description:
    "Guides that tell developers how hard it is to get a provider OAuth app ready: setup time vs approval wait, requirements, blockers, and what an agent can do vs what you must do.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="border-b border-neutral-200">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
            <a href="/" className="font-semibold tracking-tight">
              OAuth Setup Guides
            </a>
            <nav className="flex gap-4 text-sm text-neutral-600">
              <a href="/" className="hover:text-black">
                Library
              </a>
              <a href="/generate" className="hover:text-black">
                Request an app
              </a>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
        <footer className="border-t border-neutral-200 py-6">
          <p className="mx-auto max-w-5xl px-4 text-xs text-neutral-500">
            Every claim is labelled tested, sourced, or uncertain. Guides are
            built from provider documentation — always confirm against the
            provider's own docs before you ship.
          </p>
        </footer>
      </body>
    </html>
  );
}
