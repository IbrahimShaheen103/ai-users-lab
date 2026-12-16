import assert from "node:assert/strict";
import test from "node:test";
import { companyQueryHref, companyResults, readCompanyQuery } from "./company-query.ts";

const query = (search = "") => readCompanyQuery(new URLSearchParams(search));
const company = (name, employeeCount = 1, key = name.toLowerCase()) => ({
  key, name, employeeCount, departmentCount: 1,
});

test("company searches filter the full collection before paginating", () => {
  const companies = Array.from({ length: 25 }, (_, index) => company(`Company ${String(index + 1).padStart(2, "0")}`));
  const secondPage = companyResults(companies, query("page=2"));
  assert.equal(secondPage.count, 25);
  assert.equal(secondPage.pages, 3);
  assert.equal(secondPage.visible.length, 12);
  assert.equal(secondPage.visible[0].name, "Company 13");

  const filtered = companyResults(companies, query("search=++COMPANY+++25++&page=2"));
  assert.equal(filtered.count, 1);
  assert.equal(filtered.page, 1);
  assert.deepEqual(filtered.visible, [companies.at(-1)]);

  const noMatches = companyResults(companies, query("search=employees&page=3"));
  assert.equal(noMatches.count, 0);
  assert.equal(noMatches.pages, 0);
  assert.equal(noMatches.page, 1);
  assert.deepEqual(noMatches.visible, []);
});

test("search folds sigma, sharp s and whitespace in both names and queries", () => {
  for (const [name, search] of [
    ["ΟΣ\t  Straße Labs", "  οσ   STRASSE "],
    ["οσ STRASSE Labs", "ος\tStraße"],
    ["ος STRAẞE Labs", "ΟΣ STRASSE"],
  ]) {
    const item = company(name);
    assert.deepEqual(companyResults([item], query({ search })).visible, [item]);
  }
});

test("search distinguishes dotless i and preserves punctuation", () => {
  const companies = [company("I+B"), company("ı+B"), company("I-B")];
  const matches = search => companyResults(companies, query({ search })).visible;
  assert.deepEqual(matches("i+b"), [companies[0]]);
  assert.deepEqual(matches("ı+b"), [companies[1]]);
});

test("both employee sort directions break ties by name, then key", () => {
  const companies = [company("Zeta", 4), company("Acme", 4, "c"), company("Beta", 1), company("Acme", 4, "a")];
  const sortedKeys = search => companyResults(companies, query(search)).visible.map(item => item.key);
  assert.deepEqual(sortedKeys(""), ["a", "c", "beta", "zeta"]);
  assert.deepEqual(sortedKeys("order=desc"), ["zeta", "beta", "a", "c"]);
  assert.deepEqual(sortedKeys("sort=employees&order=desc"), ["a", "c", "zeta", "beta"]);
  assert.deepEqual(sortedKeys("sort=employees"), ["beta", "a", "c", "zeta"]);
});

test("invalid pages use the first page and oversized pages clamp to the last", () => {
  const companies = Array.from({ length: 13 }, (_, index) => company(`Company ${index}`));
  for (const page of ["", "garbage", "0", "-1", "1.5", "1e3"]) {
    assert.equal(companyResults(companies, query(`page=${page}`)).page, 1);
  }
  const clamped = companyResults(companies, query("page=999999999999999999999999999999"));
  assert.equal(clamped.page, 2);
  assert.equal(clamped.visible.length, 1);
});

test("detail and return links carry only recognized list parameters", () => {
  const state = query("search=A%26B&sort=employees&order=desc&page=3&view=org&next=external");
  const search = "search=A%26B&sort=employees&order=desc&page=3";
  assert.equal(companyQueryHref(state, "/companies/a_0026b"), `/companies/a_0026b?${search}`);
  assert.equal(companyQueryHref(state), `/companies?${search}`);
  assert.equal(companyQueryHref(query("sort=invalid&order=invalid&page=invalid&view=org")), "/companies");
});
