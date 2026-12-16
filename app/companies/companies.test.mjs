import assert from "node:assert/strict";
import test from "node:test";
import { companyHref, groupCompanies } from "./companies.ts";
import { results } from "../users/query.ts";

function user(id, company, department = "") {
  return { id, name: `User ${id}`, company, department };
}

test("company names, order and links survive reordered and replaced employees", () => {
  const users = [
    user(1, "zen inc"),
    user(2, "  Zen\t Inc "),
    user(3, "ZEN  INC"),
    user(4, "Acme"),
  ];
  const companies = groupCompanies(users);
  assert.deepEqual(companies.map(c => c.name), ["Acme", "ZEN INC"]);
  assert.deepEqual(groupCompanies(users.toReversed()), companies);
  assert.equal(companies[1].employeeCount, 3);
  const [replacement] = groupCompanies([user(99, "zen   INC", "Design")]);
  assert.equal(replacement.key, companies[1].key);
  for (const { company } of users.slice(0, 3)) {
    assert.equal(companyHref(company), `/companies/${replacement.key}`);
  }
});

test("sigma and sharp s variants share company membership and links", () => {
  for (const names of [["ΟΣ", "οσ", "ος"], ["Straße", "STRASSE", "STRAẞE"]]) {
    const companies = groupCompanies(names.map((name, i) => user(i + 1, name)));
    assert.equal(companies.length, 1);
    assert.equal(companies[0].employeeCount, names.length);
    for (const name of names) {
      assert.equal(companyHref(name), "/companies/" + companies[0].key);
    }
  }
});

test("Users can find everyone by any equivalent company spelling", () => {
  const users = ["ΟΣ Labs", "ΟΣ Labs", "Other"].map((name, i) => ({ ...user(i + 1, name), email: "" }));
  for (const search of ["οσ", "ος   labs", "ΟΣ LABS"]) {
    const matches = results(users, { search, sort: "name", order: "asc", page: 1 });
    assert.deepEqual(matches.visible.map(person => person.id), [1, 2]);
  }
});

test("company links fold equivalent spellings and preserve dotless i", () => {
  assert.equal(companyHref("  I+B_2\t Labs-7 "), companyHref("i+b_2 labs-7"));
  assert.equal(companyHref("Straße"), companyHref("strasse"));
  assert.equal(companyHref("ſtudio"), companyHref("Studio"));
  assert.equal(companyHref("oﬃce"), companyHref("OFFICE"));
  assert.notEqual(companyHref("ı"), companyHref("i"));
});

test("punctuation and Unicode give distinct single-segment keys together and apart", () => {
  const names = [
    "A+B", "A-B", "A_002bB", "A B", "A/B", "A%2FB", "..", ".", "?#%\\",
    "École", "Ecole", "東京", "🪴", "🪵", "شركة",
  ];
  const together = groupCompanies(names.map((name, i) => user(i + 1, name)));
  assert.equal(new Set(together.map(c => c.key)).size, names.length);
  for (const name of names) {
    const [alone] = groupCompanies([user(100, name)]);
    assert.equal(together.find(c => c.name === name).key, alone.key);
    const url = new URL(companyHref(name), "https://example.org");
    assert.deepEqual(url.pathname.split("/"), ["", "companies", alone.key]);
    assert.equal(url.search + url.hash, "");
  }
  assert.equal(companyHref("École"), companyHref("école"));
});

test("departments belong to their companies and only known groups count", () => {
  const [a, b] = groupCompanies([
    user(1, "A", "Sales"), user(2, "B", "Sales"), user(3, "A", " Sales "),
    user(4, "A"), user(5, "A", "Design"), user(6, "  ", "Sales"),
  ]);
  assert.equal(a.employeeCount, 4);
  assert.equal(a.departmentCount, 2);
  assert.deepEqual(a.groups.map(g => [g.name, g.employees.map(u => u.id)]), [
    ["Design", [5]], ["Sales", [1, 3]], [null, [4]],
  ]);
  assert.equal(b.employeeCount, 1);
  assert.equal(b.departmentCount, 1);
  assert.equal(b.groups[0].employees[0].id, 2);
});

test("missing companies are omitted and all-Unassigned companies remain visible", () => {
  assert.equal(companyHref("  \n"), null);
  assert.deepEqual(groupCompanies([user(1, "")]), []);
  const companies = groupCompanies([user(1, ""), user(2, "A"), user(3, "A", "  ")]);
  assert.equal(companies.length, 1);
  const [a] = companies;
  assert.equal(a.departmentCount, 0);
  assert.equal(a.employeeCount, 2);
  assert.deepEqual(a.groups.map(g => g.name), [null]);
});
