import type { Metadata } from "next";
import { Suspense } from "react";
import { getUsers } from "../users/get-users";
import { groupCompanies } from "./companies";
import { CompanyList } from "./company-list";
import { CompanyLoadError } from "./company-load-error";
import LoadingCompanies from "./loading";

export const metadata: Metadata = { title: "Companies" };

export default async function Companies() {
  const directory = await getUsers();
  if (!directory) return <CompanyLoadError />;
  const companies = groupCompanies(directory.users).map(({ key, name, employeeCount, departmentCount }) => ({
    key, name, employeeCount, departmentCount,
  }));

  return (
    <>
      <h1>Companies</h1>
      {companies.length ? (
        <Suspense fallback={<LoadingCompanies />}>
          <CompanyList companies={companies} />
        </Suspense>
      ) : (
        <p role="status">No companies in the directory yet.</p>
      )}
    </>
  );
}
