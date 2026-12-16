"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { companyQueryHref, readCompanyQuery } from "./company-query";

export function CompanyListLink({ href = "/companies" }: { href?: string }) {
  return (
    <Link href={href} className="shell-control -ml-3 mb-3 gap-2 text-[var(--shell-accent)]">
      <span aria-hidden="true">←</span> Back to Companies
    </Link>
  );
}

export function CompanyListLinkWithQuery() {
  const params = useSearchParams();
  return <CompanyListLink href={companyQueryHref(readCompanyQuery(params))} />;
}
