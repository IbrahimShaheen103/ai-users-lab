import type { User } from "./get-users";
import { normalizeCompanyName } from "../companies/company-name.mjs";

export const fields = ["name", "email", "company"] as const;
export type Field = typeof fields[number];
export type Query = {
  search: string;
  sort: Field;
  order: "asc" | "desc";
  page: number;
};

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

export function results(users: User[], query: Query) {
  const term = query.search.trim().toLowerCase();
  const companyTerm = normalizeCompanyName(query.search);
  const matches = users.filter(user =>
    user.name.toLowerCase().includes(term) ||
    user.email.toLowerCase().includes(term) ||
    normalizeCompanyName(user.company).includes(companyTerm)
  );
  const direction = query.order === "asc" ? 1 : -1;
  matches.sort((a, b) =>
    direction * collator.compare(a[query.sort], b[query.sort]) || a.id - b.id
  );
  const pageSize = 10;
  const pages = Math.ceil(matches.length / pageSize);
  const page = Math.min(query.page, pages || 1);
  return { count: matches.length, pages, page, visible: matches.slice((page - 1) * pageSize, page * pageSize) };
}
