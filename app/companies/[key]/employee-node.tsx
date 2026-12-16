import type { User } from "../../users/get-users";
import { Portrait } from "../../users/user-details";
import profileStyles from "./employee-profile.module.css";
import styles from "./org-chart.module.css";

export function EmployeeNode({ employee, profileId, onSelect }: {
  employee: User;
  profileId?: string;
  onSelect: (button: HTMLButtonElement) => void;
}) {
  return (
    <button className={`${styles.employee} ${profileStyles.node}`} type="button"
      aria-haspopup="dialog" aria-expanded={Boolean(profileId)} aria-controls={profileId}
      onClick={event => onSelect(event.currentTarget)}>
      <Portrait user={employee} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{employee.name || "Name unavailable"}</span>
        <span className={`mt-0.5 block text-sm ${profileStyles.nodeTitle}`}>
          {employee.title || "Job title unavailable"}
        </span>
      </span>
      <svg className={profileStyles.chevron} aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"
        fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 4 4 4-4 4" />
      </svg>
    </button>
  );
}
