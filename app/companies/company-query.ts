import type { Company } from "./companies";
import { normalizeCompanyName } from "./company-name.mjs";

export type CompanySummary = Pick<Company, "key" | "name" | "employeeCount" | "departmentCount">;

export type CompanyQuery = {
  search: string;
  sort: "name" | "employees";
  order: "asc" | "desc";
  page: number;
};

const pageSize = 12;
export const companyQueryKeys = ["search", "sort", "order", "page"] as const;

export function readCompanyQuery(params: Pick<URLSearchParams, "get">): CompanyQuery {
  const page = params.get("page") ?? "";
  return {
    search: params.get("search") ?? "",
    sort: params.get("sort") === "employees" ? "employees" : "name",
    order: params.get("order") === "desc" ? "desc" : "asc",
    page: /^\d+$/.test(page) ? Math.min(Number(page), Number.MAX_SAFE_INTEGER) || 1 : 1,
  };
}

export function companyQueryParams(query: CompanyQuery) {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.sort !== "name") params.set("sort", query.sort);
  if (query.order !== "asc") params.set("order", query.order);
  if (query.page > 1) params.set("page", String(query.page));
  return params;
}

export function companyQueryHref(query: CompanyQuery, pathname = "/companies") {
  const search = companyQueryParams(query).toString();
  return search ? `${pathname}?${search}` : pathname;
}

export function companyResults(companies: readonly CompanySummary[], query: CompanyQuery) {
  const term = normalizeCompanyName(query.search);
  const matches = companies.filter(company => normalizeCompanyName(company.name).includes(term));
  const direction = query.order === "asc" ? 1 : -1;
  matches.sort((a, b) => {
    const byName = a.name.localeCompare(b.name, "en");
    const primary = query.sort === "name" ? byName : a.employeeCount - b.employeeCount;
    return direction * primary || byName || a.key.localeCompare(b.key, "en");
  });

  const pages = Math.ceil(matches.length / pageSize);
  const page = Math.min(query.page, pages || 1);
  const start = (page - 1) * pageSize;
  return {
    count: matches.length,
    pages,
    page,
    start,
    visible: matches.slice(start, start + pageSize),
  };
}
