type RecordData = Record<string, unknown>;

function record(value: unknown): RecordData {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as RecordData
    : {};
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export type User = {
  id: number;
  name: string;
  email: string;
  company: string;
};

export type Directory = { users: User[]; excluded: number };

function summarize(rows: unknown[]): Directory | null {
  const unique = new Map<number, User | null>();
  for (const row of rows) {
    const data = record(row);
    const id = data.id;
    if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) continue;
    if (unique.has(id)) {
      unique.set(id, null);
      continue;
    }
    const company = record(data.company);
    unique.set(id, {
      id,
      name: [text(data.firstName), text(data.lastName)].filter(Boolean).join(" "),
      email: text(data.email),
      company: text(company.name),
    });
  }
  const users = Array.from(unique.values()).filter(user => user !== null);
  if (rows.length && !users.length) return null;
  return { users, excluded: rows.length - users.length };
}

export async function getUsers(): Promise<Directory | null> {
  const rows: unknown[] = [];
  let total: number | undefined;
  try {
    do {
      const response = await fetch(`https://dummyjson.com/users?limit=0&skip=${rows.length}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) return null;
      const page = record(await response.json());
      if (typeof page.total !== "number" || !Number.isSafeInteger(page.total) || page.total < 0) return null;
      total ??= page.total;
      if (page.total !== total || page.skip !== rows.length || !Array.isArray(page.users)) return null;
      if (rows.length + page.users.length > total || (total && page.users.length === 0)) return null;
      for (const user of page.users) rows.push(user);
    } while (rows.length < total);
    return summarize(rows);
  } catch {
    return null;
  }
}
