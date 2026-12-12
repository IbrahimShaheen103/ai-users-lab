import type { Metadata } from "next";
import { PrimaryNav } from "./primary-nav";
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
            <PrimaryNav />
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
