---
trigger: always_on
---

# Frontend Standards, Performance & Bilingual UX Rules

## 1. Zero-Bloat Static Architecture & Canonical Brand System
- Keep the site deployable as static assets from repository root (`.` -> `index.html` + `assets/` + `functions/`) with zero unapproved bundler or Node build step.
- Enforce official Price Point Outlet visual identity across every UI component:
  - **Logo & Mascot:** Use `/assets/logo.svg` for all full logo lockups and `/assets/mascot.jpg` (with `/assets/mascot.webp` `<picture>` source where appropriate) for standalone mascot placements, favicons, and fallback post graphics. Never substitute CSS-faked wordmarks or synthetic mascot graphics.
  - **Brand Colors:** `#ff1fa9` (Magenta), `#00d09c` (Mint), `#0a2540` (Deep Navy), `#ffde59` (Sunshine Yellow). Pair `#ffde59` and `#00d09c` fills with `#0a2540` ink (or render them as text/accents on `#0a2540` surfaces) to exceed WCAG AA contrast.
  - **Typography:** Google Fonts `Paytone One` (`font-weight: 400`, display headings) and `Bricolage Grotesque` (weights `400..800`, body, navigation, badges, and UI controls).
- Target sub-1.0s Largest Contentful Paint (LCP) on 4G mobile and desktop:
  - Avoid multi-megabyte inline `data:image/*` base64 blobs in `index.html`; store brand and facility images as optimized static WebP/AVIF/JPG/SVG assets in `/assets/` with explicit `width`, `height`, `decoding="async"`, and `fetchpriority="high"` on the hero visual.
  - Eliminate render-blocking runtime CSS/icon compilers where static prebuilt CSS and inline SVGs achieve identical styling.

## 2. Semantic Accessible HTML5 & Responsive Layout
- Use semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`) and proper heading hierarchy (`<h1>` -> `<h2>` -> `<h3>`).
- Design mobile-first (`390x844` baseline) scaling cleanly to desktop (`1440x900`) with zero horizontal overflow (`overflow-x`), minimum `44x44px` touch targets, and WCAG AA color contrast (`>= 4.5:1` body text).
- Include `rel="noopener noreferrer"` on all `target="_blank"` external Facebook and map links.

## 3. Bilingual (`EN` / `ES`) Dictionary Invariants
- Every static UI label, badge, CTA, schedule line, and compliance statement must carry a `data-i18n="<key>"` attribute.
- Every key in `i18n.en` must have a complete, natural Spanish counterpart in `i18n.es`—never leave untranslated English placeholders or missing keys.
- Update `<html lang="en|es">` dynamically when toggling language and persist user preference in `localStorage`.

## 4. Dual-Audience Trust & Conversion Balance
- **Institutional / Partner Reviewers (Discreet, Natural Placement — No Overt "Grant-Chasing" Language):** Embed corporate credentials naturally inside the Owner Story, Supplier/Commercial Desk, and Footer (`DP Productions Inc. DBA Price Point Outlet`, Virginia Woman-Owned Small Business, sole public founder **Amanda Fekete**—never mention Joe on-site, Suite E Retail Storefront at `7521-E Richmond Rd` vs. Suite 9 Warehouse at `7521 Richmond Rd, Suite 9, Williamsburg, VA 23188`, NAICS `459999` / `423990`, and charitable retail inventory partnerships with **Habitat for Humanity Peninsula & Greater Williamsburg ReStore** and **CHKD**).
- **Retail Shoppers (B2C):** Highlight 40–70% savings below retail every day (across inspected showroom shelves and treasure-hunt discount bins), exact operating hours (Thu–Sat 10:00 AM – 6:00 PM, Sun 10:00 AM – 5:00 PM, Mon–Wed Closed for warehouse intake), and live clickable Facebook product cards (`permalink_url`).
