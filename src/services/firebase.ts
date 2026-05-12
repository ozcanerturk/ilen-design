export { app } from './firebaseApp';
export { db } from './firebaseDb';
export { dbLite } from './firebaseDbLite';
// Note: `auth` is intentionally NOT re-exported here to keep `firebase/auth`
// (~110KB) out of the public storefront bundle. Admin-only modules must import
// directly from `./firebaseAuth`.
