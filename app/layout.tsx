import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { logout } from "@/lib/auth/actions";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Study", template: "%s · Study" },
  description: "Flashcard study sets with flashcards, learn and match modes.",
  robots: { index: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf9" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0a09" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-dvh font-sans`}
      >
        <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-stone-50/85 pt-[env(safe-area-inset-top)] backdrop-blur dark:border-stone-800/80 dark:bg-stone-950/85">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
            <Link
              href="/"
              className="flex items-center gap-2 font-semibold tracking-tight"
            >
              <span
                aria-hidden
                className="grid size-7 place-items-center rounded-lg bg-teal-700 text-sm font-bold text-white dark:bg-teal-500 dark:text-stone-950"
              >
                S
              </span>
              Study
            </Link>
            {user ? (
              <nav className="flex items-center gap-1 text-sm">
                <Link
                  href="/import"
                  className="btn-ghost hidden sm:inline-flex"
                >
                  Import
                </Link>
                <Link
                  href="/sets/new"
                  className="btn-ghost hidden sm:inline-flex"
                >
                  New set
                </Link>
                <span className="hidden px-2 text-stone-500 md:inline dark:text-stone-400">
                  @{user.username}
                </span>
                <form action={logout}>
                  <button type="submit" className="btn-ghost">
                    Log out
                  </button>
                </form>
              </nav>
            ) : (
              <nav className="flex items-center gap-1 text-sm">
                <Link href="/login" className="btn-ghost">
                  Log in
                </Link>
                <Link href="/signup" className="btn-primary">
                  Sign up
                </Link>
              </nav>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 pt-6 pb-[calc(4rem+env(safe-area-inset-bottom))] sm:pt-10">
          {children}
        </main>
      </body>
    </html>
  );
}
