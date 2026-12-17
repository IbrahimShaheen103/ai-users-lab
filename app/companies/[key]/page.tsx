import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getUsers } from "../../users/get-users";
import { groupCompanies } from "../companies";
import { CompanyCounts } from "../company-counts";
import { CompanyLoadError } from "../company-load-error";
import { CompanyRoster } from "./company-roster";
import { chartTarget } from "../../users/profile";

export const metadata: Metadata = { title: "Company" };

export default async function CompanyPage({ params, searchParams }: {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ employee?: string | string[] }>;
}) {
  const { key } = await params;
  const directory = await getUsers();
  if (!directory) return <CompanyLoadError />;
  const company = groupCompanies(directory.users).find(company => company.key === key);
  if (!company) notFound();
  const target = chartTarget(company, (await searchParams).employee);

  return (
    <>
      <h1>{company.name}</h1>
      <CompanyCounts company={company} />
      {target === null && <p role="status">Employee not found in this company. Showing the full chart.</p>}
      <CompanyRoster key={target ?? "all"} company={company} highlightedId={target ?? undefined} />
    </>
  );
}
