# SaveHalf UI refresh

The storefront and admin workspace share rounded controls, restrained borders, soft neutral surfaces and the existing red bargain identity. Green identifies primary workspace actions and shopping tools. Typography uses the system sans-serif stack with no new font request or component library.

- `NativeUi.css` is the final application presentation layer after the existing stylesheet. It covers storefront navigation, hero, product cards, filters, planning entry points, overlays and mobile safe areas.
- Mobile navigation has labelled icons and a current-page state. The retailer strip scrolls within its own bounds.
- The existing modal accepts an optional `className`; Administration uses a wide desktop workspace and a full-height mobile view, preserving focus trapping, Escape, nested layers and restoration of focus.
- The admin workbench uses an icon sidebar on desktop and a scrollable section selector on mobile.
- Activity adds Today / 7 days / 30 days presets, four summary cards, an accessible SVG daily trend, privacy/quota context and source/audit panels. Missing dates contribute zero recorded events to the trend; no unique-visitor, conversion or comparison estimates are inferred.
- Activity tables provide local search, count sorting and 25-row pagination. CSV exports all matching loaded rows, rather than only the current page. The existing server-side group cap and complete metric totals remain unchanged.
- All activity, product, consent, permissions, source evidence and collection rules remain in their existing data paths.

Verification covers keyboard focus, visible table focus regions, reduced motion, WCAG AA contrast, overflow at 375 / 768 / 1280 pixels, storefront and admin rendering, activity interactions and the existing auth, shopping and meal-planning regression scripts. Dashboard development screenshots use isolated fixtures, never fabricated production activity.
