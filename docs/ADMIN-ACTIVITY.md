# Admin activity tracker

Open Administration → Activity after signing in with admin MFA. Owners, delegated editors and viewers can read the report. Ordinary accounts and anonymous requests cannot read it, and private event tables remain inaccessible directly.

The tracker reuses the existing opt-in aggregate collector. It counts page/section views, visible-card impressions, product views, outbound clicks, saves, list/compare actions, feature usage, searches and zero-result categories. Category selection changes are recorded as feature/category events. Search text and personal browsing histories are never stored. Existing product tracking covers records in `deals`; separate catalogue advertisements and provider cards are not included in these product metrics.

Dates use Australia/Sydney. Filter by date, retailer and event, then export the displayed groups as CSV. Maximum 2,000 groups; daily/metric totals include all matching groups even when truncated. Site-wide events have no retailer attribution and disappear when filtering to a retailer. Counts are observations, not unique visitors, purchases or verified conversions. Historical clicks cannot be reconstructed.

The tab refreshes once per minute while visible. Errors remove stale results; request sequence guards prevent an older response from replacing a newer filter. Leaving the tab cleans up timers. Consent, privacy signals, admin pause, route and page visibility are rechecked before queued events send.

Operational sections show the current source status, latest 50 recorded collection runs, retained-product lifecycle counts and latest 50 admin changes. Collection history retains at most 30 rows per retailer for 14 days; admin changes and visitor aggregates retain 90 days under the existing retention jobs. Lifecycle counts cover `deals`, following expiry, future publication, active status and `current_deals` eligibility; advertisements/provider feeds are excluded. Operational snapshots do not change with the activity date/event filters. Admin changes span all retailers in the selected date range.

No service, billing plan, realtime subscription, quota or cron configuration was added or changed. The collector keeps its 5,000 accepted-event daily cap and existing batch/storage guards. Coverage depends on consent, privacy settings, blocking and budgets.

## Verification

- `npm run typecheck`, `npm run lint`, fixture-environment `npm run build`.
- `node --test tests/*.test.cjs`; `npm run test:ui` includes report/filter/empty/error/retry and legacy count regression.
- `tests/sql/admin-activity.sql` tests actual database permission/MFA checks, filtered aggregation, report cap with complete totals and authenticated wrapper access. All fixture writes are rolled back.
- To remove the feature, revert its frontend commit, then drop the public report wrapper before the two private activity functions. Existing event ingestion and retained analytics need not be removed.
