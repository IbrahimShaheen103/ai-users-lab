# User profile verification

[Parent issue #28](https://github.com/IbrahimShaheen103/ai-users-lab/issues/28) covers #29–36.
The tester used Edge 159 on Windows with Playwright, a local Next.js server and controlled DummyJSON responses. Initial checks used development mode. The final run covered all journeys on the production build.

## Repeat the checks

Run the [Node and build commands](../README.md#verification) first. For a live smoke test, run `npm start`, expand a user and choose **View full profile**. For repeatable cases, substitute responses at the server's upstream fetch boundary before starting Next. Use pages of 23 records with matching `total`, `skip` and `users`. Browser scripts and synthetic records ran outside the repo.

- Give IDs 1 and 2 the same name, different email addresses and company spellings `Green River` and ` green   RIVER `. Include several departments and at least five colleagues. Fail one portrait request and serve a valid image for the other.
- Include missing fields, a singleton company, an invalid ID, duplicate ID 7 across pages and 96-character values. Use a separate 100-person company with IDs 101–200, several departments and an Unassigned group.
- For recovery, switch the upstream response between empty, malformed, all-invalid IDs, HTTP 500 and a valid page delayed by 2.2 seconds. Reset between runs. Use a clipboard stub to control completion and rejection.

## Results

| Journey | Check and observation | Result |
| --- | --- | --- |
| Open a profile | Open the two same-name users from expanded rows and chart popups by keyboard and pointer. Middle-click each link in a new tab. Email and ID matched. Escape restored the preview trigger. Direct visits, refresh and titles worked. | PASS |
| Share | Copy from a URL with a query and fragment. The absolute link contained only the origin and profile path. Success waited for resolution. Denied and missing clipboard access exposed a selectable URL. | PASS |
| Read details | Compare contact, job, department, city, state, country and university. A broken image used initials. Missing data used a fallback and omitted unavailable sections and actions. | PASS |
| Contact | Inspect the mail and telephone destinations without launching either. Only validated contacts had actions. | PASS |
| Explore colleagues | At 375 and 1440px follow a colleague by touch or keyboard. IDs 8, 2, 10, 11 appeared for user 1. User 2 then listed 8, 1, 10, 11. Singletons and missing companies had no list. | PASS |
| Find an employee | Follow **View org chart**. Also open employee 191 (Unassigned) at 320px and 200 at 1440px. Each was visible and labeled with no initial dialog. Invalid or unrelated IDs showed a status notice and all 100 nodes. Expand, collapse, zoom, reset and arrow panning worked. | PASS |
| Return to Users | Filter Big Company, sort descending by email, go to page two, expand two rows and open ID 183. Back, Forward and Back restored both rows, link focus and scroll position (604px). Blocked session storage allowed navigation. Chained visits 1 → 2 → 8 returned to the correct links. | PASS |
| Return to chart | Collapse Team 1, zoom to 125%, pan and open employee 200. Returning restored the popup, focused link and chart offsets (2186, 752). The Companies search also survived a chart visit. | PASS |
| Use small and large screens | Test 320, 375, 768, 1024 and 1440 CSS pixels in Light, Dark and System with reduced motion. No document overflow. Long values wrapped at all five widths. Mobile search, page history and touch navigation worked. | PASS |
| Recover | Invalid, nonpositive, unknown and excluded IDs showed the missing profile page. Empty and failed responses were distinct. Retry showed the skeleton and then user 3 at the same URL. | PASS |

## Accessibility and retests

- **PASS** Keyboard traversal showed visible outlines. The accessibility tree exposed a profile heading, section headings and named actions. Check the status region after copying and the chart notice for invalid targets.
- **PASS** Across 45 computed text and background pairs per theme, including both gradient endpoints, minimum contrast was 6.16:1 in Light and 6.46:1 in Dark.
- **PASS** At 640 CSS pixels and separately at 200% CSS zoom in a 1280px window the profile reflowed without document overflow.
- **PASS** A keyboard shortcut did not change headless Edge zoom. Retesting with native 200% tab zoom in an isolated test profile changed device pixel ratio from 1 to 2 and the viewport from 1256 to 628 CSS pixels. Document width was 628px.
- **PASS after review fixes** At 320 × 480 the returning popup link was focused and its center was visible to hit testing. Removing employee 1 while away allowed the chart to restore 125% zoom without a stale popup.
- The checks target WCAG 2.2 AA. Spoken screen reader output, physical touch hardware and other browser engines were outside this run. These checks do not establish full conformance.

## Screenshots

[Desktop profile in Light](profile-desktop.png) · [Mobile profile in Dark](profile-mobile.png) · [Highlighted employee](profile-chart.png)
