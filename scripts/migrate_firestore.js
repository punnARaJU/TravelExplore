/**
 * Migration script template: export your base44 data as JSON and use this script
 * to import into Firestore. Requires a Firebase service account JSON and
 * `npm install firebase-admin`.
 *
 * Usage:
 *   1. Place your `serviceAccountKey.json` at the repo root (or set path below).
 *   2. Run: `node scripts/migrate_base44_to_firestore.js data/export.json`
 */

const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

const serviceAccountPath = path.resolve(process.cwd(), process.env.SVC_ACCOUNT_PATH || 'serviceAccountKey.json');

if (!fs.existsSync(serviceAccountPath)) {
  console.error('Service account key not found at', serviceAccountPath);
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert(require(serviceAccountPath))
});

const db = admin.firestore();

async function importCollection(collectionName, items) {
  for (const item of items) {
    const id = item.id || undefined;
    const data = { ...item };
    delete data.id;
    if (id) {
      await db.collection(collectionName).doc(id).set(data);
    } else {
      await db.collection(collectionName).add(data);
    }
  }
}

async function main() {
  const argv = process.argv[2];
  if (!argv) {
    console.error('Usage: node migrate_base44_to_firestore.js <export.json>');
    process.exit(1);
  }
  const file = path.resolve(process.cwd(), argv);
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  // expected format: { Journey: [...], TripPhoto: [...], Traveler: [...] }
  for (const [collectionName, items] of Object.entries(raw)) {
    console.log('Importing', collectionName, items.length || 0);
    await importCollection(collectionName, items || []);
  }
  console.log('Import complete');
}

main().catch(err => { console.error(err); process.exit(1); });
