import { useEffect, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { fields, results, type Query } from "./query";
import type { Directory } from "./get-users";

function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener("directorychange", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("directorychange", update);
  };
}

function readQuery(search: string): Query {
  const params = new URLSearchParams(search);
  const page = params.get("page") ?? "";
  return {
    search: params.get("search") ?? "",
    sort: fields.find(field => field === params.get("sort")) ?? "name",
    order: params.get("order") === "desc" ? "desc" : "asc",
    page: /^\d+$/.test(page) ? Math.min(Number(page), Number.MAX_SAFE_INTEGER) || 1 : 1,
  };
}

function change(query: Query, push = false) {
  const url = new URL(location.href);
  const params = url.searchParams;
  for (const [key, value] of Object.entries(query)) {
    if (value === "" || (key === "page" && value === 1)) params.delete(key);
    else params.set(key, String(value));
  }
  if (url.href === location.href) return;
  if (push) history.pushState(null, "", url);
  else history.replaceState(null, "", url);
  window.dispatchEvent(new Event("directorychange"));
}

export function useDirectoryQuery(directory: Directory | null) {
  const initial = useSearchParams();
  // Read native history synchronously so controlled typing never waits for a route transition.
  const search = useSyncExternalStore(subscribe, () => location.search, () => initial.toString());
  const query = readQuery(search);
  const result = results(directory?.users ?? [], query);
  const page = directory ? result.page : query.page;
  useEffect(() => {
    if (location.search === search) change({ ...readQuery(search), page });
  }, [search, page]);
  return { query: { ...query, page }, change, ...result };
}
