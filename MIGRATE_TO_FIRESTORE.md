# Migrate Base44 data to Firestore

Steps to migrate existing Base44 data into Firestore:

1. Export your Base44 data as JSON, organized by entity name. Example format:

```json
{
  "Journey": [{ "id": "j1", "title": "Trip" , ... }],
  "TripPhoto": [{ "id": "p1", "journey_id": "j1", ... }]
}
```

2. Create a Firebase service account key for your project (Console → Project Settings → Service Accounts), download the JSON, and save it as `serviceAccountKey.json` at the repo root (or set `SVC_ACCOUNT_PATH`).

3. Install `firebase-admin` globally or in repo:

```bash
npm install firebase-admin
```

4. Run the migration script:

```bash
node scripts/migrate_base44_to_firestore.js path/to/export.json
```

Security notes:
- Keep `serviceAccountKey.json` private; do NOT commit it to source control.
- Run migration from a secure, trusted machine.

After migrating, verify collections in the Firebase console and update any client-side behaviors as needed.
