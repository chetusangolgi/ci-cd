# Broad Testing Lab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add runnable exercises for every test category in the approved lab design.

**Architecture:** Focused Jest suites test the real Express API and MongoDB. A readiness endpoint supports outage and container checks. HTTP smoke, k6 profiles, and workflows cover running images and deployed environments.

**Tech Stack:** Node.js 22, Jest, Supertest, MongoDB 7, Docker, k6, GitHub Actions.

---

### Task 1: API behavior tests

**Files:** `tests/api.test.js`, `tests/cart.test.js`, `src/app.js`.

- [x] Add table driven requests for invalid names, prices, quantities, and cart IDs; assert 400 and no cart writes.
- [x] Add concurrent checkout requests to the same cart; assert exactly one 200 and one 400.
- [x] Assert exact response keys and primitive types on add, view, checkout, and validation error.
- [x] Add hostile input and header cases; assert rejection or storage as inert text, with no exposed internals.
- [x] Add an unreachable Mongo client test that expects readiness 503 and API failure without an unhandled rejection.
- [x] Implement the smallest `/health` handler and request error handling needed for the failing tests.
- [x] Run `npm test`; expect all Jest suites to pass.

### Task 2: Running image test

**Files:** `tests/container-runtime.ps1`, `.github/workflows/ci.yml`, `README.md`.

- [x] Build the image with `docker build -t shopping-cart:ci .`; expect exit 0.
- [x] Start an isolated MongoDB and API container and run `tests/nightly-api.js` plus `/health` against the published port.
- [x] Clean up the isolated containers in `finally`; preserve existing Compose services.
- [x] Add a named CI runtime job and make the final aggregator depend on it.

### Task 3: Performance profiles

**Files:** `tests/checkout-load.js`, `tests/checkout-spike.js`, `tests/checkout-stress.js`, `tests/checkout-soak.js`, `README.md`, `.github/workflows/nightly.yml`.

- [x] Add a p95 latency threshold to baseline load while retaining correctness thresholds.
- [x] Add spike, stress, and bounded soak profiles that use unique carts and check status and total.
- [x] Run each profile locally against Compose; expect success, and record measured duration and latency.
- [x] Keep routine nightly bounded; document stress and soak as manual exercises.

### Task 4: Deployment and rollback lab

**Files:** `.github/workflows/cd.yml`, `README.md`.

- [x] Add post-deploy readiness and smoke requests after the existing webhook, gated by configured staging URL.
- [x] Document a local immutable-image rollback exercise and a real staging rollback runbook that verifies the previous digest.
- [x] Validate workflow syntax and run all feasible local checks.
