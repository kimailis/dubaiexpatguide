# Dubai Expat Guide design review

The review follows a user moving to Dubai who needs to compare neighbourhoods, find current listings and check official requirements. Apple’s Human Interface Guidelines informed interaction choices. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) is the web accessibility target.

| Observed issue | Applied change | How to check |
| --- | --- | --- |
| Jobs and cars required guessing a district first. | Five stable destinations use icons and text. The same sections appear in the mobile bottom bar. | Navigate by keyboard and touch, open each section directly, then use Back. |
| The overview showed markers on a flat background when external tiles failed. | A local schematic displays the coast and creek. Street tiles are optional. Labels activate markers. | Block external requests, switch layers and recenter. Verify that all districts remain reachable through the list. |
| Long rental names wrapped around a fixed price column. | On phones the provider, title, price and check date take separate rows. Example searches are labelled separately. | Compare a long rental and a used car with VAT information at 320 and 390 CSS pixels. |
| The topic menus and close controls varied by section. | A common reader uses a desktop sidebar, a phone topic picker, previous and next controls and consistent dismissal. | Switch topics, open an employer and check keyboard focus on close. |
| The directory only compared one-bedroom homes. | Home size, yearly ceiling and pet filters update the map and list. A district calculator uses an editable estimate. | For AED 120,000/year, two payments and AED 6,500 in extras, expect AED 10,000/month and AED 66,500 initially. |
| Broad descriptions gave little help at a viewing. | Each district suggests a specific route or access check. Six moving tasks link to official services. | Review each language and confirm checklist changes persist after reload. |

## Loading and navigation

1. At 390 CSS pixels, open the directory, block additional scripts and select Property Renting. The first chapter, topic picker and close button should appear immediately. The previous implementation put the top left corner of a loading box at the centre of the viewport and waited on several more downloads.
2. Open each of the other guides and the six footer buttons. Each opens a native dialog with one close action. Titles and content remain readable even when the [cover photographs](photography.md) are unavailable.
3. Move between Rentals, Jobs and Cars. These views share one listings response. Each view has its own filter defaults. A stalled request offers a retry after ten seconds. When a map download fails, the directory and guides remain accessible.
4. Check the phone navigation above the safe area, the selected topic while hovering, and keyboard focus in both appearances. Review text contrast over photographs manually because automated checks cannot fully evaluate image backgrounds.

## Design references

- [Apple layout](https://developer.apple.com/design/human-interface-guidelines/layout), [typography](https://developer.apple.com/design/human-interface-guidelines/typography) and [dark mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) informed the reading width, type hierarchy, adaptive layouts, safe areas and separate colour values in each appearance.
- [Apple tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars), [search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields) and [buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) informed the persistent navigation, visible labels, search clear action and interactive states.
- [Apple accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) and [WCAG target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) informed the controls. Primary controls aim for at least 44 CSS pixels in height. Apple measures native interfaces in points. Map markers have smaller, separated targets with an equivalent list. Check physical devices, zoom, screen readers and text spacing before claiming conformance.

See [release checks](release-checks.md) for the test matrix and remaining release requirements.
