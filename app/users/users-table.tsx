"use client";

import { useState } from "react";
import type { User } from "./get-users";
import { UserDetails } from "./user-details";
import styles from "./directory.module.css";

type UsersTableProps = {
  users: readonly User[];
};

export function UsersTable({ users }: UsersTableProps) {
  const [expanded, setExpanded] = useState<number[]>([]);
  function toggle(id: number) {
    setExpanded(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
  }

  return (
    <table className={styles.table} aria-labelledby="users-heading">
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Email</th>
          <th scope="col">Company</th>
          <th scope="col"><span className="sr-only">Details</span></th>
        </tr>
      </thead>
      {users.map(user => {
        const open = expanded.includes(user.id);
        return (
          <tbody key={user.id}>
            <tr>
              <th scope="row">{user.name || "Not available"}</th>
              <td>{user.email ? <a href={`mailto:${user.email}`}>{user.email}</a> : "Not available"}</td>
              <td>{user.company || "Not available"}</td>
              <td>
                <button aria-expanded={open} type="button" onClick={() => toggle(user.id)}>
                  {open ? "Hide details" : "Show details"}
                  <span className="sr-only"> for {user.name || user.email}</span>
                </button>
              </td>
            </tr>
            {open && (
              <tr>
                <td colSpan={4} className={styles.detailCell}><UserDetails user={user} /></td>
              </tr>
            )}
          </tbody>
        );
      })}
    </table>
  );
}
