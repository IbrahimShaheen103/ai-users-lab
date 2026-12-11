import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AI Users Lab",
    template: "%s | AI Users Lab",
  },
  description: "AI Users Lab is a small project for exploring a user directory.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="border-b border-foreground/15">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-6 py-4">
            <span className="font-semibold">AI Users Lab</span>
            <nav aria-label="Primary" className="flex flex-wrap gap-x-5 gap-y-2">
              <Link href="/">Home</Link>
              <Link href="/about">About</Link>
              <Link href="/users">Users</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:py-16">
          {children}
        </main>
        <footer className="border-t border-foreground/15">
          <p className="mx-auto max-w-3xl px-6 py-4 text-sm">AI Users Lab</p>
        </footer>
      </body>
    </html>
  );
}
