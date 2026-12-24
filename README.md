<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/12aeb070-faa1-43e3-8d4d-bead616c8c8d

## Run Locally

**Prerequisites:** Bun 1.2.22 and Node.js 22


1. Install dependencies:
   `bun install --frozen-lockfile`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `bun run dev`

## Server persistence and deployment

The Express server uses the Firebase Admin SDK for permanent Firestore storage.
Configure `SESSION_SECRET` with a stable value of at least 32 characters and
provide either `FIREBASE_SERVICE_ACCOUNT_JSON` (a service account JSON secret)
or Application Default Credentials, plus the Firebase project ID when needed.
Do not expose Admin SDK credentials as `VITE_` variables.

Set `ADMIN_BOOTSTRAP_SECRET` to a strong random value of at least 32 characters
in the server environment before creating the first administrator. The first
administrator registration must supply this secret; without it, no account can
claim administrator privileges. Keep it out of client-side variables and remove
or rotate it after initial setup.

Gemini translation and speech share a server-enforced daily limit of 30 requests
per authenticated account by default. Set `GEMINI_DAILY_REQUEST_LIMIT` on the
server to a value from 1 to 1000 to change it. Usage is stored transactionally
in Firestore and resets at 00:00 UTC.

`firebase.json` binds `firestore.rules` to the default Firestore database.
Deploy the deny-all client rules to the configured project with
`firebase deploy --only firestore:rules --project "$FIREBASE_PROJECT_ID"`.
Verify the target project and deployment result in Firebase Console before
releasing. Firestore Admin SDK bypasses these rules, so Express authentication
and authorization remain mandatory for server-side access.

The server stores user records in `users`, one glossary term per document in `terms`, and glossary metadata in `system/glossary`.
`system/bootstrap` serializes first-administrator registration, while
`user_emails` maintains a transactional unique-email index. Favorites live at
`users/{userId}/favorites/default`. The app reads and writes shared glossary terms
through authenticated Express API endpoints backed by the Firebase Admin SDK;
administrator authorization is required for term changes.

Use `bun run build` as the Render build command and `bun run start` as the start
command. The project bundles its server as CommonJS for Node.js.
