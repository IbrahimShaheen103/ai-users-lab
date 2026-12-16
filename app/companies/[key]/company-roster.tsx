import type { Company } from "../companies";

export function CompanyRoster({ company }: { company: Company }) {
  return (
    <div className="mt-6 grid items-start gap-4 wrap-anywhere sm:grid-cols-2 lg:grid-cols-3">
      {company.groups.map(({ name, employees }) => (
        <section
          key={name ?? ""}
          className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] px-5 shadow-sm"
        >
          <h2 className="py-3 text-lg font-semibold text-[var(--shell-accent)]">
            {name ?? "Unassigned"}
          </h2>
          <ul className="divide-y divide-[var(--shell-border)] border-t border-[var(--shell-border)]">
            {employees.map(employee => (
              <li key={employee.id} className="py-3">{employee.name || "Not available"}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
