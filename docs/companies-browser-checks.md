# Companies verification for [#19](https://github.com/IbrahimShaheen103/ai-users-lab/issues/19)

The production build ran locally in headless Microsoft Edge 159 on Windows.
Playwright supplied keyboard, pointer and emulated touch input. A server fetch
fixture supplied paged responses through the real Directory loader. The browser
scripts and synthetic people stayed outside the repository.

## Repeating the checks

Run `npm.cmd run lint`, `npm.cmd run build` and the following command with Node 24.
All three passed, including the build's TypeScript check and eight focused tests.

```sh
node --test --test-isolation=none app/companies/companies.test.mjs app/companies/company-query.test.mjs
```

Use the scenarios below to check the production app. For deterministic results,
substitute controlled responses for the upstream users request before it reaches
the loader. Return the matching skip, total and a slice of users for each request.

| Ticket | Scenario and observed result |
| --- | --- |
| #20 | Pages of 23 records included a duplicate ID pair and an invalid ID. Their company was absent. A+B and A-B opened distinct charts. Four people at A+B included one Unassigned employee and two known departments. A Unicode name containing a slash survived reload. Delayed, empty, company-less, malformed, failed and unknown-company responses produced distinct recovery paths. Retry retained the query. |
| #25 | Lists with 12 and 13 companies showed the expected pagination boundary. Search found the 26th group. All four sorts, clearing and no matches worked. A sorted, filtered second page survived reload, a chart visit, Back to Companies and history navigation. Shrinking to 12 results restored page one. |
| #23 | Opening a company by keyboard from a filtered, sorted second Users page preserved the return URL and results. Mobile and footer navigation worked. Focus moved to Companies on crossing to desktop. Theme settings survived reload. |
| #21 | A singleton, a four-person company and a 100-person company with ten departments covered vertical and horizontal layouts. The accessibility tree exposed department buttons and expansion states. Individual toggles and both bulk actions worked. Branch choices survived resize. |
| #22 | Switching people after a failed portrait and during a delayed copy kept feedback separate. Valid email and phone targets were present and missing targets omitted. Close and Escape restored focus, including to the department when the employee was hidden. At 125% chart zoom, opening and closing a profile preserved the viewport. |
| #24 | Arrow keys, background dragging and emulated touch moved the large chart. Reset restored the initial position and scale without reopening a collapsed branch. At the far right the company heading stayed centered at 50%, 125% and 200%. Five automated collapse, expand, zoom and reset cycles took about 1.4 seconds in one run, including driver overhead. |

Checks covered widths from 320 to 1440 CSS pixels. At 200% browser zoom,
Home, About, Users, Companies and the large chart fit a 628 CSS pixel viewport
without page-wide overflow. Sampled heading and control color pairs exceeded
4.5 to 1 after theme transitions settled.

These checks did not cover spoken screen-reader output, physical touchscreens,
other browser engines or live upstream availability. Contact targets were
inspected without sending email or placing calls.
