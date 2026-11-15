# Broad testing lab design

## Goal

Make the shopping cart a runnable learning lab for API boundaries, races, contracts, container startup, performance profiles, security behavior, outages, and deployment checks. Keep each exercise independent enough that a learner can see which category failed.

## Design

Keep the existing Express and MongoDB implementation. Add focused Jest suites for input boundaries, concurrent checkout, response shape, security behavior, and database failure. Add a `/health` readiness route that pings MongoDB and returns 503 when it is unavailable. Keep the existing add/view/checkout smoke flow.

Build an image and run it with MongoDB in CI, then call its HTTP smoke test. Give k6 separate load, spike, stress, and soak profiles. Bound nightly runtime and use modest thresholds so exercises are practical on a laptop; document that performance limits need calibration for a real host. Add a post-deploy smoke step to CD when deployment is enabled. Provide a local image swap and rollback exercise using immutable image tags. A real staging rollback needs a host and deployment mechanism and cannot execute until those exist.

## Safety and scope

All destructive test traffic uses unique disposable cart IDs. Mongo outage testing uses a separate unreachable connection; it does not stop the shared database. The existing uncommitted GST acceptance test remains intact. No new authentication feature is implied by security tests: the API is a disposable training service.

## Success criteria

`npm test` passes against local MongoDB; Docker runtime smoke passes; each k6 profile can run locally; CI names the new checks; nightly and CD smoke are wired to a real staging URL only when configured; README explains how to cause and interpret a failure in each category.
