import assert from "node:assert/strict";
import test from "node:test";
import { profileId, lookupProfile, colleagues, chartTarget } from "./profile.ts";
import { groupCompanies } from "../companies/companies.ts";

test("profile URLs accept only canonical positive safe IDs", () => {
  assert.equal(profileId("42"), 42);
  for (const value of ["", "0", "01", "-1", "2.5", "1e3", "abc", " 3", "9007199254740992"]) {
    assert.equal(profileId(value), undefined);
  }
});

test("lookup distinguishes same-name users, excluded IDs, empty and failed loads", () => {
  const users = [{ id: 2, name: "Alex" }, { id: 7, name: "Alex" }];
  const directory = { users, excluded: 2 };
  assert.equal(lookupProfile(directory, 7).user.id, 7);
  assert.equal(lookupProfile(directory, 3).status, "missing");
  assert.equal(lookupProfile({ users: [], excluded: 0 }, 7).status, "empty");
  assert.equal(lookupProfile(null, 7).status, "failed");
});

test("an unnamed user has the same identity in the heading and page title", () => {
  assert.equal(lookupProfile({ users: [{ id: 9, name: "" }] }, 9).name, "User 9");
});

test("colleagues prioritize a known department, then name and ID within the same company", () => {
  const user = { id: 1, name: "Alex", company: "Green River", department: "Sales" };
  const users = [user, ...["Alex", "Alex", "Bea", "Ada", "Zoe"].map((name, i) => ({
    ...user, id: i + 2, company: " green   RIVER ", name, department: i < 2 ? "Sales" : "",
  }))];
  for (const rows of [users, users.toReversed()]) {
    const [company] = groupCompanies(rows);
    assert.deepEqual(colleagues(company, user).map(p => p.id), [2, 3, 5, 4]);
    assert.deepEqual(colleagues(company, users[3]).map(p => p.id), [5, 1, 2, 3]);
  }
  assert.deepEqual(colleagues(groupCompanies([user])[0], user), []);
  assert.deepEqual(colleagues(undefined, user), []);
});

test("chart targets identify one member, including Unassigned, or report an invalid request", () => {
  const [company] = groupCompanies([{ id: 5, name: "Nia", company: "Labs", department: "" }]);
  assert.equal(chartTarget(company, undefined), undefined);
  assert.equal(chartTarget(company, "5"), 5);
  for (const value of ["6", "", "1.0", "05", ["5", "6"]]) {
    assert.equal(chartTarget(company, value), null);
  }
});
