# Implementation stages

## Stage 1: Shared layout and static pages

- **Goal:** Establish the shared site shell and the two static routes.
- **Deliverables:** Shared header, navigation to `/`, `/about`, and `/users`, footer; Home page with “Welcome to Home”; static About page; Users route placeholder.
- **Dependencies:** None.
- **Checks before Stage 2:** `/`, `/about`, and `/users` load; navigation reaches each route; header and footer appear on every route; Home shows the required heading and About contains static content.

## Stage 2: DummyJSON Users table

- **Goal:** Complete the Users route with remote data and clear request states.
- **Deliverables:** Fetch the `users` array from `https://dummyjson.com/users` and map it to the existing Name, Email, and Company columns in the data-fetching layer. Preserve loading, empty, and fetch-error states.
- **Dependencies:** Stage 1, including the `/users` route and shared layout.
- **Checks for acceptance:** Compare one rendered row with the same live DummyJSON record using its first and last name, email, and company name. With `{ "users": [] }`, the page shows “No users found.” While a request is pending, a clear loading message appears. On fetch failure, a clear error message appears.
