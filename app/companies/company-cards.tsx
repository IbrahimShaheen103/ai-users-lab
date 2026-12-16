import Link from "next/link";
import type { Company } from "./companies";
import { CompanyCounts } from "./company-counts";

export function CompanyCards({ companies }: { companies: readonly Company[] }) {
  return (
    <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {companies.map(company => (
        <li key={company.key}>
          <Link
            href={`/companies/${company.key}`}
            className="flex h-full flex-col justify-between gap-2 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 text-sm shadow-sm hover:border-[var(--shell-accent)] hover:bg-[var(--shell-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shell-accent)]"
          >
            <h2 className="flex justify-between gap-3 text-lg font-semibold wrap-anywhere text-[var(--shell-accent)]">
              {company.name}
              <span aria-hidden="true">→</span>
            </h2>
            <CompanyCounts company={company} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
