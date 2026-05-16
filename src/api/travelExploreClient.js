import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';

const { appId, token, functionsVersion, appBaseUrl } = appParams;

const client = createClient({
  appId,
  token,
  functionsVersion,
  serverUrl: '',
  requiresAuth: false,
  appBaseUrl
});
import { base44 as firebaseBase44, app as firebaseApp, auth as firebaseAuth, db as firebaseDb } from './firebaseClient';

// Provide existing export names for compatibility
export const travelExplore = firebaseBase44;
export const base44 = firebaseBase44;
export const app = firebaseApp;
export const auth = firebaseAuth;
export const db = firebaseDb;

