---
name: stlc
description: Software Testing Life Cycle (STLC) workflow for Nottaa. Covers requirement analysis, test planning, test design, environment setup, execution, defect tracking, and closure using Vitest and React Testing Library.
---

# STLC Skill — Nottaa

Follow the 7 STLC phases when creating or updating tests:

1. **Requirement Analysis**
   - List testable behaviors from `src/utils.js`, `src/App.jsx`, and `src/components/`.
   - Classify each scenario as unit (isolated function/component) or integration (multi-component + state + `localStorage`).
2. **Test Planning**
   - Tooling: Vitest + `jsdom` + `@testing-library/react` + `@testing-library/user-event` + `@testing-library/jest-dom`.
   - Directory layout:
     - `src/__tests__/unit/` — pure utilities and isolated components
     - `src/__tests__/integration/` — workspace workflows and SSDLC security regression tests
3. **Test Case Development**
   - Cover happy paths, empty/boundary inputs, error states, immutability, keyboard interactions (`Enter`, `Escape`), and responsive/theme state.
   - Mock heavy external editor surfaces (e.g., BlockNote inside `Editor`) only in integration tests that verify workspace state orchestration.
4. **Test Environment Setup**
   - Ensure `src/test/setup.js` registers `@testing-library/jest-dom/vitest`, cleans up DOM between tests, clears `localStorage`, and provides `crypto.randomUUID` if absent.
5. **Test Execution**
   - Run `npm run test:run` (single CI-friendly pass) or `npm test` (watch mode).
   - Confirm zero failed tests and no unexpected console warnings/errors from tested paths.
6. **Defect Reporting & Remediation**
   - For every failing test or newly discovered bug, record the reproduction steps and root cause before fixing.
7. **Test Closure**
   - Verify `npm run lint`, `npm run test:run`, and `npm run build` all pass and summarize coverage areas and remaining gaps (e.g., full browser E2E for BlockNote editor).
