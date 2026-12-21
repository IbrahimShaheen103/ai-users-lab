export const FAVORITES = "favorites";
export type ListId = string;
export type UserId = number; // Positive safe Directory ID, independent of display name.

export type SavedList = Readonly<{
  id: ListId;
  name: string;
  members: readonly UserId[];
}>;

export type DirectoryStatus =
  | { status: "loading" | "error" }
  | { status: "ready"; ids: ReadonlySet<UserId> }; // Full successful response only.

export type SavedState = Readonly<{
  loading: boolean;
  favorites: SavedList;
  lists: readonly SavedList[];
  unavailable: readonly UserId[];
  storageWarning: "read" | "write" | null;
  directory: DirectoryStatus;
}>;

export type ValidationError =
  | "loading" | "blank" | "duplicate" | "permanent"
  | "unknown-list" | "invalid-user" | "not-unavailable";

export type Result =
  | { ok: true; id: ListId }
  | { ok: false; error: ValidationError };

// Successful edits publish a new snapshot synchronously, even if saving fails.
// Membership is unique per list. Names are trimmed and unique ignoring case,
// including Favorites. Renames preserve IDs. Rejections leave state unchanged.
export type SavedStore = {
  getState(): SavedState;
  subscribe(listener: () => void): () => void;
  load(): void;
  setDirectory(directory: DirectoryStatus): void;
  toggleFavorite(userId: UserId): Result;
  createList(name: string): Result;
  renameList(id: ListId, name: string): Result;
  deleteList(id: ListId): Result;
  addMember(listId: ListId, userId: UserId): Result;
  removeMember(listId: ListId, userId: UserId): Result;
  removeUnavailable(listId: ListId, userId: UserId): Result;
};
