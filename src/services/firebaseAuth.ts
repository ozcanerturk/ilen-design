import { getAuth } from 'firebase/auth';
import { ensureAppCheck } from './firebaseAppCheck';
import { app } from './firebaseApp';

void ensureAppCheck();

export const auth = getAuth(app);
