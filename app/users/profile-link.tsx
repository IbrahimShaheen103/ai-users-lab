"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useEffectEvent, type ReactNode } from "react";
import { profilePath, returnVisit, type Visit } from "./profile-navigation";

type Snapshot = Pick<Visit, "expanded" | "chart">;
export const ProfileSource = createContext<() => Snapshot>(() => ({}));

// The destination entry does not exist yet at onNavigate. Only pass its back label
// across the transition. All restoration data stays on the originating entry.
let pending: { id: number; label: string } | undefined;

export function ProfileLink({ id, children, className }: {
  id: number;
  children: ReactNode;
  className: string;
}) {
  const snapshot = useContext(ProfileSource);
  function remember() {
    const visit: Visit = { url: location.href, top: window.scrollY, id, ...snapshot() };
    history.replaceState({ ...history.state, profileVisit: visit }, "");
    const label = visit.chart ? "Back to company chart" : visit.expanded ? "Back to Users" : "Back to previous profile";
    pending = { id, label };
  }
  return (
    <Link href={profilePath(id)} data-profile={id} className={className} onNavigate={remember}>
      {children}
    </Link>
  );
}

export function profileOrigin(id: number): string | undefined {
  if (pending?.id === id) {
    history.replaceState({ ...history.state, profileOrigin: pending }, "");
  }
  pending = undefined;
  const origin = history.state?.profileOrigin;
  return origin?.id === id ? origin.label : undefined;
}

export function useProfileReturn(restore: (visit: Visit) => void, users?: { id: number }[]) {
  const resume = useEffectEvent(() => {
    const visit = returnVisit(history.state?.profileVisit, location.href, users);
    if (visit) restore(visit);
    return visit;
  });
  useEffect(() => {
    const visit = resume();
    if (!visit) return;
    const frame = requestAnimationFrame(() => {
      const links = document.querySelectorAll<HTMLElement>(`[data-profile="${visit.id}"]`);
      const link = Array.from(links).find(item => item.getClientRects().length);
      if (link?.closest('[role="dialog"]')) link.scrollIntoView({ block: "nearest" });
      window.scrollTo(0, visit.top);
      link?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
}
