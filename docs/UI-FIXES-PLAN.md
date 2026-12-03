# UI fix plan and verification

The 4 December 2026 review found that product cards started approximately 4,031 CSS pixels below the top on a 390px phone, and 4,573px down at 320px. Primary navigation hid later actions in a horizontal scroller. Product cards had repeated catalogue copy and crowded tracking actions. Date presets lacked selection state; watchlists had no search or target-input error guidance. Shared dialogs scrolled their close button away and attempted to focus arbitrary inputs.

Implement this complete, bounded batch:

1. Group secondary shopping features into an accessible, closed-by-default **Shopping tools & savings** disclosure. Keep every existing feature available.
2. Shorten the mobile hero and retailer strip so shoppers reach products sooner.
3. Display all six main navigation actions on phones; mark the current page and keep home/Browse consistent with the product landing view.
4. Use horizontal category and product-type strips and a **Sources & location** disclosure to reduce filter clutter without removing controls or changing counts.
5. Standardise watch/chart actions across collected, uploaded-catalogue and provider cards; keep shopping and retailer actions distinct.
6. Remove repeated catalogue-price copy and keep product images, titles, prices and actions aligned in mixed-source grids.
7. Add sticky, adequately sized modal close controls and dynamic viewport/safe-area spacing, including shared admin dialogs.
8. Improve focus handling: preserve intentional autofocus, exclude hidden controls, include textareas, trap forward/backward Tab and restore the opener.
9. Add local watchlist search, target/verification filters and useful empty states, without adding network requests.
10. Explain invalid watch targets inline and prevent invalid targets from being marked met.
11. Give chart presets pressed state, date error associations and compact selected-range summaries; retain source dates and unknown gaps.
12. Protect touch targets, keyboard focus, native form sizing and bottom navigation spacing at narrow widths. Move the mobile assistant into a fifth native navigation button so it no longer covers product cards and with reduced motion.

Use the existing free-tier stack, native controls and CSS; no service or database changes. Validate with typechecking, lint, unit and UI regressions, browser checks at 320/390/768/1280px, keyboard/modal tests, accessibility scans, and production deployment verification. The baseline 390px automated accessibility scan found no WCAG A/AA violations in its tested state; this is not a claim of whole-site compliance.

## Implemented acceptance checks

All twelve changes are implemented. The regression suite includes watch-target validation, watch search/status/empty states, preset/date error associations, explicit retailer-search autofocus, hidden-control exclusion, textarea Tab trapping, Escape and opener-focus restoration. Browser checks cover 320, 390, 768 and 1280px, complete phone navigation, sticky closing after scrolling and invalid watch/date inputs. The tested main, chart and watchlist states have no automated WCAG A/AA violations; untested states are not certified. Product-data collection, publication eligibility, expiry rules, consent and backend permissions are unchanged.
