import { useEffect, useRef } from "react";
import type { User } from "../../users/get-users";
import { UserDetails } from "../../users/user-details";
import styles from "./employee-profile.module.css";

export function EmployeeProfile({ id, employee, companyName, onClose }: {
  id: string;
  employee: User;
  companyName: string;
  onClose: (restoreFocus?: boolean) => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const headingId = `${id}-heading`;

  useEffect(() => {
    closeButton.current?.focus({ preventScroll: true });
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        onClose();
      }
    }
    function handleFocus(event: FocusEvent) {
      const element = event.target;
      const dialog = panel.current;
      if (!(element instanceof HTMLElement) || !dialog || dialog.contains(element) ||
        !element.matches(":focus-visible")) return;

      const target = element.getBoundingClientRect();
      const overlay = dialog.getBoundingClientRect();
      if (target.left >= overlay.left && target.right <= overlay.right &&
        target.top >= overlay.top && target.bottom <= overlay.bottom &&
        dialog.contains(document.elementFromPoint(target.left + target.width / 2, target.top + target.height / 2))) {
        onClose(false);
      }
    }
    document.addEventListener("keydown", handleEscape);
    document.addEventListener("focusin", handleFocus);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("focusin", handleFocus);
    };
  }, [onClose]);

  return (
    <aside ref={panel} className={styles.panel} id={id} role="dialog" aria-labelledby={headingId}>
      <div className={styles.header}>
        <span>Employee profile</span>
        <button ref={closeButton} className={styles.close} type="button"
          aria-label="Close employee profile" onClick={() => onClose()}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"
            stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="m5 5 10 10m0-10L5 15" />
          </svg>
        </button>
      </div>
      <div className={styles.body}>
        <h3 id={headingId}>{employee.name || "Name unavailable"}</h3>
        <p>{companyName || "Company unavailable"}</p>
        <dl className={styles.email}>
          <div>
            <dt>Email</dt>
            <dd>{employee.email ? <a href={`mailto:${employee.email}`}>{employee.email}</a> : "Not available"}</dd>
          </div>
        </dl>
        <div className={styles.details}><UserDetails user={employee} /></div>
      </div>
    </aside>
  );
}
