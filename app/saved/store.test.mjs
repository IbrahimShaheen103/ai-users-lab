import assert from "node:assert/strict";
import test from "node:test";
import { createSavedStore } from "./store.ts";

function setup() {
  let value = null;
  const storage = () => ({ getItem: () => value, setItem: (_, data) => { value = data; } });
  const store = createSavedStore("favorites", storage);
  assert.equal(store.getState().loading, true);
  assert.equal(store.toggleFavorite(1).error, "loading");
  store.load();
  return { store, storage };
}

test("AC3-5 permanent Favorites, unique membership and normalized names across reload", () => {
  const { store, storage } = setup();
  const dev = store.createList(" Developers ").id;
  const other = store.createList("Other").id;
  assert.equal(store.renameList("favorites", "Team").error, "permanent");
  assert.equal(store.deleteList("favorites").error, "permanent");
  for (const name of [" ", " DEVELOPERS", "developers ", " Favorites ", "favorites"]) {
    assert.equal(store.createList(name).ok, false);
    assert.equal(store.renameList(other, name).ok, false);
  }
  for (const id of ["favorites", dev, other]) {
    assert.equal(store.addMember(id, 1).ok, true);
    assert.equal(store.addMember(id, 1).ok, true);
    assert.equal(store.addMember(id, -1).error, "invalid-user");
  }
  assert.equal(store.renameList(dev, " Engineers ").id, dev);
  const next = createSavedStore("favorites", storage);
  next.load();
  assert.deepEqual(next.getState().favorites.members, [1]);
  assert.deepEqual(next.getState().lists, [
    { id: dev, name: "Engineers", members: [1] }, { id: other, name: "Other", members: [1] },
  ]);
  next.toggleFavorite(1);
  next.deleteList(dev);
  assert.deepEqual(next.getState().lists, [{ id: other, name: "Other", members: [1] }]);
});

test("AC6-7 only a completed directory can mark an ID unavailable", () => {
  const { store } = setup();
  store.toggleFavorite(1);
  store.addMember(store.createList("Team").id, 1);
  for (const status of ["loading", "error"]) {
    store.setDirectory({ status: "ready", ids: new Set() });
    assert.deepEqual(store.getState().unavailable, [1]);
    store.setDirectory({ status });
    assert.deepEqual(store.getState().unavailable, []);
    assert.equal(store.removeUnavailable("favorites", 1).ok, false);
  }
  store.setDirectory({ status: "ready", ids: new Set([2]) });
  assert.equal(store.removeUnavailable("favorites", 1).ok, true);
  assert.deepEqual(store.getState().lists[0].members, [1]);
  store.setDirectory({ status: "ready", ids: new Set([1]) });
  assert.deepEqual(store.getState().unavailable, []);
});

test("AC8 unreadable data is never overwritten, temporary edits notify subscribers", () => {
  let writes = 0;
  const store = createSavedStore("favorites", () => ({
    getItem: () => "{", setItem: () => writes++,
  }));
  let updates = 0;
  const off = store.subscribe(() => updates++);
  store.load();
  assert.equal(store.getState().storageWarning, "read");
  store.toggleFavorite(7);
  off();
  store.createList("Local");
  assert.equal(updates, 2);
  assert.equal(writes, 0);
  assert.deepEqual(store.getState().favorites.members, [7]);
});
