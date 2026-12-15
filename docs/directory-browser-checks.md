# Directory browser checks for [#7](https://github.com/IbrahimShaheen103/ai-users-lab/issues/7)

Ran the production build locally in headless Microsoft Edge on Windows.
Playwright drove keyboard, mouse and emulated touch input. Controlled responses
replaced DummyJSON at the server fetch boundary. The app used its real loader.
An independent live run matched the first person's name, email and company
against the public response, which contained 208 users.

| Tickets | Observations |
| --- | --- |
| #8–#9 | Header and footer navigation, the mobile menu, keyboard skip link and Explore Users worked across Home, About and Users at 320, 767, 768, 1023, 1024 and 1440 CSS px. No horizontal page overflow. At 200% zoom all three routes fit a 628 CSS px viewport. |
| #10 | Light, Dark and System persisted on reload. System followed simulated device changes. Explicit modes retained their background colors. Checked desktop settings and keyboard access in the 320 px menu. |
| #11 | A 21-record paged response with one missing ID and a duplicate pair produced 18 users and three exclusions. Incomplete, malformed and all-invalid responses produced errors. Empty data offered Retry. |
| #12 | Two same-name profiles expanded independently. Missing contact fields remained readable. Invalid destinations were omitted. Delayed copy showed success only after completion. Denied and unavailable clipboard access showed failure. No email or call was initiated. |
| #13 | MICRO matched 18 of 100 users across pages of ten and eight with no additional search request. Partial name and email searches worked. Reversing source order preserved the ID tie-break. Both sort directions worked on all three fields across the six widths. |
| #14 | Invalid fields and fractional pages normalized. An oversized page clamped to the last page. Typing, sorting and paging added only the two explicit history entries. Back and Forward restored the selected results. |
| #15 | Tested desktop keyboard retries and a 320 px touch timeout. Page three of 21 matches became page two of 11. No matches and empty data reset to page one. Failed loads retained the page. A surviving expanded profile returned after retry. Focus moved to the result heading or recovery message. |
| #16 | With two profiles expanded on page two, a long email and missing phone, Copy email stayed visible while resizing across all six widths. Escape restored Show details for one user. The other remained expanded after filtering, clearing and paging back. Tested reduced motion, hidden sort and page controls, zero matches and detail controls at 200% zoom. |

Browser accessibility checks covered focus, accessible names, live regions,
sort direction and expansion state. Spoken output with a screen reader and
physical touchscreen hardware were not tested. Browser scripts ran outside
the repository. No package or lockfile changes were needed.
