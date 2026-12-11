# App plan

- **Routes:** `/` shows the static heading “Welcome to Home”; `/about` shows a static About page; `/users` shows a table of users fetched from DummyJSON.
- **Shared layout:** Use the existing App Router layout for a shared header, navigation links to all three pages, and footer.
- **Users data:** Fetch `https://dummyjson.com/users` and read the `users` array. Join `firstName` and `lastName` for Name, use `email` for Email, and use `company.name` for Company. DummyJSON replaces JSONPlaceholder, whose live data remains unverified on this machine.
- **Acceptance:** Each route loads and is reachable through navigation; the header and footer appear on every page; Home displays the requested text; About is static; Users shows the selected columns when data loads, shows “No users found.” when DummyJSON returns an empty users array, and shows a clear message while loading or if fetching fails.
- **Out of scope:** Login, databases, and deployment.
