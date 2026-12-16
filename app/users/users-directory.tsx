import { getUsers } from "./get-users";
import { DirectoryView } from "./directory-view";
import { companyHref, groupCompanies } from "../companies/companies";

export async function UsersDirectory() {
  const directory = await getUsers();
  const companyNames = new Map<string, string>();
  for (const company of groupCompanies(directory?.users ?? [])) {
    const href = companyHref(company.name);
    if (href) companyNames.set(href, company.name);
  }
  const canonicalDirectory = directory && {
    ...directory,
    users: directory.users.map(user => ({
      ...user,
      company: companyNames.get(companyHref(user.company) ?? "") ?? user.company,
    })),
  };
  return <DirectoryView directory={canonicalDirectory} />;
}
