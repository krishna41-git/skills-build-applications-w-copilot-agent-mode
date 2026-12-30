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

- Presentation tier decision: Build thin React route components that consume a shared API client, render explicit loading/empty/error states, and remain independent of Mongoose and Express details.
- Logic tier decision: Keep Express route handlers focused on HTTP validation and responses, delegating reusable domain queries and calculations to small TypeScript services.
- Data tier decision: Define Mongoose schemas with the required fields and validation first, then seed repeatable fixture data for local development and contract tests.
- Activity tracking approach: Validate `userId`, `teamId`, activity type, and minutes before querying or creating records; convert invalid IDs and missing references into deliberate 4xx responses. Compute `points` in the logic tier and store the submitted references plus `occurredAt`.
- Team management approach: Require a team name and mascot, retain submitted members, and expose a 400 response for missing required input. Keep team persistence in Mongoose and API mapping in the Express route/service layer.
- Leaderboard approach: Aggregate activity points by team, sort descending, and assign 1-based ranks in the logic tier. Return the API shape `{ teamName, totalPoints, rank }`.
- Workout suggestions approach: Look up the user by email, inspect recent activity patterns, and select a seeded workout whose focus matches the user's goal or recent activity. Return a user-facing reason describing the match.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Verifies Mongoose field requirements and relationships. Failures mean the data contract is incomplete or schema validation is missing.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Verifies HTTP validation, create/list behavior, leaderboard aggregation, and workout suggestions. Failures mean route/service behavior does not satisfy the API contract.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Verifies API rendering, route-specific loading/empty/error states, and the workout request for the selected user. Failures mean presentation behavior or API integration is incomplete.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Verifies backend TypeScript correctness. Failures mean the Express/Mongoose implementation has type or compilation errors.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Verifies frontend TypeScript correctness and the production Vite bundle. Failures mean the React integration or build configuration is incomplete.

Run the data tests before API tests, then frontend tests, and finish with both builds. A passing contract test for one tier does not prove the next tier is complete; rerun the relevant downstream suite after each implementation change.
