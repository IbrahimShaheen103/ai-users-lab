import type { Metadata } from "next";
import { getUsers } from "../users/get-users";
import { groupCompanies } from "./companies";
import { CompanyCards } from "./company-cards";
import { CompanyLoadError } from "./company-load-error";

export const metadata: Metadata = { title: "Companies" };

export default async function Companies() {
  const directory = await getUsers();
  if (!directory) return <CompanyLoadError />;
  const companies = groupCompanies(directory.users);

  return (
    <>
      <h1>Companies</h1>
      {companies.length ? (
        <CompanyCards companies={companies} />
      ) : (
        <p role="status">No companies in the directory yet.</p>
      )}
    </>
  );
}
