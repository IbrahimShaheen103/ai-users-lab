"use client";

import { useId, useState } from "react";
import type { Company } from "../companies";
import { EmployeeNode } from "./employee-node";
import styles from "./org-chart.module.css";

function Elbow() {
  return (
    <svg aria-hidden="true" className={styles.elbow}>
      <line x1="1" x2="1" y2="50%" />
      <line x1="1" x2="100%" y1="50%" y2="50%" />
    </svg>
  );
}

function Department({ group, expanded, toggle }: {
  group: Company["groups"][number];
  expanded: boolean;
  toggle: () => void;
}) {
  const listId = useId();
  return (
    <li>
      <svg aria-hidden="true" className={styles.fork}>
        <line x2="50%" />
        <line x1="50%" x2="50%" y2="100%" />
        <line x1="50%" x2="100%" />
      </svg>
      <h4 className={styles.row}>
        <Elbow />
        <button className={styles.department} type="button" aria-expanded={expanded}
          aria-controls={listId} onClick={toggle}>
          <span className="min-w-0 flex-1">{group.name ?? "Unassigned"}</span>
          <span className={styles.count}>
            {group.employees.length}
            <span className="sr-only">{group.employees.length === 1 ? " employee" : " employees"}</span>
          </span>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="m4 7 5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </h4>
      <ul id={listId} hidden={!expanded} className={styles.stack}>
        {group.employees.map(employee => (
          <li key={employee.id}>
            <div className={styles.row}>
              <Elbow />
              <EmployeeNode employee={employee} />
            </div>
          </li>
        ))}
      </ul>
    </li>
  );
}

export function CompanyRoster({ company }: { company: Company }) {
  const [collapsed, setCollapsed] = useState<(string | null)[]>([]);

  function toggle(name: string | null) {
    setCollapsed(names => names.includes(name)
      ? names.filter(item => item !== name)
      : [...names, name]);
  }

  return (
    <section className={styles.chart}>
      <div className={styles.toolbar}>
        <h2 id="chart-heading" className="mr-auto text-lg font-semibold">Org chart</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setCollapsed([])}>Expand all</button>
          <button type="button" onClick={() => setCollapsed(company.groups.map(group => group.name))}>
            Collapse all
          </button>
        </div>
      </div>
      <div className={styles.viewport} tabIndex={0} role="region" aria-labelledby="chart-heading">
        <div className={styles.tree}>
          <div className={styles.root}>
            <h3 className={styles.company}>
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
                <path d="M3 21h18M5 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17M16 10h4v11M9 21v-4h3v4M9 7h.5M12 7h.5M9 10h.5M12 10h.5M9 13h.5M12 13h.5" />
              </svg>
              <span>{company.name}</span>
            </h3>
          </div>
          <ul className={`${styles.stack} ${styles.departments}`}>
            {company.groups.map(group => (
              <Department key={group.name ?? ""} group={group}
                expanded={!collapsed.includes(group.name)}
                toggle={() => toggle(group.name)} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
