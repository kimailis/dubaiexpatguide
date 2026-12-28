# Release checks

Run the [build and test commands](../README.md#check-and-build) against the revision being released. The accessibility target is [WCAG 2.2 Level AA](https://www.w3.org/TR/WCAG22/). The security checks follow selected [OWASP application security guidance](https://cheatsheetseries.owasp.org/). Passing these checks alone cannot establish conformance.

## Automated coverage

| Area | Checks |
| --- | --- |
| Compatibility | Playwright runs Chromium, Firefox and WebKit at 320, 390, 768, 1024 and 1440 CSS pixels. It exercises the directory, filters, map, theme persistence, five languages, district topics, guide navigation, browser history and missing data. |
| Keyboard | Activate the skip link and a district marker, dismiss previews, scroll a dialog, expand and collapse an employer, then close the dialog and verify focus returns. |
| WCAG A and AA | Chromium runs axe on the light desktop directory and dark mobile directory, the mobile map, seven district topics, the employment guide and six footer dialogs. The images are local fixtures. Blank tile fixtures use normal blending so axe can evaluate contrast. The suite reports scanner errors and violations. |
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
