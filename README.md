# Nottaa

A minimal, block-based local note-taking workspace built with React, Vite, and BlockNote. Notes and preferences are stored locally in the browser (`localStorage`).

## Scripts

```bash
npm run dev       # Start local development server
npm run lint      # Run ESLint
npm run test      # Run Vitest in watch mode
npm run test:run  # Run unit, integration, and SSDLC security tests once
npm run build     # Build production bundle to dist/
npm run preview   # Preview production build locally
```

## Security & CI Workflows

- **CI** (`.github/workflows/ci.yml`): lint, tests, and production build on `main` and pull requests.
- **CodeQL** (`.github/workflows/codeql.yml`): JavaScript/TypeScript static security analysis.
- **SonarQube** (`.github/workflows/sonarqube.yml`): code quality & SAST (requires `SONAR_TOKEN` and `SONAR_HOST_URL` repository secrets).
- **CodeRabbit**: enable by installing the CodeRabbit GitHub App on the repository.

### Recommended Production HTTP Headers

Configure these headers at your static host / reverse proxy (directives like `frame-ancestors` cannot be enforced via `<meta>` tags):

```text
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

## Agent Skills

Project-local lifecycle skills live under `.agents/skills/`:
- `sdlc` — development lifecycle gates
- `stlc` — 7-phase testing workflow
- `ssdlc` — threat modeling, validation, and security checks
