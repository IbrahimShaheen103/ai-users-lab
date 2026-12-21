import type { Metadata } from "next";
import { Suspense } from "react";
import { Brand } from "./brand";
import { FooterNav, PrimaryNav } from "./primary-nav";
import { SavedProvider } from "./saved/provider";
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
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            const theme = localStorage.getItem("directory-theme");
            if (theme === "dark" || theme === "light") document.documentElement.dataset.theme = theme;
          } catch {}
        ` }} />
      </head>
      <body className="flex min-h-full flex-col">
        <header className="site-header">
          <a className="skip-link shell-control" href="#main-content">
            Skip to content
          </a>
          <div className="shell-width header-inner">
            <Brand />
            <Suspense fallback={null}>
              <PrimaryNav />
            </Suspense>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="shell-width flex-1 py-12 sm:py-16">
          <SavedProvider>{children}</SavedProvider>
        </main>
        <footer className="site-footer">
          <div className="shell-width footer-inner">
            <Brand />
            <Suspense fallback={null}>
              <FooterNav />
            </Suspense>
          </div>
        </footer>
      </body>
    </html>
  );
}
