"use client";

import Image from "next/image";
import { ProfileLink } from "./profile-link";
import { useState } from "react";
import type { User } from "./get-users";
import styles from "./directory.module.css";

export function Portrait({ user }: { user: User }) {
  const [failed, setFailed] = useState(false);
  const initials = user.name.split(" ").map(part => part[0]).join("").slice(0, 2);
  return user.image && !failed ? (
    <Image src={user.image} unoptimized width={64} height={64} className={styles.portrait}
      alt="" onError={() => setFailed(true)} />
  ) : (
    <span aria-hidden="true" className={styles.portrait}>{initials || "?"}</span>
  );
}

function CopyEmail({ email }: { email: string }) {
  const [message, setMessage] = useState("");
  async function copy() {
    setMessage("");
    try {
      await navigator.clipboard.writeText(email);
      setMessage("Email copied");
    } catch {
      setMessage("Copy failed. Select the email address to copy it manually.");
    }
  }
  return (
    <div>
      <button type="button" onClick={copy}>Copy email</button>
      <p role="status">{message}</p>
    </div>
  );
}

export function UserDetails({ user }: { user: User }) {
  const fields = [
    ["Job title", user.title],
    ["Department", user.department],
    ["City", user.city],
    ["Country", user.country],
  ];
  return (
    <div className={styles.details}>
      <Portrait user={user} />
      <dl>
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "Not available"}</dd>
          </div>
        ))}
        <div>
          <dt>Phone</dt>
          <dd>{user.phone
            ? <a href={`tel:${user.phone.replace(/[^+0-9]/g, "")}`}>{user.phone}</a>
            : "Not available"}</dd>
        </div>
      </dl>
      {user.email && <CopyEmail email={user.email} />}
      <ProfileLink className="shell-control col-span-full justify-center border text-center" id={user.id}>
        View full profile
        <span className="sr-only"> for {user.name || "User"} (ID {user.id})</span>
      </ProfileLink>
    </div>
  );
}
