import type { Directory, User } from "./get-users";
import type { Company } from "../companies/companies";

export function colleagues(company: Company | undefined, user: User) {
  if (!company) return [];
  const sameTeam = (person: User) => Boolean(user.department && person.department === user.department);
  return company.groups.flatMap(group => group.employees)
    .filter(person => person.id !== user.id)
    .sort((a, b) => Number(sameTeam(b)) - Number(sameTeam(a))
      || a.name.localeCompare(b.name, "en") || a.id - b.id)
    .slice(0, 4);
}

export function profileId(value: string) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && String(id) === value ? id : undefined;
}

export function findEmployee(company: Company, id: number) {
  for (const group of company.groups) {
    const employee = group.employees.find(person => person.id === id);
    if (employee) return employee;
  }
}

export function chartTarget(company: Company, employee: string | string[] | undefined) {
  if (employee === undefined) return undefined;
  const id = typeof employee === "string" ? profileId(employee) : undefined;
  return id && findEmployee(company, id) ? id : null;
}

export function lookupProfile(directory: Directory | null, id: number) {
  if (!directory) return { status: "failed" } as const;
  if (!directory.users.length) return { status: "empty" } as const;
  const user = directory.users.find(person => person.id === id);
  if (!user) return { status: "missing" } as const;
  return { status: "found", user, name: user.name || `User ${id}`, users: directory.users } as const;
}
