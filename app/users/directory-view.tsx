"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoadingUsers } from "./loading-users";
import type { Directory } from "./get-users";
import { fields, type Field } from "./query";
import { useDirectoryQuery } from "./use-directory-query";
import { useDirectoryFocus } from "./use-directory-focus";
import { UsersTable } from "./users-table";
import { ProfileSource, useProfileReturn } from "./profile-link";
import styles from "./directory.module.css";

export function DirectoryView({ directory }: { directory: Directory | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { query, change, count, page, pages, visible } = useDirectoryQuery(directory);
  const [expanded, setExpanded] = useState<number[]>([]);
  useProfileReturn(visit => setExpanded(visit.expanded ?? []), directory?.users);
  const [previous, setPrevious] = useState(directory);
  if (directory !== previous) {
    setPrevious(directory);
    if (directory) {
      const surviving = new Set(directory.users.map(user => user.id));
      setExpanded(expanded.filter(id => surviving.has(id)));
    }
  }
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const message = useRef<HTMLParagraphElement>(null);
  const retrying = useRef(false);
  const { search, sort, order } = query;
  const focus = useDirectoryFocus(heading);

  function refresh() {
    retrying.current = true;
    startTransition(() => router.refresh());
  }

  useEffect(() => {
    if (pending || !retrying.current) return;
    retrying.current = false;
    (message.current ?? heading.current)?.focus();
  }, [pending, directory]);

  if (pending) return <LoadingUsers retry />;
  if (!directory?.users.length) {
    return (
      <div className={styles.directory}>
        <p tabIndex={-1} ref={message} role={directory ? "status" : "alert"} className={styles.count}>
          {directory ? "No users available yet" : "Couldn't load users"}
        </p>
        <button type="button" onClick={refresh}>{directory ? "Retry" : "Try again"}</button>
      </div>
    );
  }
  const { users, excluded } = directory;

  function toggle(id: number) {
    setExpanded(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
  }

  function sortBy(field: Field) {
    change({ ...query, sort: field, order: field === sort && order === "asc" ? "desc" : "asc", page: 1 }, true);
  }

  function goTo(next: number) {
    change({ ...query, page: next }, true);
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div className={styles.directory} {...focus}>
      <div className={styles.tools}>
        <input ref={input} type="search" aria-label="Search users"
          placeholder="Search by name, email or company" value={search}
          onChange={e => change({ ...query, search: e.target.value, page: 1 })} />
        {search && <button type="button" onClick={() => {
          change({ ...query, search: "", page: 1 });
          input.current?.focus();
        }}>Clear search</button>}
        <button type="button" onClick={refresh}>Refresh users</button>
        <div className={styles.sorting} data-sort-controls="">
          <select aria-label="Sort by" value={sort} onChange={e => sortBy(e.target.value as Field)}>
            {fields.map(field => <option key={field} value={field}>Sort by {field}</option>)}
          </select>
          <button type="button" onClick={() => sortBy(sort)}>
            {order === "asc" ? "Ascending ↑" : "Descending ↓"}
          </button>
        </div>
      </div>
      <h2 ref={heading} tabIndex={-1} className={styles.count} aria-live="polite" aria-atomic="true">
        Showing {count} of {users.length} users
      </h2>
      {excluded > 0 && <p role="status">{excluded} records unavailable</p>}
      {count ? (
        <ProfileSource value={() => ({ expanded })}>
          <UsersTable users={visible} sort={sort} order={order} onSort={sortBy}
            expanded={expanded} toggle={toggle} />
        </ProfileSource>
      ) : <p tabIndex={-1} ref={message}>No users match your search</p>}
      {pages > 0 && (
        <nav aria-label="Results pages" className={styles.pages}>
          <button disabled={page === 1} onClick={() => goTo(page - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          {Array.from({ length: pages }, (_, i) => i + 1).map(n => (
            <button key={n} aria-current={n === page ? "page" : undefined}
              aria-label={`Page ${n}`} onClick={() => goTo(n)}>{n}</button>
          ))}
          <button disabled={page === pages} onClick={() => goTo(page + 1)}>Next</button>
        </nav>
      )}
    </div>
  );
}
