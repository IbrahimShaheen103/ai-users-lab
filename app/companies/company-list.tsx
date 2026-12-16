"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { CompanyCards } from "./company-cards";
import {
  companyQueryKeys,
  companyQueryParams,
  companyResults,
  readCompanyQuery,
  type CompanyQuery,
  type CompanySummary,
} from "./company-query";

const sortOptions = [
  { sort: "name", order: "asc", label: "Name A–Z" },
  { sort: "name", order: "desc", label: "Name Z–A" },
  { sort: "employees", order: "desc", label: "Most employees" },
  { sort: "employees", order: "asc", label: "Fewest employees" },
] as const;

const inputClass = "h-11 w-full min-w-0 rounded-xl border border-[var(--shell-border)] bg-[var(--background)] px-3 font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shell-accent)]";
const buttonClass = "shell-control justify-center border border-[var(--shell-border)] bg-[var(--shell-surface)] text-[var(--shell-accent)] enabled:cursor-pointer disabled:opacity-50";

function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener("companieschange", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("companieschange", update);
  };
}

function writeCompanyQuery(query: CompanyQuery, method: "pushState" | "replaceState") {
  const url = new URL(window.location.href);
  for (const key of companyQueryKeys) url.searchParams.delete(key);
  for (const [key, value] of companyQueryParams(query)) url.searchParams.set(key, value);
  if (url.href === window.location.href) return;
  window.history[method](null, "", url);
  window.dispatchEvent(new Event("companieschange"));
}

export function CompanyList({ companies }: { companies: readonly CompanySummary[] }) {
  const initial = useSearchParams();
  // Native history changes synchronously, including before the Next.js transition commits.
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => initial.toString());
  const query = readCompanyQuery(new URLSearchParams(search));
  const { count, page, pages, start, visible } = companyResults(companies, query);
  const input = useRef<HTMLInputElement>(null);
  const resultSummary = useRef<HTMLParagraphElement>(null);
  const editing = useRef(false);

  useEffect(() => {
    if (window.location.search === search) {
      writeCompanyQuery({ ...readCompanyQuery(new URLSearchParams(search)), page }, "replaceState");
    }
  }, [search, page]);

  useEffect(() => {
    function endSearchEdit() { editing.current = false; }
    window.addEventListener("popstate", endSearchEdit);
    return () => window.removeEventListener("popstate", endSearchEdit);
  }, []);

  function searchFor(value: string) {
    writeCompanyQuery({ ...query, search: value, page: 1 }, editing.current ? "replaceState" : "pushState");
    editing.current = true;
  }

  function goTo(nextPage: number) {
    writeCompanyQuery({ ...query, page: nextPage }, "pushState");
    resultSummary.current?.focus({ preventScroll: true });
    resultSummary.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-4 sm:p-5">
        <div className="min-w-0 grow basis-64">
          <label htmlFor="company-search" className="mb-2 block text-sm font-semibold">Search companies</label>
          <div className="flex gap-2">
            <input
              ref={input}
              id="company-search"
              type="search"
              className={inputClass}
              placeholder="Company name"
              value={query.search}
              onChange={event => searchFor(event.target.value)}
              onBlur={() => { editing.current = false; }}
            />
            {query.search && (
              <button type="button" className={`${buttonClass} shrink-0`} onClick={() => {
                searchFor("");
                input.current?.focus();
              }}>
                Clear search
              </button>
            )}
          </div>
        </div>
        <label className="flex min-w-0 grow basis-48 flex-col gap-2 text-sm font-semibold sm:grow-0">
          Sort by
          <select
            className={`${inputClass} cursor-pointer`}
            value={`${query.sort}:${query.order}`}
            onChange={event => {
              const option = sortOptions.find(({ sort, order }) => `${sort}:${order}` === event.target.value);
              if (option) writeCompanyQuery({ ...query, sort: option.sort, order: option.order, page: 1 }, "pushState");
            }}
          >
            {sortOptions.map(({ sort, order, label }) => (
              <option key={`${sort}:${order}`} value={`${sort}:${order}`}>{label}</option>
            ))}
          </select>
        </label>
      </div>

      <p
        tabIndex={-1}
        ref={resultSummary}
        aria-live="polite"
        aria-atomic="true"
        className={count ? "text-sm font-medium tabular-nums" : "rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-5"}
      >
        {count ? (
          <>Showing {start + 1}–{start + visible.length} of {count} {count === 1 ? "company" : "companies"}</>
        ) : "No companies match your search."}
      </p>
      {count > 0 && <CompanyCards companies={visible} query={{ ...query, page }} />}
      {pages > 1 && (
        <nav aria-label="Company pages" className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button type="button" className={buttonClass} disabled={page === 1} onClick={() => goTo(page - 1)}>
            Previous
          </button>
          <span className="text-sm font-semibold tabular-nums">Page {page} of {pages}</span>
          <button type="button" className={buttonClass} disabled={page === pages} onClick={() => goTo(page + 1)}>
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
