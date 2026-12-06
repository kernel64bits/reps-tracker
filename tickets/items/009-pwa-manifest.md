# 009 — PWA manifest

Status: done

Purpose: installable on the phone home screen.

Scope: `app/manifest.ts` (name, `display: standalone`, theme/background colors), icons (192, 512, maskable, apple touch). No service worker.

Acceptance:
- Lighthouse/DevTools shows a valid manifest and icons; "Add to home screen" opens standalone.

Dependencies: 001.

Validation: manifest and icons served (curl 200, display standalone). Not verified: Lighthouse or Add to home screen on a real phone.
