# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Use React 19 components under `src/components` and React Router routes for `/activities`, `/teams`, `/leaderboard`, and `/workouts`. Use `src/api/client.ts` for relative `/api` requests, with loading, empty, success, and accessible error states in every capability view.
- Logic tier decision: Keep Express routes thin in `src/routes/api.ts`. Put validation and data aggregation in explicit service functions in `src/services/octofitService.ts`; return deliberate 4xx responses for invalid requests.
- Data tier decision: Keep Mongoose schemas in `src/models` responsible for required fields and basic validation. Use the shared database configuration and seed stable demo records through `src/scripts/seed.ts` without deleting existing application or sentinel data.
- Activity tracking approach: Require valid, existing user and team IDs, an activity type, and positive minutes. Reject malformed or missing references with a 4xx; compute points from minutes, set `occurredAt`, and persist the activity.
- Team management approach: Require a name and mascot, default members to an empty array, and create teams through the team service. Preserve submitted team fields and expose member user IDs in API responses.
- Leaderboard approach: Aggregate activity `points` by team, sort totals from highest to lowest, and return `teamName`, `totalPoints`, and a 1-based `rank`.
- Workout suggestions approach: Resolve the URL email to a user, prefer workouts matching the user's fitness goal or recent activity focus, and include a reason tied to that match. Return a deliberate 4xx for an unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Verifies Mongoose required fields and idempotent seed behavior.
  - Failures mean the schemas or seed reconciliation need correction before API work.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Verifies activity/team validation, leaderboard ordering, and workout matching.
  - Failures mean a route or service contract is incomplete or returning the wrong status or payload.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Verifies API rendering, routing, loading/empty/error states, and the workout-user request.
  - Failures mean presentation behavior or shared API fetch handling does not meet the contract.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Verifies Express and Mongoose TypeScript code compiles without emitting output.
  - Failures indicate a type or TypeScript integration issue in the logic or data tier.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Verifies React and Vite TypeScript code builds into a deployable frontend bundle.
  - Failures indicate presentation, routing, or API-client build issues.
