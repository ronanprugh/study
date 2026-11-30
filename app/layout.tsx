import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Logo } from "@/components/logo";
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
  themeColor: "#ffffff",
  colorScheme: "light",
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
        <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/85 pt-[env(safe-area-inset-top)] backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
            <Link
              href="/"
              className="flex items-center gap-2 font-semibold tracking-tight"
            >
              <Logo className="size-8" />
              Study
            </Link>
            {user ? (
              <nav className="flex items-center gap-1 text-sm">
                <Link href="/public" className="btn-ghost">
                  Public
                </Link>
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
                <Link
                  href="/account"
                  className="btn-ghost max-w-40 font-normal"
                  title="Account settings"
                >
                  <span className="truncate">@{user.username}</span>
                </Link>
                <form action={logout}>
                  <button type="submit" className="btn-ghost">
                    Log out
                  </button>
                </form>
              </nav>
            ) : (
              <nav className="flex items-center gap-1 text-sm">
                <Link href="/public" className="btn-ghost">
                  Public
                </Link>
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
