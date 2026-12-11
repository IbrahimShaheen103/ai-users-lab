export type User = {
  id: number;
  name: string;
  email: string;
  company: {
    name: string;
  };
};

type DummyJsonUser = Pick<User, "id" | "email" | "company"> & {
  firstName: string;
  lastName: string;
};

function isDummyJsonUser(value: unknown): value is DummyJsonUser {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "firstName" in value &&
    typeof value.firstName === "string" &&
    "lastName" in value &&
    typeof value.lastName === "string" &&
    "email" in value &&
    typeof value.email === "string" &&
    "company" in value &&
    typeof value.company === "object" &&
    value.company !== null &&
    "name" in value.company &&
    typeof value.company.name === "string"
  );
}

export async function getUsers(): Promise<User[] | null> {
  try {
    const response = await fetch("https://dummyjson.com/users", {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return null;
    }

    const payload: unknown = await response.json();
    if (
      typeof payload !== "object" ||
      payload === null ||
      !("users" in payload) ||
      !Array.isArray(payload.users) ||
      !payload.users.every(isDummyJsonUser)
    ) {
      return null;
    }

    return payload.users.map(({ id, firstName, lastName, email, company }) => ({
      id,
      name: `${firstName} ${lastName}`,
      email,
      company: { name: company.name },
    }));
  } catch {
    return null;
  }
}
