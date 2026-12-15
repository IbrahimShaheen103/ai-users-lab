"use client";

import { useEffect, useState } from "react";
import styles from "./directory.module.css";

export function LoadingUsers({ retry = false }: { retry?: boolean }) {
  // The streamed Suspense fallback can disappear without ever hydrating.
  const [announce, setAnnounce] = useState(!retry);
  useEffect(() => {
    if (!retry) return;
    // Let assistive technology register the live region before changing its text.
    const frame = requestAnimationFrame(() => setAnnounce(true));
    return () => cancelAnimationFrame(frame);
  }, [retry]);
  return (
    <div className={styles.directory}>
      <p role="status">{announce && "Loading users…"}</p>
      {!announce && <p aria-hidden="true">Loading users…</p>}
      <div aria-hidden="true" className={styles.placeholders}>
        {Array.from({ length: 5 }, (_, index) => <div key={index} />)}
      </div>
    </div>
  );
}
