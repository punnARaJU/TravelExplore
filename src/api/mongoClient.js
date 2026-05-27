/**
 * mongoClient.js
 * Drop-in replacement for the Firestore CRUD helpers in firebaseClient.js.
 * All data reads/writes now go through the Express/MongoDB backend.
 *
 * Re-exports everything from firebaseClient.js that is NOT database-related
 * (auth, file upload, LLM helpers) so imports can be migrated gradually.
 */

// ─── Shared auth helpers (unchanged from firebaseClient) ──────────────────────
export {
  signIn,
  signUp,
  signOut,
  sendPasswordReset,
  resetPassword,
  getCurrentUser,
  onAuthChange,
  uploadFileToStorage,
  invokeLLM,
} from './firebaseClient';

// ─── Config ───────────────────────────────────────────────────────────────────
const API_BASE = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1'))
  .replace(/\/$/, '');
const AUTH_TOKEN_KEY = 'travel_explore_auth_token';

function getToken() {
  try { return localStorage.getItem(AUTH_TOKEN_KEY); } catch { return null; }
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body?.error?.message || `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.code = body?.error?.code;
    throw err;
  }

  if (res.status === 204) return null;
  return res.json();
}

// ─── Collection → API path mapping ───────────────────────────────────────────
const COLLECTION_MAP = {
  Journey: 'journeys',
  Traveler: 'travelers',
  StoppingPoint: 'stopping-points',
  AccommodationBooking: 'accommodation-bookings',
  CabBooking: 'cab-bookings',
  Expense: 'expenses',
  DailyActivity: 'daily-activities',
  PackingItem: 'packing-items',
  KanbanCard: 'kanban-cards',
  TripPhoto: 'trip-photos',
  JourneyMessage: 'journey-messages',
  LiveLocation: 'live-locations',
  ItineraryProposal: 'itinerary-proposals',
  ItemComment: 'item-comments',
  PhotoComment: 'photo-comments',
  PhotoLike: 'photo-likes',
  StopVote: 'stop-votes',
  Notification: 'notifications',
  NotificationPreference: 'notification-preferences',
  UserProfile: 'user-profiles',
};

function pathFor(entityName) {
  const p = COLLECTION_MAP[entityName];
  if (!p) throw new Error(`Unknown entity: ${entityName}`);
  return `/${p}`;
}

// ─── Query builder helper ─────────────────────────────────────────────────────
function buildQuery(filters = {}, options = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null) params.set(k, v);
  });
  if (options.sort) params.set('sort', options.sort);
  if (options.order) params.set('order', options.order);
  if (options.limit) params.set('limit', options.limit);
  if (options.skip) params.set('skip', options.skip);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

// ─── Core CRUD ────────────────────────────────────────────────────────────────

/**
 * List documents for an entity.
 * @param {string} entityName  e.g. 'Journey'
 * @param {object} filters     e.g. { journey_id: '...' }
 * @param {object} options     e.g. { sort: 'createdAt', order: 'desc', limit: 50 }
 * @returns {Promise<Array>}
 */
export async function listEntities(entityName, filters = {}, options = {}) {
  const qs = buildQuery(filters, options);
  const data = await apiFetch(`${pathFor(entityName)}${qs}`);
  return data?.items ?? data ?? [];
}

/**
 * Get a single document by ID.
 */
export async function getEntity(entityName, id) {
  return apiFetch(`${pathFor(entityName)}/${id}`);
}

/**
 * Create a new document.
 */
export async function createEntity(entityName, body) {
  return apiFetch(pathFor(entityName), {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/**
 * Update a document (PATCH – partial update).
 */
export async function updateEntity(entityName, id, body) {
  return apiFetch(`${pathFor(entityName)}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

/**
 * Delete a document by ID.
 */
export async function deleteEntity(entityName, id) {
  return apiFetch(`${pathFor(entityName)}/${id}`, { method: 'DELETE' });
}

// ─── Convenience wrappers ─────────────────────────────────────────────────────

// Journeys
export const getJourneys = (filters, opts) => listEntities('Journey', filters, opts);
export const getJourney = (id) => getEntity('Journey', id);
export const createJourney = (body) => createEntity('Journey', body);
export const updateJourney = (id, body) => updateEntity('Journey', id, body);
export const deleteJourney = (id) => deleteEntity('Journey', id);

// Travelers
export const getTravelers = (filters, opts) => listEntities('Traveler', filters, opts);
export const createTraveler = (body) => createEntity('Traveler', body);
export const updateTraveler = (id, body) => updateEntity('Traveler', id, body);
export const deleteTraveler = (id) => deleteEntity('Traveler', id);

// Stopping Points
export const getStoppingPoints = (filters, opts) => listEntities('StoppingPoint', filters, opts);
export const createStoppingPoint = (body) => createEntity('StoppingPoint', body);
export const updateStoppingPoint = (id, body) => updateEntity('StoppingPoint', id, body);
export const deleteStoppingPoint = (id) => deleteEntity('StoppingPoint', id);

// Accommodation Bookings
export const getAccommodationBookings = (filters, opts) => listEntities('AccommodationBooking', filters, opts);
export const createAccommodationBooking = (body) => createEntity('AccommodationBooking', body);
export const updateAccommodationBooking = (id, body) => updateEntity('AccommodationBooking', id, body);
export const deleteAccommodationBooking = (id) => deleteEntity('AccommodationBooking', id);

// Cab Bookings
export const getCabBookings = (filters, opts) => listEntities('CabBooking', filters, opts);
export const createCabBooking = (body) => createEntity('CabBooking', body);
export const updateCabBooking = (id, body) => updateEntity('CabBooking', id, body);
export const deleteCabBooking = (id) => deleteEntity('CabBooking', id);

// Expenses
export const getExpenses = (filters, opts) => listEntities('Expense', filters, opts);
export const createExpense = (body) => createEntity('Expense', body);
export const updateExpense = (id, body) => updateEntity('Expense', id, body);
export const deleteExpense = (id) => deleteEntity('Expense', id);
export const getExpenseSummary = (journeyId) =>
  apiFetch(`/expenses/summary/${journeyId}`);

// Daily Activities
export const getDailyActivities = (filters, opts) => listEntities('DailyActivity', filters, opts);
export const createDailyActivity = (body) => createEntity('DailyActivity', body);
export const updateDailyActivity = (id, body) => updateEntity('DailyActivity', id, body);
export const deleteDailyActivity = (id) => deleteEntity('DailyActivity', id);

// Packing Items
export const getPackingItems = (filters, opts) => listEntities('PackingItem', filters, opts);
export const createPackingItem = (body) => createEntity('PackingItem', body);
export const updatePackingItem = (id, body) => updateEntity('PackingItem', id, body);
export const deletePackingItem = (id) => deleteEntity('PackingItem', id);

// Kanban Cards
export const getKanbanCards = (filters, opts) => listEntities('KanbanCard', filters, opts);
export const createKanbanCard = (body) => createEntity('KanbanCard', body);
export const updateKanbanCard = (id, body) => updateEntity('KanbanCard', id, body);
export const deleteKanbanCard = (id) => deleteEntity('KanbanCard', id);

// Trip Photos
export const getTripPhotos = (filters, opts) => listEntities('TripPhoto', filters, opts);
export const createTripPhoto = (body) => createEntity('TripPhoto', body);
export const updateTripPhoto = (id, body) => updateEntity('TripPhoto', id, body);
export const deleteTripPhoto = (id) => deleteEntity('TripPhoto', id);

// Journey Messages
export const getJourneyMessages = (filters, opts) => listEntities('JourneyMessage', filters, opts);
export const createJourneyMessage = (body) => createEntity('JourneyMessage', body);
export const deleteJourneyMessage = (id) => deleteEntity('JourneyMessage', id);

// Live Locations
export const getLiveLocations = (filters, opts) => listEntities('LiveLocation', filters, opts);
export const createLiveLocation = (body) => createEntity('LiveLocation', body);
export const updateLiveLocation = (id, body) => updateEntity('LiveLocation', id, body);
export const deleteLiveLocation = (id) => deleteEntity('LiveLocation', id);

// Itinerary Proposals
export const getItineraryProposals = (filters, opts) => listEntities('ItineraryProposal', filters, opts);
export const createItineraryProposal = (body) => createEntity('ItineraryProposal', body);
export const updateItineraryProposal = (id, body) => updateEntity('ItineraryProposal', id, body);
export const deleteItineraryProposal = (id) => deleteEntity('ItineraryProposal', id);
export const voteOnProposal = (id, vote, voter_email) =>
  apiFetch(`/itinerary-proposals/${id}/vote`, {
    method: 'POST',
    body: JSON.stringify({ vote, voter_email }),
  });

// Item Comments
export const getItemComments = (filters, opts) => listEntities('ItemComment', filters, opts);
export const createItemComment = (body) => createEntity('ItemComment', body);
export const deleteItemComment = (id) => deleteEntity('ItemComment', id);

// Photo Comments
export const getPhotoComments = (filters, opts) => listEntities('PhotoComment', filters, opts);
export const createPhotoComment = (body) => createEntity('PhotoComment', body);
export const deletePhotoComment = (id) => deleteEntity('PhotoComment', id);

// Photo Likes
export const getPhotoLikes = (filters, opts) => listEntities('PhotoLike', filters, opts);
export const togglePhotoLike = (photo_id, user_email, user_name) =>
  apiFetch('/photo-likes/toggle', {
    method: 'POST',
    body: JSON.stringify({ photo_id, user_email, user_name }),
  });

// Stop Votes
export const getStopVotes = (filters, opts) => listEntities('StopVote', filters, opts);
export const createStopVote = (body) => createEntity('StopVote', body);
export const updateStopVote = (id, body) => updateEntity('StopVote', id, body);
export const deleteStopVote = (id) => deleteEntity('StopVote', id);

// Notifications
export const getNotifications = (filters, opts) => listEntities('Notification', filters, opts);
export const createNotification = (body) => createEntity('Notification', body);
export const markNotificationRead = (id) => updateEntity('Notification', id, { read: true });
export const markAllNotificationsRead = (user_email) =>
  apiFetch('/notifications/mark-read', {
    method: 'PATCH',
    body: JSON.stringify({ user_email }),
  });
export const deleteNotification = (id) => deleteEntity('Notification', id);

// Notification Preferences
export const getNotificationPreferences = (filters, opts) =>
  listEntities('NotificationPreference', filters, opts);
export const createNotificationPreference = (body) => createEntity('NotificationPreference', body);
export const updateNotificationPreference = (id, body) =>
  updateEntity('NotificationPreference', id, body);

// User Profiles
export const getUserProfile = (userId) => apiFetch(`/user-profiles/user/${userId}`);
export const upsertUserProfile = (userId, body) =>
  apiFetch(`/user-profiles/user/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
