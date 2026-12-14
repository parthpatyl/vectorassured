# VectorAssured

## Overview
Engineering change assurance interactive marketing site and 3D CAD risk propagation demonstrator built with Vite, TypeScript, Three.js, and `anime.js`.

## Technology Stack
- Vite `^8.4.0`
- TypeScript `~7.0.2`
- Three.js `0.187.0`
- `animejs` `5.0.1`
- Vitest + jsdom (dev/test)

## Architecture
- `src/state/`: Pure TypeScript UI state, scroll-step math, and E-Sign Freeze simulator state machine.
- `src/motion/`: `anime.js` v5 animation choreography with `prefers-reduced-motion` guard.
- `src/three/`: Three.js WebGL scenes (`heroStage.ts`, `droneAssembly.ts`), `EffectComposer` bloom, `AnimationMixer` clips, and GLSL shaders.
- `src/components/`: SVG Impact Graph, Weibull Stress–Strength plot, and PLM Boundary / E-Sign simulator UI.
- `docs/`: Semantic core (`semantic-core.yaml`), SDD artifacts (`proposal.md`, `design.md`, `audit-pdf-proposal.md`, `audit-pdf-design.md`, `specs/`), live-site scrape & audit (`live-site-scraped-content.md`, `live-site-company-audit.md`, `VectorAssured-Live-Site-Company-Audit.pdf`).
- `scripts/`: Deterministic audit PDF builder (`build_audit_pdf.py`) and TDD verification suite (`test_audit_pdf.py`).

## Key Specifications & Constraints
- Preserve `overflow-x: clip` on `body` so `.console-sticky` (`position: sticky`) locks properly.
- Keep `controls.enableZoom = false` on `#console-canvas` so mouse-wheel scrolling passes through to the `480vh` scroll runway.
- Always run `npm test` and `npm run build` before declaring any feature complete.
- PDF pipeline stack pinned: Python `3.14.7` stdlib, Google Chrome `158.0.8127.108` (`--headless --print-to-pdf --no-pdf-header-footer`), `PyMuPDF 1.28.2` (zero external package installs).
- Audit report integrity: preserve 100% of observed URLs, verbatim quotes, numbers, and undisclosed-gap findings from `docs/live-site-scraped-content.md`; enforce formal `/unslop` (`0` banned phrases, `0` structure flags).

## Useful Commands
- `npm run dev` — start local dev server
- `npm test` — run Vitest suite
- `npm run build` — run `tsc && vite build`
- `python -m unittest scripts/test_audit_pdf.py -v` — run audit PDF TDD suite
- `python scripts/build_audit_pdf.py` — build formal audit PDF
