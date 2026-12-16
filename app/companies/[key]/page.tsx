import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getUsers } from "../../users/get-users";
import { groupCompanies } from "../companies";
import { CompanyCounts } from "../company-counts";
import { CompanyLoadError } from "../company-load-error";
import { CompanyRoster } from "./company-roster";

export const metadata: Metadata = { title: "Company" };

export default async function CompanyPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const directory = await getUsers();
  if (!directory) return <CompanyLoadError />;
  const company = groupCompanies(directory.users).find(company => company.key === key);
  if (!company) notFound();

  return (
    <>
      <h1>{company.name}</h1>
      <CompanyCounts company={company} />
      <CompanyRoster company={company} />
    </>
  );
}
