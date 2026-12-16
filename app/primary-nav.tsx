"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

function subscribeTheme(update: () => void) {
  window.addEventListener("themechange", update);
  return () => window.removeEventListener("themechange", update);
}

function ThemeSelect() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.dataset.theme || "system",
    () => "system",
  );
  return (
    <select
      aria-label="Theme"
      className="shell-control theme-select"
      value={theme}
      onChange={({ target }) => {
        document.documentElement.dataset.theme = target.value;
        window.dispatchEvent(new Event("themechange"));
        try {
          localStorage.setItem("directory-theme", target.value);
        } catch {
          // Keep the selection for this visit if storage is disabled.
        }
      }}
    >
      <option value="system">System</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  );
}

const primaryLinks = [
  { href: "/", label: "Home" },
  { href: "/users", label: "Users" },
  { href: "/companies", label: "Companies" },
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
        <ThemeSelect />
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
          <ThemeSelect />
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
