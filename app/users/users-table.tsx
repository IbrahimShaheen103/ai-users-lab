"use client";

import { fields, type Field, type Query } from "./query";
import type { User } from "./get-users";
import { Favorite, Memberships } from "../saved/controls";
import { UserDetails } from "./user-details";
import styles from "./directory.module.css";
import Link from "next/link";
import { companyHref } from "../companies/companies";

type UsersTableProps = {
  users: readonly User[];
  sort: Field;
  order: Query["order"];
  onSort: (field: Field) => void;
  expanded: number[];
  toggle: (id: number) => void;
};

export function UsersTable({ users, sort, order, onSort, expanded, toggle }: UsersTableProps) {
  return (
    <table className={styles.table} aria-labelledby="users-heading">
      <thead>
        <tr>
          {fields.map(field => (
            <th key={field} scope="col"
              aria-sort={sort !== field ? undefined : order === "asc" ? "ascending" : "descending"}>
              <button type="button" onClick={() => onSort(field)} data-sort={field}>
                {field[0].toUpperCase() + field.slice(1)}
                <span aria-hidden="true">{sort !== field ? " ↕" : order === "asc" ? " ↑" : " ↓"}</span>
              </button>
            </th>
          ))}
          <th scope="col"><span className="sr-only">Details</span></th>
        </tr>
      </thead>
      {users.map(user => {
        const open = expanded.includes(user.id);
        const href = companyHref(user.company);
        return (
          <tbody key={user.id}>
            <tr>
              <th scope="row">{user.name || "Not available"}</th>
              <td>{user.email ? <a href={`mailto:${user.email}`}>{user.email}</a> : "Not available"}</td>
              <td>{href
                ? <Link href={href}>{user.company}</Link>
                : user.company || "Not available"}</td>
              <td>
                <Favorite id={user.id} name={user.name} />
                <button aria-expanded={open} type="button" onClick={() => toggle(user.id)}>
                  {open ? "Hide details" : "Show details"}
                  <span className="sr-only"> for {user.name || user.email}</span>
                </button>
              </td>
            </tr>
            {open && (
              <tr onKeyDown={event => {
                if (event.key !== "Escape") return;
                event.preventDefault();
                const group = event.currentTarget.closest("tbody");
                group?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus();
                toggle(user.id);
              }}>
                <td colSpan={4} className={styles.detailCell}>
                  <UserDetails user={user} />
                  <div className="mt-5"><Memberships id={user.id} name={user.name} /></div>
                </td>
              </tr>
            )}
          </tbody>
        );
      })}
    </table>
  );
}
