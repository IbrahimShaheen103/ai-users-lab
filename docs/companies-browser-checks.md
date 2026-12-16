# Companies verification for [#19](https://github.com/IbrahimShaheen103/ai-users-lab/issues/19)

The production build ran locally in headless Microsoft Edge 159 on Windows.
Playwright supplied keyboard, pointer and emulated touch input. A server fetch
fixture supplied paged responses through the real Directory loader. The browser
scripts and synthetic people stayed outside the repository.

## Repeating the checks

Run `npm.cmd run lint`, `npm.cmd run build` and the following command with Node 24.
All three passed, including the build's TypeScript check and 13 focused tests.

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

## Review regression checks

- **Company identity and search** — Greek sigma variants and German sharp S
  matched across grouping, links and search. Users search also found both
  employees listed under ΟΣ Labs when queried with οσ. Dotless ı remained distinct from i.
  The link tests also covered long S, ligatures and escaped ASCII punctuation.
- **Users** — Search for Group, reverse the name sort and open page two.
  Expanding a row exposed the expected telephone target. The mail link and
  copied address matched the selected user. A simulated clipboard reported
  success. Escape collapsed the row and restored focus. Browser Back from a
  company restored the Users URL. At 320 px, expanding a person with missing
  contacts exposed no mail, call or copy action. Touch dismissal worked.
- **Theme and profile** — At 320×568, 375×568, 375×667, 375×740, 375×850
  and 430×932, open a profile, then open Menu. Both theme buttons received
  taps. Dark mode animated and Use system theme restored the device setting.
  Escape dismissed the menu while the profile stayed open.
- **Long names and focus** — At 320×568, a 300-character first name and a
  176-character company name scrolled with the profile details. Email, phone
  and copy remained reachable with Close visible. On the 100-person chart,
  open Person 191, collapse all departments and press Escape. Focus returned
  to the visible Research department button inside the chart.

These checks did not cover spoken screen-reader output, physical touchscreens,
other browser engines or live upstream availability. Contact targets were
inspected without sending email or placing calls.
