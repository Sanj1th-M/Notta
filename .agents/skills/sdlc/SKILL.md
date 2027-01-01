---
name: sdlc
description: Software Development Life Cycle (SDLC) workflow for Nottaa. Guides planning, design, implementation, testing, review, and release gates for features and bug fixes.
---

# SDLC Skill — Nottaa

Follow these lifecycle phases sequentially for every feature, refactor, or bug fix:

1. **Requirements & Understanding**
   - Restate the exact goal and acceptance criteria before modifying code.
   - Ask clarifying questions if scope or UX intent is ambiguous.
2. **Design & Analysis**
   - Inspect existing modules (`src/utils.js`, `src/App.jsx`, `src/components/`) and state/persistence boundaries (`localStorage`).
   - Identify edge cases, accessibility impact, and responsive (desktop/mobile) behavior.
3. **Implementation**
   - Keep changes minimal and consistent with existing React 19 + Vite patterns.
   - Prefer pure, testable helper functions in `src/utils.js` for tree/data mutations.
   - Never hardcode secrets or introduce unnecessary dependencies.
4. **Verification (STLC Gate)**
   - Run `npm run lint`, `npm run test:run`, and `npm run build` before finishing.
   - Add or update unit and integration tests for every behavioral change.
5. **Security Check (SSDLC Gate)**
   - Apply the `ssdlc` skill checks to any input handling, storage parsing, rendering, or CI changes.
6. **Review & Delivery**
   - Open changes on a feature branch (never commit directly to `main`).
   - Rely on GitHub Actions CI, CodeQL, SonarQube, and CodeRabbit PR review before merging.
