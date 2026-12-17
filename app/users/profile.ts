import type { Directory } from "./get-users";

export function profileId(value: string) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && String(id) === value ? id : undefined;
}

export function lookupProfile(directory: Directory | null, id: number) {
  if (!directory) return { status: "failed" } as const;
  if (!directory.users.length) return { status: "empty" } as const;
  const user = directory.users.find(person => person.id === id);
  if (!user) return { status: "missing" } as const;
  return { status: "found", user, name: user.name || `User ${id}`, users: directory.users } as const;
}
