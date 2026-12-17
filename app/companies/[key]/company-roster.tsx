"use client";

import { useCallback, useId, useRef, useState } from "react";
import type { User } from "../../users/get-users";
import type { Company } from "../companies";
import { EmployeeNode } from "./employee-node";
import { EmployeeProfile } from "./employee-profile";
import { ChartViewport, type ViewportHandle } from "./chart-viewport";
import { ProfileSource, useProfileReturn } from "../../users/profile-link";
import styles from "./org-chart.module.css";

type ProfileReturnTarget = {
  employee: React.RefObject<HTMLButtonElement | null>;
  department: React.RefObject<HTMLButtonElement | null>;
};

function Elbow() {
  return (
    <svg aria-hidden="true" className={styles.elbow}>
      <line x1="1" x2="1" y2="50%" />
      <line x1="1" x2="100%" y1="50%" y2="50%" />
    </svg>
  );
}

function Department({ group, expanded, toggle, selectedId, highlightedId, profileId, onSelect, target }: {
  highlightedId?: number;
  group: Company["groups"][number];
  expanded: boolean;
  toggle: () => void;
  selectedId?: number;
  profileId: string;
  onSelect: (employee: User) => void;
  target: ProfileReturnTarget;
}) {
  const listId = useId();
  const active = group.employees.some(person => person.id === selectedId);

  return (
    <li>
      <svg aria-hidden="true" className={styles.fork}>
        <line x2="50%" />
        <line x1="50%" x2="50%" y2="100%" />
        <line x1="50%" x2="100%" />
      </svg>
      <h4 className={styles.row}>
        <Elbow />
        <button ref={active ? target.department : null} className={styles.department} type="button" aria-expanded={expanded}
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
              <EmployeeNode employee={employee} highlighted={employee.id === highlightedId}
                profileId={employee.id === selectedId ? profileId : undefined}
                selectedRef={target.employee} onSelect={() => onSelect(employee)} />
            </div>
          </li>
        ))}
      </ul>
    </li>
  );
}

function findEmployee(company: Company, id: number) {
  for (const group of company.groups) {
    const employee = group.employees.find(person => person.id === id);
    if (employee) return employee;
  }
}

export function CompanyRoster({ company, highlightedId }: { company: Company; highlightedId?: number }) {
  const [collapsed, setCollapsed] = useState<(string | null)[]>([]);
  const [selectedId, setSelectedId] = useState<number>();
  const profileId = useId();
  const employee = useRef<HTMLButtonElement>(null);
  const department = useRef<HTMLButtonElement>(null);
  const selected = selectedId === undefined ? undefined : findEmployee(company, selectedId);
  const viewport = useRef<ViewportHandle>(null);
  useProfileReturn(visit => {
    if (!visit.chart) return;
    setCollapsed(visit.chart.collapsed);
    viewport.current?.restore(visit.chart.view);
    setSelectedId(findEmployee(company, visit.id)?.id);
  });

  const closeProfile = useCallback((restoreFocus = true) => {
    setSelectedId(undefined);
    if (!restoreFocus) return;
    const focusTarget = employee.current?.getClientRects().length ? employee.current : department.current;
    focusTarget?.focus({ preventScroll: true });
    focusTarget?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, []);

  function selectEmployee(employee: User) {
    if (employee.id === selectedId) {
      closeProfile();
      return;
    }
    setSelectedId(employee.id);
  }

  function toggle(name: string | null) {
    setCollapsed(names => names.includes(name)
      ? names.filter(item => item !== name)
      : [...names, name]);
  }

  return (
    <section className={styles.chart}>
      <ChartViewport ref={viewport} controls={
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setCollapsed([])}>Expand all</button>
          <button type="button" onClick={() => setCollapsed(company.groups.map(group => group.name))}>
            Collapse all
          </button>
        </div>
      }>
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
            <Department key={group.name ?? ""} group={group} highlightedId={highlightedId}
              target={{ employee, department }}
              expanded={!collapsed.includes(group.name)}
              toggle={() => toggle(group.name)} selectedId={selectedId} profileId={profileId}
              onSelect={selectEmployee} />
          ))}
        </ul>
      </ChartViewport>
      {selected && (
        <ProfileSource value={() => {
          const view = viewport.current?.currentView();
          return view ? { chart: { collapsed, view } } : {};
        }}>
          <EmployeeProfile key={selected.id} id={profileId} employee={selected}
            companyName={company.name} onClose={closeProfile} />
        </ProfileSource>
      )}
    </section>
  );
}
