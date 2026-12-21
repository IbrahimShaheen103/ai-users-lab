import type { FAVORITES, Result, SavedList, SavedState, SavedStore, UserId } from "./contract";

const key = "directory-saved-v1";
type Collections = Pick<SavedState, "favorites" | "lists">;

function validId(id: UserId) {
  return Number.isSafeInteger(id) && id > 0;
}

function restore(raw: string, builtIn: SavedList): Collections {
  const { favorites, lists } = JSON.parse(raw);
  if (!Array.isArray(lists) || favorites.id !== builtIn.id || favorites.name !== builtIn.name) {
    throw new Error("Invalid saved lists");
  }
  const names = new Set<string>();
  const ids = new Set<string>();
  for (const list of [favorites, ...lists]) {
    if (typeof list.id !== "string" || !list.id || ids.has(list.id) ||
        typeof list.name !== "string" || !list.name || list.name.trim() !== list.name ||
        names.has(list.name.toLowerCase()) || !Array.isArray(list.members) ||
        !list.members.every(validId) || new Set(list.members).size !== list.members.length) {
      throw new Error("Invalid saved list");
    }
    names.add(list.name.toLowerCase());
    ids.add(list.id);
  }
  return { favorites, lists };
}

export function createSavedStore(favoriteId: typeof FAVORITES, storage = () => window.localStorage): SavedStore {
  let state: SavedState = {
    loading: true, storageWarning: null, directory: { status: "loading" },
    unavailable: [], favorites: { id: favoriteId, name: "Favorites", members: [] }, lists: [],
  };
  const listeners = new Set<() => void>();

  function publish(next: SavedState) {
    const { directory, lists, favorites } = next;
    const members = new Set([favorites, ...lists].flatMap(list => list.members));
    const unavailable = directory.status === "ready"
      ? [...members].filter(id => !directory.ids.has(id)) : [];
    state = { ...next, unavailable };
    listeners.forEach(listener => listener());
  }

  function save(id: string, collections: Collections): Result {
    let storageWarning = state.storageWarning;
    // Never overwrite unreadable data with an incomplete in-memory copy.
    if (storageWarning !== "read") {
      try {
        storage().setItem(key, JSON.stringify(collections));
        storageWarning = null;
      } catch {
        storageWarning = "write";
      }
    }
    publish({ ...state, ...collections, storageWarning });
    return { ok: true, id };
  }

  function find(id: string) {
    return id === favoriteId ? state.favorites : state.lists.find(list => list.id === id);
  }

  function nameList(input: string, id?: string): Result {
    if (state.loading) return { ok: false, error: "loading" };
    if (id === favoriteId) return { ok: false, error: "permanent" };
    if (id !== undefined && !find(id)) return { ok: false, error: "unknown-list" };
    const name = input.trim();
    if (!name) return { ok: false, error: "blank" };
    const { favorites, lists } = state;
    if ([favorites, ...lists].some(list => list.id !== id && list.name.toLowerCase() === name.toLowerCase())) {
      return { ok: false, error: "duplicate" };
    }
    const listId = id ?? crypto.randomUUID();
    return save(listId, {
      favorites,
      lists: id ? lists.map(list => list.id === id ? { ...list, name } : list)
        : [...lists, { id: listId, name, members: [] }],
    });
  }

  function membership(id: string, userId: number, add: boolean): Result {
    if (state.loading) return { ok: false, error: "loading" };
    if (!validId(userId)) return { ok: false, error: "invalid-user" };
    const list = find(id);
    if (!list) return { ok: false, error: "unknown-list" };
    if (list.members.includes(userId) === add) return { ok: true, id };
    const members = add ? [...list.members, userId] : list.members.filter(value => value !== userId);
    const updated = { ...list, members };
    return save(id, {
      favorites: id === favoriteId ? updated : state.favorites,
      lists: state.lists.map(item => item.id === id ? updated : item),
    });
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load() {
      if (!state.loading) return;
      let data: Partial<SavedState>;
      try {
        const raw = storage().getItem(key);
        data = raw === null ? {} : restore(raw, state.favorites);
      } catch {
        data = { storageWarning: "read" };
      }
      publish({ ...state, ...data, loading: false });
    },
    setDirectory: directory => publish({ ...state, directory }),
    createList: name => nameList(name),
    renameList: (id, name) => nameList(name, id),
    deleteList(id) {
      if (state.loading) return { ok: false, error: "loading" };
      if (id === favoriteId) return { ok: false, error: "permanent" };
      if (!find(id)) return { ok: false, error: "unknown-list" };
      return save(id, { favorites: state.favorites, lists: state.lists.filter(list => list.id !== id) });
    },
    toggleFavorite: userId => membership(favoriteId, userId, !state.favorites.members.includes(userId)),
    addMember: (id, userId) => membership(id, userId, true),
    removeMember: (id, userId) => membership(id, userId, false),
    removeUnavailable(id, userId) {
      if (!state.unavailable.includes(userId)) return { ok: false, error: "not-unavailable" };
      return membership(id, userId, false);
    },
  };
}
