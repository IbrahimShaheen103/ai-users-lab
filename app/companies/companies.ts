import type { User } from "../users/get-users";

export type Company = {
  key: string;
  name: string;
  employeeCount: number;
  departmentCount: number;
  groups: { name: string | null; employees: User[] }[];
};

function cleanName(name: string) {
  return name.trim().replace(/\s+/g, " ");
}

function companyKey(name: string) {
  // Escape each non-plain UTF-16 unit, including "_" itself, as four hex digits.
  return cleanName(name).toLowerCase().replace(/[^a-z0-9-]/g, unit =>
    "_" + unit.charCodeAt(0).toString(16).padStart(4, "0")
  );
}

export function companyHref(name: string) {
  const key = companyKey(name);
  return key ? `/companies/${key}` : null;
}

function groupUsers(users: readonly User[], keyFor: (user: User) => string) {
  const groups = new Map<string, User[]>();
  for (const user of users) {
    const key = keyFor(user);
    const group = groups.get(key);
    if (group) group.push(user);
    else groups.set(key, [user]);
  }
  return groups;
}

export function groupCompanies(users: readonly User[]): Company[] {
  const companies: Company[] = [];
  for (const [key, members] of groupUsers(users, user => companyKey(user.company))) {
    if (!key) continue;
    const departments = groupUsers(members, user => user.department.trim());
    const groups = Array.from(departments, ([name, employees]) => ({
      name: name || null,
      employees: employees.sort((a, b) => a.name.localeCompare(b.name, "en") || a.id - b.id),
    }));
    groups.sort((a, b) => !a.name ? 1 : !b.name ? -1 : a.name.localeCompare(b.name, "en"));
    companies.push({
      key,
      name: members.map(user => cleanName(user.company)).sort()[0],
      employeeCount: members.length,
      departmentCount: departments.size - (departments.has("") ? 1 : 0),
      groups,
    });
  }
  return companies.sort((a, b) => a.name.localeCompare(b.name, "en") || a.key.localeCompare(b.key, "en"));
}
