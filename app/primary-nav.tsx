"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const darkScheme = "(prefers-color-scheme: dark)";

function subscribeTheme(update: () => void) {
  const system = window.matchMedia(darkScheme);
  system.addEventListener("change", update);
  window.addEventListener("themechange", update);
  return () => {
    system.removeEventListener("change", update);
    window.removeEventListener("themechange", update);
  };
}

function currentTheme() {
  const preference = document.documentElement.dataset.theme;
  if (preference === "light" || preference === "dark") return preference;
  return window.matchMedia(darkScheme).matches ? "system-dark" : "system-light";
}

function ThemeSwitch() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    currentTheme,
    () => "system-light",
  );
  const dark = theme === "dark" || theme === "system-dark";
  const followsSystem = theme === "system-light" || theme === "system-dark";

  function choose(value: "light" | "dark" | "system") {
    document.documentElement.dataset.theme = value;
    window.dispatchEvent(new Event("themechange"));
    try {
      localStorage.setItem("directory-theme", value);
    } catch {
      // Keep the selection for this visit if storage is disabled.
    }
  }

  return (
    <div className="theme-controls" role="group" aria-label="Theme">
      <button
        type="button"
        className="shell-control theme-system"
        aria-label="Use system theme"
        aria-pressed={followsSystem}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          if (!followsSystem) choose("system");
        }}
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <rect x="2" y="3.5" width="20" height="14" rx="2.5" />
          <path d="M12 17.5V21M8 21h8" />
        </svg>
        <span className="theme-tooltip" aria-hidden="true">Use system theme</span>
      </button>
      <button type="button" role="switch" aria-label="Dark mode"
        aria-checked={dark} className="shell-control theme-switch"
        onClick={() => choose(dark ? "light" : "dark")}>
        <span className="theme-track" aria-hidden="true">
          <span className="theme-thumb">
            <svg viewBox="0 0 24 24" className="theme-sun" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="4" fill="currentColor" />
              <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
            </svg>
            <svg viewBox="0 0 24 24" className="theme-moon" fill="currentColor">
              <path d="M20.7 14.1A9 9 0 0 1 9.9 3.3a9 9 0 1 0 10.8 10.8Z" />
            </svg>
          </span>
        </span>
      </button>
    </div>
  );
}

const primaryLinks = [
  { href: "/", label: "Home" },
  { href: "/users", label: "Users" },
  { href: "/companies", label: "Companies" },
  { href: "/saved", label: "Saved Lists" },
  { href: "/about", label: "About" },
] as const;

function isActivePath(pathname: string, href: string) {
  return href === "/companies"
    ? pathname === href || pathname.startsWith(`${href}/`)
    : pathname === href;
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return primaryLinks.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      aria-current={isActivePath(pathname, href) ? "page" : undefined}
      className="shell-control"
      onNavigate={onNavigate}
    >
      {label}
    </Link>
  ));
}

export function PrimaryNav() {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const desktopNav = useRef<HTMLElement>(null);
  const mobileNav = useRef<HTMLElement>(null);
  const hiddenFocus = useRef<HTMLElement | null>(null);
  const isOpen = openPath === pathname;

  if (openPath !== null && !isOpen) {
    setOpenPath(null);
  }

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");

    function closeOnResize(event: MediaQueryListEvent) {
      const focused = document.activeElement === document.body && hiddenFocus.current
        ? hiddenFocus.current
        : document.activeElement;
      hiddenFocus.current = null;

      if (event.matches) {
        if (focused === toggle.current || mobileNav.current?.contains(focused)) {
          const destination = desktopNav.current?.querySelector<HTMLElement>('[aria-current="page"]');
          destination?.focus({ preventScroll: true });
        }
      } else if (desktopNav.current?.contains(focused)) {
        toggle.current?.focus({ preventScroll: true });
      }

      setOpenPath(null);
    }

    desktop.addEventListener("change", closeOnResize);
    return () => desktop.removeEventListener("change", closeOnResize);
  }, []);

  // The browser may blur a hidden control before the media query change fires.
  function rememberHiddenFocus(event: React.FocusEvent<HTMLElement>) {
    hiddenFocus.current = !event.relatedTarget && !event.currentTarget.getClientRects().length
      ? event.target
      : null;
  }

  function closeAndFocusToggle() {
    toggle.current?.focus({ preventScroll: true });
    setOpenPath(null);
  }

  return (
    <>
      <nav ref={desktopNav} aria-label="Primary" className="shell-nav desktop-nav" onBlur={rememberHiddenFocus}>
        <NavLinks pathname={pathname} />
        <ThemeSwitch />
      </nav>
      <div
        className="mobile-nav"
        onBlur={(event) => {
          rememberHiddenFocus(event);
          if (isOpen && !event.currentTarget.contains(event.relatedTarget)) setOpenPath(null);
        }}
        onKeyDown={(event) => {
          if (isOpen && event.key === "Escape") {
            event.preventDefault();
            closeAndFocusToggle();
          }
        }}
      >
        <button
          ref={toggle}
          type="button"
          className="shell-control nav-toggle"
          aria-label="Menu"
          aria-expanded={isOpen}
          aria-controls="mobile-primary-nav"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            setOpenPath(isOpen ? null : pathname);
          }}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
            {isOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
          <span>Menu</span>
        </button>
        <nav
          ref={mobileNav}
          id="mobile-primary-nav"
          aria-label="Primary"
          className="shell-nav mobile-panel"
          inert={!isOpen}
        >
          <NavLinks pathname={pathname} onNavigate={closeAndFocusToggle} />
          <ThemeSwitch />
        </nav>
      </div>
    </>
  );
}

export function FooterNav() {
  return (
    <nav aria-label="Footer" className="shell-nav">
      <NavLinks pathname={usePathname()} />
    </nav>
  );
}
