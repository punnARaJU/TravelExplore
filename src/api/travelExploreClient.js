import { base44 as firebaseBase44, app as firebaseApp, auth as firebaseAuth, db as firebaseDb } from './firebaseClient';
import { uploadFile, invokeLLM } from './integrations';

// Provide existing export names for compatibility
export const travelExplore = firebaseBase44;
export const base44 = firebaseBase44;
export const app = firebaseApp;
export const auth = firebaseAuth;
export const db = firebaseDb;

// Shared integrations helpers for UI components.
export { uploadFile, invokeLLM };

