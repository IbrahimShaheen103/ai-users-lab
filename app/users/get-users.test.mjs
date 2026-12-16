import assert from "node:assert/strict";
import test from "node:test";
import { getUsers } from "./get-users.ts";

function respondWith(t, users) {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ users, total: users.length, skip: 0 })
  );
}

test("directory returns only approved profile fields from a full user record", async t => {
  respondWith(t, [{
    id: 7, firstName: "Ada", lastName: "Lee",
    email: "ada@example.org", phone: "+1 555 0100",
    image: "https://dummyjson.com/icon/ada",
    company: { name: "Labs", title: "Engineer", department: "Product" },
    address: { city: "Salem", state: " Oregon ", country: "USA", postalCode: "97301" },
    university: " Example University ",
    password: "private", bank: { cardNumber: "private" }, ssn: "private", ein: "private",
  }]);

  assert.deepEqual(await getUsers(), {
    users: [{
      id: 7, name: "Ada Lee", email: "ada@example.org", phone: "+1 555 0100",
      image: "https://dummyjson.com/icon/ada",
      company: "Labs", title: "Engineer", department: "Product",
      city: "Salem", state: "Oregon", country: "USA", university: "Example University",
    }],
    excluded: 0,
  });
});

test("missing or malformed state and university leave the user available", async t => {
  respondWith(t, [
    { id: 1 },
    { id: 2, address: { state: 42 }, university: ["College"] },
    { id: 3, address: null, university: "  " },
  ]);

  const directory = await getUsers();
  assert.equal(directory.excluded, 0);
  assert.deepEqual(directory.users.map(user => user.id), [1, 2, 3]);
  for (const user of directory.users) {
    assert.equal(user.state, "");
    assert.equal(user.university, "");
  }
});

test("directory excludes invalid IDs and every occurrence of a duplicate", async t => {
  const ids = [1, 2, 1, 1, 0, -1, 2.5, "3", Number.MAX_SAFE_INTEGER + 1];
  respondWith(t, ids.map(id => ({ id })));

  const directory = await getUsers();
  assert.deepEqual(directory.users.map(user => user.id), [2]);
  assert.equal(directory.excluded, 8);
});

test("a nonempty directory without usable IDs fails to load", async t => {
  respondWith(t, [{ id: 1 }, { id: 1 }, {}]);
  assert.equal(await getUsers(), null);
});

test("an empty directory is a successful load", async t => {
  respondWith(t, []);
  assert.deepEqual(await getUsers(), { users: [], excluded: 0 });
});

test("an upstream error fails the directory load", async t => {
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  assert.equal(await getUsers(), null);
});
