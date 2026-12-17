"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { profileOrigin, useProfileReturn } from "../profile-link";
import { profileUrl } from "../profile-navigation";

export function ProfileActions({ id }: { id: number }) {
  const [origin, setOrigin] = useState<string>();
  const [message, setMessage] = useState("");
  const [manual, setManual] = useState("");
  useProfileReturn(() => {});
  useEffect(() => {
    const label = profileOrigin(id);
    const frame = requestAnimationFrame(() => setOrigin(label));
    return () => cancelAnimationFrame(frame);
  }, [id]);

  async function copy() {
    const url = profileUrl(location.href, id);
    setMessage("");
    setManual("");
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Profile link copied");
    } catch {
      setMessage("Copy failed. Select the link to copy it manually.");
      setManual(url);
    }
  }

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-[var(--shell-accent)]">
      {origin
        ? <button className="shell-control cursor-pointer" onClick={() => history.back()}>{origin}</button>
        : <Link className="shell-control" href="/users">Back to Users</Link>}
      <button className="shell-control cursor-pointer border" onClick={copy}>Copy profile link</button>
      <p className="w-full text-sm empty:hidden" role="status">{message}</p>
      {manual && <input aria-label="Profile link" className="w-full rounded border p-2"
        value={manual} readOnly onFocus={event => event.target.select()} />}
    </div>
  );
}
