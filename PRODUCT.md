# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

- **Manager / operations director** — the buyer and champion. Uses the dashboard only: approval and fulfillment times, shortage counts, daily usage, departments that request most, items below the minimum, and items nearing expiry. Buys outcomes and numbers, not tools.
- **Requester (department nurse)** — creates supply requests, follows their status, and cancels while pending. Speed is the priority: a request in three taps or fewer.
- **Approver (department manager)** — approves or rejects requests for their own department only; a rejection requires a reason.
- **Storekeeper** — fulfills approved requests fully or partially, records shortages, and receives stock.

## Product Purpose

A SaaS for private mid-sized hospitals (50–200 beds) to manage supply requests between departments and the main store, with a follow-up dashboard for the general manager / operations director. v0 covers one cycle only: request → approval → fulfillment → manager dashboard.

Success at day 90: a running pilot with before/after numbers, and a general manager ready to negotiate price.

## Positioning

v0 is deliberately limited to one operational cycle, four roles, and hospital-level isolation through `hospital_id`. There is no patient data in v0 — supplies and departments only.

## Operating Context

- Private hospitals with 50–200 beds.
- **Hypothesis, not fact:** departments currently request supplies on paper and WhatsApp, causing delays, shortages, and waste, while management cannot see the numbers. This still needs validation.
- Used on phones in the department and at the store; the same React Native codebase also runs on the web.
- Arabic and English from day one, with RTL and LTR.

## Capabilities and Constraints

- Roles: `requester`, `approver`, `storekeeper`, `manager`. Permissions are enforced on the server, never in the client.
- Request states: `pending_approval → approved → fulfilled | partially_fulfilled`, or `rejected`, or `cancelled`.
- Multi-tenant: every record carries `hospital_id` taken from the token.
- The nurse request flow must stay at three taps or fewer.
- Demo seed data covers two weeks of synthetic requests so the dashboard is not empty.
- Redesign constraint: no changes to the API, schema, or permissions; no buttons or numbers for features the system does not have.
- Visual redesign scope is `mobile/` only.

## Brand Commitments

- Calm, premium medical character with the approved blue palette; exact visual tokens live in `DESIGN.md`.
- Arabic and English are equal from the start; every screen must work in both directions.
- No patient imagery. Illustrations must be original or commercially licensed.

## Evidence on Hand

- Demo seed data only: two weeks of synthetic requests. No real hospital data, testimonials, case studies, or measured results yet.
- The paper/WhatsApp problem is an unvalidated hypothesis.
- Do not fabricate improvement percentages, customer claims, or metrics. The pilot baseline and metrics must be agreed in writing with the general manager before the pilot.

## Product Principles

1. Speed first for the nurse: three taps or fewer.
2. The manager buys numbers: the dashboard shows only data the API actually has.
3. One cycle only; anything outside it goes to `BACKLOG.md` instead of being built.
4. Every state change is auditable; the dashboard depends on `request_events`.
5. Arabic and English are first-class, not a later translation.
