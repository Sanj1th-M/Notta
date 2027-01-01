---
name: ssdlc
description: Secure Software Development Life Cycle (SSDLC) skill for Nottaa. Enforces threat modeling, OWASP Top 10 checks, input/storage validation, safe error handling, SAST/CI hygiene, and security regression testing.
---

# SSDLC Skill — Nottaa

Apply these security gates across design, implementation, testing, and CI:

1. **Threat Modeling (Client-Side Workspace)**
   - Primary trust boundary: `localStorage` (`nottaa:workspace:local` and `theme`) and user-supplied note names/content.
   - Key risks: DOM XSS, malformed JSON deserialization, control-character injection, deeply nested tree DoS, oversized payload exhaustion, error-message leakage, and unsafe CI permissions.
2. **Input & Storage Validation**
   - Validate every loaded tree node with `validateTreeNode` and normalize with `sanitizeTree`.
   - Enforce `sanitizeName` (strip C0/C1 control chars, trim, cap at 200 chars, fallback to `"Untitled"`).
   - Enforce `MAX_DEPTH = 20` and max file content length (`1,000,000` chars).
   - Accept only `"light"` or `"dark"` for persisted `theme`.
3. **XSS & Safe Rendering**
   - Avoid `dangerouslySetInnerHTML`, raw HTML interpolation, `eval`, or `new Function`.
   - Verify React text escaping handles `<script>`, `onerror=`, and `javascript:` strings safely in titles and tree nodes.
4. **Safe Error Handling**
   - `ErrorBoundary` must display generic fallback text and never expose raw error messages or stack traces in the DOM.
   - Storage read/write failures must fail gracefully without crashing the app.
5. **CI/CD & Supply Chain Hygiene**
   - GitHub Actions workflows must declare least-privilege `permissions:` and `persist-credentials: false`.
   - Never hardcode secrets, API keys, or tokens; read from GitHub Secrets only.
   - Keep CodeQL (`codeql.yml`) and SonarQube (`sonarqube.yml`) active on `main` and pull requests.
6. **Security Regression Testing**
   - Maintain `src/__tests__/integration/security.ssdlc.test.jsx` to verify sanitization, DoS caps, malformed storage recovery, and safe error rendering on every change.
