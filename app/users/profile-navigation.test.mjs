import assert from "node:assert/strict";
import test from "node:test";
import { profileUrl, returnVisit } from "./profile-navigation.ts";

test("copied profile URLs omit all query parameters and fragments", () => {
  assert.equal(profileUrl("https://example.org/users/3?from=chart#focus", 3), "https://example.org/users/3");
});

test("restore only the matching history entry and surviving directory rows", () => {
  const url = "https://example.org/users?page=2";
  const visit = { url, id: 4, top: 300, expanded: [1, 4, 5] };
  assert.equal(returnVisit(null, url), undefined);
  assert.equal(returnVisit(visit, url + "0"), undefined);
  assert.equal(returnVisit(visit, url, [{ id: 1 }]), undefined);
  assert.deepEqual(returnVisit(visit, url, [{ id: 4 }, { id: 5 }]).expanded, [4, 5]);
});
