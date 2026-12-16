import type { User } from "../../users/get-users";
import { Portrait } from "../../users/user-details";
import styles from "./org-chart.module.css";

export function EmployeeNode({ employee }: { employee: User }) {
  return (
    <div className={styles.employee}>
      <Portrait user={employee} />
      <div className="min-w-0">
        <p className="font-semibold">{employee.name || "Not available"}</p>
        <p className="mt-0.5 text-sm">{employee.title || "Job title unavailable"}</p>
      </div>
    </div>
  );
}
