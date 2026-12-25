# Campus Split

A student-focused shared-expense tracker for hostel rooms, PGs and shared flats. Record who paid, split costs in Indian rupees, and see suggested settlements based on each member's recorded share.

## Features

- Email/password authentication and personal profiles
- Groups and member lookup by username
- Shared expenses, equal splits with exact paise rounding, update and delete controls
- Live balances, settlement suggestions and expense read receipts
- Light and dark themes and profile/security settings

## Tech stack

React, Vite, Tailwind CSS, Firebase Authentication and Cloud Firestore.

## Run locally

1. Install Node.js 20.19+ or 22.12+ (a current LTS release is recommended).
2. Run `npm ci`.
3. Create your own Firebase project and enable Email/Password Authentication and Cloud Firestore.
4. Copy `.env.example` to `.env.local` and fill in the Firebase web app configuration. Do not include service-account keys or admin credentials.
5. In a development Firebase project, review and deploy the provided Firestore rules before using the app.
6. Run `npm run dev` and open the URL printed by Vite.

## Checks

- `npm run lint`
- `npm test`
- `npm run build`

## Security and existing deployments

Firebase web configuration is not an authorization secret; access must be controlled by Firestore rules. Keep local environment files and deployment identifiers out of Git. The app validates equal shares before calculating balances and pauses settlement suggestions for inconsistent records. Firestore rules limit membership and document changes, but do not validate every individual share value or independently prove that an expense happened. Group members can add other members under the current membership model. The profile directory is visible to authenticated users.

The username reservation collection is new. Before deploying to a previously populated database, audit existing usernames, backfill reservations for existing profiles, and resolve duplicates. Test the proposed rules in a Firebase emulator or separate development project first. Do not deploy them to production until migration and end-to-end verification are complete.

## Contributing

Open an issue describing the problem or proposed feature, then submit a focused pull request with relevant tests. Never post real users' expense data or credentials.

## License

Released under the [MIT License](LICENSE). Third-party dependencies retain their respective licenses.
