# Admin activity tracker

Open Administration → Activity after signing in with admin MFA. Owners, delegated editors and viewers can read the report. Ordinary accounts and anonymous requests cannot read it, and private event tables remain inaccessible directly.

The tracker reuses the existing opt-in aggregate collector. It counts page/section views, visible-card impressions, product views, outbound clicks, saves, list/compare actions, feature usage, searches and zero-result categories. Category selection changes are recorded as feature/category events. Catalogue cards also record deduplicated retailer exposure and catalogue-link opens under separate catalogue metrics. Search text and personal browsing histories are never stored. Product metrics cover records in `deals`; separate catalogue advertisements/provider cards are measured by retailer, without storing their product names or source URLs in telemetry.

Dates use Australia/Sydney. Filter by date, retailer and event, then export the displayed groups as CSV. Maximum 2,000 groups; daily/metric totals include all matching groups even when truncated. Site-wide events have no retailer attribution and disappear when filtering to a retailer. Counts are observations, not unique visitors, purchases or verified conversions. Historical clicks cannot be reconstructed.

The tab refreshes once per minute while visible. Errors remove stale results; request sequence guards prevent an older response from replacing a newer filter. Leaving the tab cleans up timers. Consent, privacy signals, admin pause and public route are rechecked before queued events send. New events require a visible page. Already-consented foreground events may flush when the tab becomes hidden; catalogue/outbound links flush promptly before tab handoff.

Operational sections show the current source status, latest 50 recorded collection runs, retained-product lifecycle counts and latest 50 admin changes. Collection history retains at most 30 rows per retailer for 14 days; admin changes and visitor aggregates retain 90 days under the existing retention jobs. Lifecycle counts cover `deals`, following expiry, future publication, active status and `current_deals` eligibility; advertisements/provider feeds are excluded. Operational snapshots do not change with the activity date/event filters. Admin changes span all retailers in the selected date range.

No service, billing plan, realtime subscription, quota or cron configuration was added or changed. The collector keeps its 5,000 accepted-event daily cap and existing batch/storage guards. Coverage depends on consent, privacy settings, blocking and budgets.

## Verification

- `npm run typecheck`, `npm run lint`, fixture-environment `npm run build`.
- `node --test tests/*.test.cjs`; `npm run test:ui` includes report/filter/empty/error/retry and legacy count regression.
- `tests/sql/admin-activity.sql` tests actual database permission/MFA checks, filtered aggregation, report cap with complete totals and authenticated wrapper access. All fixture writes are rolled back.
- To remove the feature, revert its frontend commit, then drop the public report wrapper before the two private activity functions. Existing event ingestion and retained analytics need not be removed.

## Recent activity and collection diagnostics

Administration → Activity includes a separate site-wide recent view with ten-second visible-tab polling, eight-second request timeouts and no overlapping requests. Current and previous four minute buckets form the five-minute total; thirty buckets form the thirty-minute total. These are event counts, never people online. Date/retailer/event filters below do not change this live panel.

A private RLS-protected minute aggregate table receives only positive changes to validated daily event aggregates. Old minute buckets are pruned on new accepted events after sixty minutes; inactive retained aggregates are excluded from the visible window. No raw event stream, visitor IDs, IPs or search terms are added. Anonymous callers and non-admin/MFA-less callers cannot read the report. The existing 5,000-event daily and 50 MiB ingestion budgets remain enforced.

The panel reports server enablement, cap state and last valid receipt. Admin enablement does not grant shopper consent. Public footer privacy controls expose the opt-in choice; DNT/GPC override it. The admin view itself is not measured. SQL regression fixtures in `tests/sql/live-activity.sql` are rolled back. Explicitly rejected batches may retry once after 750 ms; network errors are not retried because the server may already have accepted them.

“Suggest a deal” is discoverable in the desktop header, mobile navigation, listing callout and footer. Guests can preview required fields and open sign-in, but cannot submit or read private submissions. The form retains values on errors, explains limits, rejects credential-bearing source links and posts through the existing confirmed-account, three-per-day reviewed submission function.
