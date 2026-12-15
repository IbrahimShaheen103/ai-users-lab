import type { User } from "./get-users";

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
  const matches = users.filter(user =>
    fields.some(field => user[field].toLowerCase().includes(term))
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
