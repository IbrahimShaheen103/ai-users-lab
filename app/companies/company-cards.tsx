import Link from "next/link";
import { CompanyCounts } from "./company-counts";
import { companyQueryHref, type CompanyQuery, type CompanySummary } from "./company-query";

export function CompanyCards({ companies, query }: {
  companies: readonly CompanySummary[];
  query: CompanyQuery;
}) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {companies.map(company => (
        <li key={company.key}>
          <Link
            href={companyQueryHref(query, `/companies/${company.key}`)}
            prefetch={false}
            className="flex h-full flex-col justify-between gap-2 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5 text-sm shadow-sm hover:border-[var(--shell-accent)] hover:bg-[var(--shell-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shell-accent)]"
          >
            <h2 className="flex justify-between gap-3 text-lg font-semibold wrap-anywhere text-[var(--shell-accent)]">
              {company.name}
              <span aria-hidden="true" className="shrink-0">→</span>
            </h2>
            <CompanyCounts company={company} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
