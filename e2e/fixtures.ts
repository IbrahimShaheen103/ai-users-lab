import http from "node:http";
import { test as base, expect } from "@playwright/test";

type Scenario = "normal" | "empty" | "failure" | "recovery" | "ahmed" | "omit" | "http500";

interface User {
  id: number;
  firstName: string;
  lastName: string;
  maidenName: string;
  age: number;
  gender: string;
  email: string;
  phone: string;
  username: string;
  birthDate: string;
  image: string;
  bloodGroup: string;
  height: number;
  weight: number;
  eyeColor: string;
  domain: string;
  ip: string;
  address: {
    address: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  university: string;
  company: {
    department: string;
    name: string;
    title: string;
  };
}

interface MockControl {
  reset(scenario?: Scenario): void;
  scenario: Scenario;
  port: number;
}

const PORT = 4011;

function createUsers(): User[] {
  const users: User[] = Array.from({ length: 21 }, (_, index) => {
    const id = index + 1;
    const firstName = index % 2 === 0 ? "Alex" : "Taylor";
    const lastName = index % 3 === 0 ? "Morgan" : "Sample";
    const companyNumber = (index % 5) + 1;

    return {
      id,
      firstName,
      lastName,
      maidenName: "",
      age: 24 + (index % 30),
      gender: index % 2 === 0 ? "female" : "male",
      email: `synthetic-${id}@example.test`,
      phone: `555-010-${String(id).padStart(3, "0")}`,
      username: `synthetic-${id}`,
      birthDate: `199${index % 10}-01-15`,
      image: "",
      bloodGroup: "O+",
      height: 170,
      weight: 70,
      eyeColor: "brown",
      domain: "example.test",
      ip: "192.0.2.1",
      address: {
        address: `${id} Synthetic Street`,
        city: "Testville",
        state: "TS",
        postalCode: "00000",
        country: "Syntheticland",
      },
      university: "Synthetic University",
      company: {
        department: index % 2 === 0 ? "Engineering" : "Operations",
        name: `Synthetic Company ${companyNumber}`,
        title: `Synthetic Role ${companyNumber}`,
      },
    };
  });

  users.push({
    ...users[0],
    id: 201,
    firstName: "Alex",
    lastName: "Morgan",
    email: "synthetic-201@example.test",
    username: "synthetic-201",
    company: {
      department: "Engineering",
      name: "Acme Alpha",
      title: "Engineer",
    },
  });

  users.push({
    ...users[1],
    id: 202,
    firstName: "Alex",
    lastName: "Morgan",
    email: "synthetic-202@example.test",
    username: "synthetic-202",
    company: {
      department: "Operations",
      name: "Acme Beta",
      title: "Operator",
    },
  });

  return users;
}

const users = createUsers();

export const test = base.extend<{ mock: MockControl }>({
  mock: [async ({}, provide) => {
    let scenario: Scenario = "normal";
    let remainingFailures = 0;

    const server = http.createServer((request, response) => {
      const url = new URL(request.url ?? "/", `http://127.0.0.1:${PORT}`);

      if (scenario === "http500" || scenario === "failure" || remainingFailures > 0) {
        if (remainingFailures > 0) remainingFailures -= 1;
        response.writeHead(scenario === "http500" ? 500 : 503, { "content-type": "application/json" });
        response.end(JSON.stringify({ message: "Synthetic upstream failure" }));
        return;
      }

      if (scenario === "empty" && url.pathname === "/users") {
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ users: [], total: 0, skip: 0, limit: 0 }));
        return;
      }

      if (url.pathname === "/users/search") {
        const query = (url.searchParams.get("q") ?? "").trim().toLowerCase();
        const matches = users.filter((user) =>
          `${user.firstName} ${user.lastName}`.toLowerCase().includes(query),
        );

        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({
          users: matches,
          total: matches.length,
          skip: 0,
          limit: matches.length,
        }));
        return;
      }

      if (url.pathname === "/users") {
        const skip = Number(url.searchParams.get("skip") ?? 0);
        const limit = Number(url.searchParams.get("limit") ?? 0);
        const directory = scenario === "ahmed"
          ? users.map(user => user.id === 1 ? { ...user, firstName: "Ahmed" } : user)
          : scenario === "omit" ? users.filter(user => user.id !== 1) : users;
        const slice = limit === 0 ? directory : directory.slice(skip, skip + limit);

        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({
          users: slice,
          total: directory.length,
          skip,
          limit,
        }));
        return;
      }

      response.writeHead(404, { "content-type": "application/json" });
      response.end(JSON.stringify({ message: "Synthetic route not found" }));
    });

    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(PORT, "127.0.0.1", resolve);
    });

    const control: MockControl = {
      get scenario() {
        return scenario;
      },
      port: PORT,
      reset(nextScenario: Scenario = "normal") {
        scenario = nextScenario;
        remainingFailures = nextScenario === "recovery" ? 1 : 0;
      },
    };

    await provide(control);

    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }, { auto: true }],
});

export { expect };

export async function tabTo(
  page: import("@playwright/test").Page,
  locator: import("@playwright/test").Locator,
) {
  for (let index = 0; index < 50; index += 1) {
    if (await locator.evaluate((element) => element === document.activeElement).catch(() => false)) {
      return;
    }
    await page.keyboard.press("Tab");
  }

  throw new Error("The keyboard could not reach the requested control.");
}
