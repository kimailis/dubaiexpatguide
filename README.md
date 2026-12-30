# Dubai Expat Guide

Compare 14 Dubai districts by home size, estimated annual rent and pet rating. Explore the local schematic map, browse rentals, jobs or used cars, and plan a move with eight relocation guides, a checklist and a rent calculator. The React client and Express server run without an AI provider or API key. English, German, Spanish, French and Russian are available. Arabic place names are preserved across languages.

## Finding your way around

- The Districts page compares annual estimates from studios through four-bedroom homes. Open an area for local viewing tips, the rent planner and seven topics. The planner divides rent into equal payments and adds only the deposit and fees entered to the first payment. Estimates are separate from advertised prices.
- Rentals, Jobs and Cars have direct links at `/#rentals`, `/#jobs` and `/#cars`. Search locally, filter by area or source and set a price ceiling. Rentals and cars show the lowest asking prices first. Jobs use provider update dates when available.
- The Guides page at `/#guides` includes six moving tasks with official resources. The checklist saves completed step names on this device. Calculator entries and searches stay in memory.
- The overview is an original schematic for orientation. The Street map button loads OpenStreetMap tiles on request. If a tile fails, the schematic remains usable. See the [design review](docs/design-review.md).

## Run locally

Use Node.js 24 and npm. Install dependencies with `npm ci` and run `npm run dev`. Open [localhost:3000](http://localhost:3000) or the port specified by `PORT`. Configuration loads from the process environment, then `.env.local`, then `.env`. See [.env.example](.env.example).

### Test with live listings on this computer

Use Node 24.5 or newer in the Node 24 line for environment proxy support.

```sh
npm ci
npm run build
npm run refresh:local
npm run start:local
```

Open [127.0.0.1:3000](http://127.0.0.1:3000) and choose a section. The local server binds to loopback and reads an owner-only snapshot in `.local/listings.json`. The snapshot is ignored by Git. The first crawl can take several minutes because the worker checks each destination and observes site-specific delays.

`npm run start:local` checks at **02:00 and 14:00 Asia/Dubai** and catches up on startup. It works with an empty cache. Use `npm run refresh:due` to check the current slot without repeating completed work. Use `npm run refresh:local` to force a check. These local commands always use the private snapshot. An open listings view polls the API every five minutes and drops expired offers every minute and on focus.

| Section | Sources and checks |
| --- | --- |
| Jobs & employers | Careem and Deliveroo on Greenhouse, plus Delivery Hero, Accor, AECOM and Ghobash Group on SmartRecruiters. Dubai jobs are sorted by the employer's latest update or release date. The worker verifies the job title at the application link. |
| Rentals | [Betterhomes](https://www.bhomes.com/en/rent/apartment/uae/dubai) and [haus & haus](https://www.hausandhaus.com/) across all 14 districts, plus Betterhomes villas in Al Quoz and [fäm Properties](https://famproperties.com/properties-for-rent-in-discovery-gardens-dubai) in Discovery Gardens. Only annual AED rents with a matching district and detail page qualify. A district can have zero current offers. |
| Used cars | [Carnab](https://carnab.com/uae-en/buy-used-cars/1) and [First Choice Cars in Sharjah](https://www.firstchoicecars.com/buy-used-cars-uae) supply used vehicles with asking prices up to AED 60,000. The worker checks the full price and stock status. First Choice VAT details appear where specified. [Al Ain Class Motors](https://www.alainclass.com/cars/) provides higher-priced options. Cars are UAE-wide and ordered by asking price. |

Results are a sample. The worker checks up to 16 Betterhomes entries per page, shares one haus & haus residential sitemap across districts and checks up to three matching apartment links per district (eight for Dubai Internet City). It checks one fäm catalogue, one First Choice catalogue and the first three Carnab pages, with at most 24 eligible detail requests per catalogue source. It skips removed, redirected or mismatched offers. The built-in HTML adapters use fixed HTTPS hosts, provider-specific listing paths, robots rules, rate limits and bounded response sizes. No page scripts execute. Different providers can refresh concurrently. Confirm terms, fees and availability at the destination.

**Local personal evaluation only.** The standard server and refresh commands omit the rental and vehicle adapters. [The haus & haus terms](https://www.hausandhaus.com/terms-and-conditions/) require written consent before commercial use. Confirm permissions with each provider before publishing or redistributing their information.

### Check and build

```sh
npm ci
npm run lint
npm test
npm run build
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
npm audit --audit-level=high
```

The tests start the production server on port 3299 and use local fixtures. Set `CHROMIUM_PATH` or `WEBKIT_PATH` for an existing compatible executable. GitHub Actions runs all three browser engines, Chromium accessibility checks and a dependency audit. See the [release checklist](docs/release-checks.md) for coverage and required manual review.

### Serve a production build

```sh
npm run build
npm run refresh
npm start
```

The manual refresh command is optional. The production server checks approved sources in the background by default. Set `ENABLE_AUTO_REFRESH=false` to delegate collection to a separate worker. Development and automated tests default to no network collection. The directory works even when providers are unavailable. The server listens on `0.0.0.0:$PORT`, defaulting to port 3000. Package `dist/`, `package.json` and `package-lock.json` with `npm ci --omit=dev` for runtime. Only `dist/client/` is public. Deploy each build as one immutable revision so existing clients can finish fetching their assets.

- `GET /api/listings` returns the current, validated snapshot and a refresh summary for the city-wide pages. The server filters out expired entries and never starts a crawl in response to a visitor.
- `GET /api/health` includes `refresh.mode`, `intervalHours`, `nextDue`, `lastAttempt`, `succeeded` and `total`. Timestamps use UTC. Each completed feed check counts once, including a valid empty feed. Check individual URLs separately. The endpoint also reports availability, district count and the latest check timestamp among cached offers. A null timestamp means the cache contains no offers. `activeListings` counts records within their expiry window. The `jobs`, `cars`, `districtRentals` and `districtsWithRentals` counts show current coverage. A recent timestamp from one source cannot confirm that all providers succeeded. Check the refresh exit code and per-source counts.
- `GET /api/districts/difc/data` returns illustrative companies, apartments and cars plus a separate `listings` array for collected records. Unknown districts return 404. Query parameters cannot trigger a refresh.
- Share a district or article using a link such as `/#district/marina` or `/#guide/employment`.

## Data collection

[The collector](server/collector.ts) uses the public [Greenhouse Job Board API](https://developers.greenhouse.io/job-board.html) for Careem and Deliveroo and the [SmartRecruiters Posting API](https://developers.smartrecruiters.com/docs/posting-api) for four additional employers. It checks up to 50 Dubai roles per Greenhouse board. For each SmartRecruiters board it considers up to 50 posts, checks the employer, public visibility, city, country and posting ID, then verifies up to 15 recent openings. SmartRecruiters listings age out 30 days after release. This is a local freshness limit. Older Greenhouse jobs can remain if the employer still lists them and their application pages match. Jobs are city-wide. The check date records when the worker read the source.

The application keeps historical examples separate from collected records. Static apartment and car links open marketplace searches. Photos are illustrative. The directory's rent estimates and pet ratings are editorial inputs, independent of the collector. The pet filter selects districts allowing pets with a score of at least four out of five.

### Add an approved partner

For deployments, the default sources provide jobs only. Obtain permission to retrieve and display listings. Configure only trusted, operator-approved public HTTPS endpoints. Each endpoint must be specific to one district and one listing type. A JSON feed is preferable when available.

Example configuration for two fictional providers in `.env.local` follows.

```dotenv
LISTING_SOURCES='[{"name":"Rental partner","kind":"apartment","district":"difc","url":"https://rent.example/difc.json","format":"json"},{"name":"Dealer","kind":"car","district":"marina","url":"https://dealer.example/marina","format":"jsonld"}]'
```

A JSON partner feed returns an array like this one.

```json
[
  {
    "title": "One bedroom apartment",
    "url": "/offers/123",
    "priceCurrency": "AED",
    "price": 85000,
    "period": "year"
  }
]
```

- Supply a positive AED price and a direct HTTPS link on the same origin. Rental offers require `period` of `year`. Cars omit the period. Optional fields include `availability` and an ISO 8601 `validThrough` timestamp.
- For approved HTML pages, `jsonld` reads embedded Schema.org `Car` or `Apartment` records with `name`, `url` and `offers`. Rentals require `offers.priceSpecification.unitCode` equal to `ANN`. The collector checks robots.txt, observes its crawl delay up to 30 seconds and skips pages with longer delays. A robots rule does not grant permission to republish content.
- Partner configuration accepts one endpoint per origin, up to 20 extra origins. It follows no redirects or discovered links, executes no page scripts and caps response time and size. Keep configuration private. Direct connections check resolved IP addresses. With an HTTPS proxy, apply destination controls at the proxy. Restrict worker network access to approved destinations.
- A successful empty JSON feed clears old results. A failed feed preserves previously collected results with their original timestamps. Offers expire at their stated deadline or after 48 hours. A failed source produces a nonzero exit status. Individual unavailable or mismatched detail pages are omitted from an otherwise successful source. Check the per-source logs and retry failed runs after resolving the cause.

### Schedule refreshes

On a single production host, set `DB_FILE` to a persistent file. The default location in the OS temporary directory is ephemeral. The scheduler checks for work on startup and once a minute. It uses fixed **02:00 and 14:00 Asia/Dubai** slots (22:00 and 10:00 UTC). A slow run does not move the next slot. After downtime, a single run covers the current slot. A missing or old-format cache triggers an initial check. `ENABLE_AUTO_REFRESH` takes precedence over the legacy `ENABLE_DAILY_REFRESH` switch. The latter now enables the same 12-hour schedule.

- A filesystem lease covers both CLI and server writers. The worker checks for due work again inside the lease and atomically replaces the snapshot at the end. Web processes read it once a minute.
- A transient connection failure or selected gateway error gets one delayed feed retry. Invalid records, rate limits and robots denials do not trigger this retry. After an incomplete cycle, the in-process scheduler retries in one hour or at the next regular slot, whichever comes first. The last successful check time on each retained offer stays unchanged.
- The private Cloud preview uses an external worker. Its authenticated web service reads the snapshot only. A separate 12-hour task runs `npm run refresh:due` in the same workspace with outbound provider access. This schedule is external to Git and does not follow a clone. If a host sleeps without a wake mechanism, its own timers cannot run until it resumes.
- On Cloud Run, disable the in-process scheduler and use one Cloud Run Job with Cloud Scheduler, for example `0 2,14 * * *` in `Asia/Dubai`. Use the standard `npm run refresh` command with identical approved sources and `DB_FILE`. Mount the same persistent filesystem supporting atomic rename, directory creation and modification times. Separate instances cannot share local temporary files. Monitor source success counts, snapshot age and missing categories.

## Before public launch

1. Review rents, community statistics, pet regulations, immigration guidance and translations with local subject experts. Record the source and review date for each factual claim. The project contains illustrative content, including employer and salary examples. Tax and legal panels point to official authorities.
2. Verify source permissions, the contact mailbox and privacy disclosures against the actual hosting and logging setup. Confirm commercial rights before displaying partner data.
3. Confirm expected traffic fits the [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/). For a traffic spike or guaranteed availability, arrange a tile service with appropriate capacity and update both the map URL and server content security policy. Preserve attribution.
4. Exercise refresh, cold start, health monitoring and rollback in staging. Test on physical iOS and Android devices. The browser suite simulates viewport sizes in Chromium, Firefox and WebKit.
5. For organic search, publish distinct server-rendered pages with canonical URLs, localized metadata and a sitemap. The current hash links are convenient for sharing but provide limited per-article indexing.

## Editorial workflow

English source data lives in `src/data.ts`, `src/extendedData.ts` and `src/guideData.ts`. Run `npx tsx regenerate.ts` to export English JSON for translators. Review translated files in `src/locales/` before publishing. The language switch loads those files locally. No translation service runs on a visitor request.
