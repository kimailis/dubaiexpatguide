# Release checks

Run the [build and test commands](../README.md#check-and-build) against the revision being released. The accessibility target is [WCAG 2.2 Level AA](https://www.w3.org/TR/WCAG22/). The security checks follow selected [OWASP application security guidance](https://cheatsheetseries.owasp.org/). Passing these checks alone cannot establish conformance.

## Automated coverage

| Area | Checks |
| --- | --- |
| Compatibility | Playwright runs Chromium, Firefox and WebKit at 320, 390, 768, 1024 and 1440 CSS pixels. It exercises the directory, filters, map, theme persistence, five languages, district topics, guide navigation, browser history and missing data. |
| Loading and recovery | Block additional scripts after the directory opens. Test the eight guides, district details and all six footer links. Test map recovery, stalled listings, stalled language changes and switching market categories with one request. |
| Keyboard | Activate the skip link and a district marker, dismiss previews, scroll a dialog, expand and collapse an employer, then close the dialog and verify focus returns. |
| WCAG A and AA | Chromium runs axe on the light desktop directory and dark mobile directory, the mobile map, seven district topics, the employment and property guides, market pages and six footer dialogs. The photographs are served locally. Blank tile fixtures use normal blending so axe can evaluate contrast. The suite reports scanner errors and violations. |
| Text spacing and reflow | At 320 CSS pixels, apply 1.5 line height, 2em paragraph spacing, 0.12em letter spacing and 0.16em word spacing. Check horizontal overflow on the directory, seven district topics and the opening view of all eight guides in every language. |
| Web responses | Check production CSP, permissions, referrer policy, HSTS, content type protection, read-only methods, unavailable routes, private build files, and CSP events during keyboard navigation. |
| Data integrity | Test approved feed formats, public HTTPS hostnames, source and district matching, currency and expiry checks, link destinations, cache validation, partial refreshes and offline examples. Run npm audit on the lockfile. |

## Manual accessibility review

For each release, record the revision, browser and assistive technology versions, steps, results and any unresolved criteria. Review each applicable Level A and AA success criterion across complete tasks, including alternate languages, empty searches, long listings and failed requests.

- On physical iOS and Android devices, check portrait and landscape layouts, text scaling, touch targets, controls near screen edges and opening the keyboard. Verify that a tap can recenter the map and that the list can reach every district.
- With VoiceOver, TalkBack and NVDA, check headings, language changes, Arabic place names, filter counts, pet scores, selected topics, expanded employers, dialog announcements and focus return. Check link purpose in context.
- Use only the keyboard to navigate forward and backward, including after filtering and zooming the map. Confirm focus stays visible and unobscured. Check that hover previews can be reached and dismissed.
- Check browser zoom at 200% and 400%, text-only enlargement, custom spacing, forced colors and reduced motion. Review live tiles, media overlays and both themes for contrast. Inspect all items that automation leaves for human judgment.

## Production security review

- Serve the production build behind HTTPS. Check the certificate, redirects and final response headers at the public edge. Confirm subdomains support HTTPS before extending HSTS to subdomains. Keep the development server private.
- Keep the CSP limited to the required providers. Inline style attributes support map positioning and animations. Scripts and stylesheets load from the application origin. Verify normal navigation with real tiles and photos after provider changes.
- Run the refresh worker with access only to approved public destinations. Enforce outbound network restrictions after DNS resolution. Hostname validation alone cannot enforce this. Avoid credentials in feed URLs. Use a dedicated persistent cache path outside the public directory and limit write access to the worker.
- Apply request limits at the edge, monitor failures and snapshot age, and test rollback. Review log retention, provider disclosures, source permissions and the accessibility contact mailbox with the operator. Review dependency advisories on each release.

## Local release review

The local review for the market collector used the production build after revision `cedaf95`, Node 24.22.3 and Playwright on Linux. The test environment reported 28 December 2026. Counts below describe a single refresh. Inventory changes and providers can withdraw offers.

| Check | Observed result |
| --- | --- |
| Application controls | In a touch-enabled Chromium session, opened all 14 districts, switched through 98 district views, exercised 70 employer controls, visited all 32 topics in eight guides and opened all six footer dialogs. The 160 distinct provider destinations rendered by the app matched the API. |
| Keyboard and reading order | Reviewed the browser accessibility tree and traced the skip link, search, filters, map markers, topic selection and close controls. Verified keyboard dismissal, focus restoration, map panning and hover preview dismissal. Clearing filters now returns focus to search. |
| Visual review | Reviewed 200% and 400% Chromium zoom, forced colors, reduced motion, light and dark views, Arabic labels, listing prices and simulated portrait and landscape touch interaction. Repeated 200% text-only enlargement at 320 CSS pixels in five languages. The normal 320px dark directory matched the earlier screenshot pixel for pixel. |
| Jobs | Matched all 17 destination page titles to the source roles, three at Careem and 14 at Deliveroo. Two postings with Abu Dhabi in the title were excluded. Provider updates ranged from 11 November to 23 December. |
| Apartments | Matched 131 direct links and prices to annual cards and district metadata. Opened one detail page per represented district and confirmed title and price on all 11. No matching offers appeared for Al Quoz, Discovery Gardens or Dubai Internet City. |
| Cars | Matched 12 dealer links to individual vehicle pages, checking model names and prices. This sample is luxury inventory and does not estimate typical Dubai car prices. |
| Links | Replaced broken guide and career links, including GulfTalent, Property Finder and Dubizzle Group. Some external pages, including Bayut and Dubizzle searches, presented access checks. Their end-to-end search results remain unverified. |
| Local security | Tested a temporary loopback HTTPS proxy with a locally trusted test certificate, HTTP redirect, CSP, referrer and permissions policies, HSTS and content type headers. Verified an owner-only cache outside the static directory. Checked the app with outbound media available and blocked. |
| Recovery | Switched an isolated server from the new build to the preceding production bundle and back. The main page, hashed assets, health and district endpoints worked at each step. Checked stale records, partial refresh failures and empty results. |

Chromium 156.0.8078.79, Firefox 162.0.1 and WebKit 27.2 were used for the cross-browser suite. The live sources were checked separately from the reproducible CI fixtures. A successful HTTP response or matching price does not establish that an offer remains available.

**Still open** — Physical devices and on-screen keyboards, VoiceOver, TalkBack and NVDA, independent content and language review, operator mailbox access, redistribution permissions and hosting controls require separate verification. No public endpoint was deployed or assessed. A public release would also require validation of the real proxy, DNS and outbound firewall rules, TLS termination, rate limits, monitoring, log retention and tile service capacity.

## Expanded listing checks

Run `npm run build` then `npm run refresh:local` on a personal test machine with access to the providers. Check per-source logs for skipped detail requests, source failures and valid empty results. Keep the snapshot out of version control. Start `npm run start:local` after the worker exits.

- Check `/api/health` for jobs, cars, district rentals and districts with current offers. Count a district only when a matching rental survives verification. Sample counts can change between runs.
- For each district, compare every displayed destination with `/api/districts/{id}/data`, including links behind **Show more**. Count city-wide jobs and UAE cars once across districts. Exclude illustrative search links.
- Check the employer name, title, date and application URL. Confirm the original vehicle price in AED and VAT disclosure where supplied. Confirm that rental rates are annual and the page names the selected neighbourhood. Discard expired, redirected, contradictory or unavailable detail pages.
- Exercise keyboard activation of **Show more**, focus placement on the first new item, tab changes and the final batch in each browser. Check prices and long names in both themes. Leave a district open through expiry and a subsequent API refresh.
- Before any redistribution, review each provider's current terms, permissions and robots policy. Local testing grants no publication rights.

### Local results from 28 December 2026

The expanded adapters were run in batches and their checked records combined in the private local snapshot. The production build returned 275 distinct listing URLs. These are point-in-time results, and inventory can change after a check.

| Category | Verified in the local run |
| --- | --- |
| Jobs | 73 individual listings across six employers, including 56 from the new boards |
| Cars | 42 vehicles, including 30 from AED 28,499 to AED 59,499 across the two added dealers |
| Rentals | 160 annual offers across all 14 districts, including six in Dubai Internet City, four in Discovery Gardens and two in Al Quoz. Five unavailable Betterhomes destinations and one conflicting bedroom description from haus & haus were among the exclusions. |
| Interface | Matched all 275 URLs in the mobile UI to the district API. Exercised 98 district panels, 70 employer controls, 32 guide topics and six footer dialogs. The live job, rental and vehicle views in Dubai Marina returned no axe violations in Chromium. |
| Regression suite | Type checking, 20 unit tests, 46 browser checks, production build and npm audit passed locally. Playwright covered Chromium, Firefox and WebKit. Automated checks alone cannot certify WCAG conformance. |

## Navigation and crawler review, 31 December 2026 in Dubai

See the [design review](design-review.md) for the rationale and design references. This pass used the private production build, the built-in local adapters and simulated browser sizes.

- The mobile touch walkthrough covered all 14 districts, 98 district views, 70 employer controls, 32 guide topics and six footer panels. The keyboard walkthrough activated all map markers and all guide topics, and checked focus after closing each article.
- The five destinations were exercised in English, German, Spanish, French and Russian at 320, 390, 820, 1024 and 1440 CSS pixels. Automated WCAG 2.2 A and AA scans covered the expanded moving checklist, rent planner, city-wide pages, offline map, topics and footer panels. The scans supplement the physical-device and assistive-technology checklist above.
- The first collection completed 37 of 39 configured feed checks. Rechecking the two unavailable Betterhomes feeds completed the set. Eleven unavailable detail requests were skipped during the initial collection. Previously checked offers retained their individual check times.
- The snapshot contained 157 annual rentals in 14 districts, 74 jobs and 42 vehicles. Of those vehicles, 30 cost less than AED 60,000 before any applicable additional charges. The walkthrough compared the 273 distinct destinations and displayed titles, provider names and advertised prices with the snapshot. These are point-in-time counts. Listings change and samples can be sparse.
- Test coverage includes fixed Dubai time slots, restarts, simultaneous writers, delayed retry, expiry and a full outage. The scheduled command skipped a completed slot on the actual private snapshot. For ongoing monitoring, compare the next health timestamp with the latest completed slot, the number of successful feeds and the coverage counts. Check the first unattended Cloud run separately.
