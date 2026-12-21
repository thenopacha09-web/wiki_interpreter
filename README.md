<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/12aeb070-faa1-43e3-8d4d-bead616c8c8d

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Server persistence and deployment

The Express server uses the Firebase Admin SDK for permanent Firestore storage.
Configure `SESSION_SECRET` with a stable value of at least 32 characters and
provide either `FIREBASE_SERVICE_ACCOUNT_JSON` (a service account JSON secret)
or Application Default Credentials, plus the Firebase project ID when needed.
Do not expose Admin SDK credentials as `VITE_` variables.

Firestore client rules deny direct client access; authenticate and authorize
through the Express API. The server stores user records in `users`, one glossary
term per document in `terms`, and glossary metadata in `system/glossary`.
`system/bootstrap` serializes first-administrator registration, while
`user_emails` maintains a transactional unique-email index. Favorites live at
`users/{userId}/favorites/default` and are loaded from the server for each user.
The admin console can migrate a JSON backup (an array or an object with a
`terms` array); migration adds or updates terms while preserving each term's id
and fields. It leaves terms absent from the backup untouched. Reindexing rebuilds
the derived `term_search_index` without changing terms. Keep the existing Render
build and start commands unchanged; the project currently bundles its server as
CommonJS.
