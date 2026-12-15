"use client";

import { useRef, useState } from "react";
import type { Directory } from "./get-users";
import { fields, results, type Field, type Query } from "./query";
import { UsersTable } from "./users-table";
import styles from "./directory.module.css";

export function DirectoryView({ users, excluded }: Directory) {
  const [query, change] = useState<Query>({ search: "", sort: "name", order: "asc", page: 1 });
  const [expanded, setExpanded] = useState<number[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { search, sort, order } = query;
  const { count, page, pages, visible } = results(users, query);

  function toggle(id: number) {
    setExpanded(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
  }

  function sortBy(field: Field) {
    change({ ...query, sort: field, order: field === sort && order === "asc" ? "desc" : "asc", page: 1 });
  }

  function goTo(next: number) {
    change({ ...query, page: next });
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div className={styles.directory}>
      <div className={styles.tools}>
        <input ref={input} type="search" aria-label="Search users"
          placeholder="Search by name, email or company" value={search}
          onChange={e => change({ ...query, search: e.target.value, page: 1 })} />
        {search && <button type="button" onClick={() => {
          change({ ...query, search: "", page: 1 });
          input.current?.focus();
        }}>Clear search</button>}
        <div className={styles.sorting}>
          <select aria-label="Sort by" value={sort} onChange={e => sortBy(e.target.value as Field)}>
            {fields.map(field => <option key={field} value={field}>Sort by {field}</option>)}
          </select>
          <button type="button" onClick={() => sortBy(sort)}>
            {order === "asc" ? "Ascending ↑" : "Descending ↓"}
          </button>
        </div>
      </div>
      <h2 ref={heading} tabIndex={-1} className={styles.count}>
        <span role="status">Showing {count} of {users.length} users</span>
      </h2>
      {excluded > 0 && <p role="status">{excluded} records unavailable</p>}
      {count ? (
        <UsersTable users={visible} sort={sort} order={order} onSort={sortBy}
          expanded={expanded} toggle={toggle} />
      ) : <p>No users match your search</p>}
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
