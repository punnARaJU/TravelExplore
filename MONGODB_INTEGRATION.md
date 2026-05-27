# MongoDB Integration Guide — TravelExplore

## What was added

### Backend (`backend/src/`)

| File | Purpose |
|------|---------|
| `models/Journey.js` | Journey schema |
| `models/Traveler.js` | Traveler schema |
| `models/StoppingPoint.js` | Stopping-point schema |
| `models/AccommodationBooking.js` | Hotel/accommodation schema |
| `models/CabBooking.js` | Cab/ride schema |
| `models/Expense.js` | Expense tracking schema |
| `models/DailyActivity.js` | Daily itinerary activity |
| `models/PackingItem.js` | Packing list item |
| `models/index.js` | KanbanCard, TripPhoto, JourneyMessage, LiveLocation, ItineraryProposal, ItemComment, PhotoComment, PhotoLike, StopVote, Notification, NotificationPreference, UserProfile |
| `routes/crud.js` | Generic CRUD factory (`buildCrudRouter`) |
| `routes/journeyRoutes.js` | Journey CRUD + `/stats/summary` |
| `routes/entityRoutes.js` | All remaining entity routers with extra endpoints |
| `routes/index.js` | **Updated** – registers all 20 entity routes |

### Frontend (`src/api/`)

| File | Purpose |
|------|---------|
| `mongoClient.js` | Drop-in replacement for Firestore CRUD. Re-exports auth/upload helpers from `firebaseClient.js` unchanged. |

---

## API Endpoints

Every entity exposes standard CRUD at `/api/v1/<resource>`:

```
GET    /api/v1/<resource>          list (supports ?journey_id=, ?user_email=, ?sort=, ?order=, ?limit=, ?skip=)
GET    /api/v1/<resource>/:id      get one
POST   /api/v1/<resource>          create
PATCH  /api/v1/<resource>/:id      partial update
DELETE /api/v1/<resource>/:id      delete
```

### Special endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/journeys/stats/summary?created_by=email` | Aggregate journey count & budget by status |
| GET | `/api/v1/expenses/summary/:journey_id` | Expense totals grouped by category |
| POST | `/api/v1/itinerary-proposals/:id/vote` | Vote for/against a proposal (body: `{ vote, voter_email }`) |
| POST | `/api/v1/photo-likes/toggle` | Toggle like (body: `{ photo_id, user_email }`) |
| PATCH | `/api/v1/notifications/mark-read` | Mark all notifications read for a user (body: `{ user_email }`) |
| GET | `/api/v1/user-profiles/user/:user_id` | Get profile by user_id |
| PUT | `/api/v1/user-profiles/user/:user_id` | Upsert profile |

---

## Setup

### 1. Configure environment

Copy `.env.example` to `.env.local` and fill in your MongoDB URI:

```env
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/travel-explore
AUTH_TOKEN_SECRET=<long-random-string>
```

### 2. Install dependencies

```bash
cd backend
npm install
```

### 3. Start the backend

```bash
npm run dev   # or: node server.js
```

### 4. Switch frontend imports

Replace Firestore CRUD imports with the new client:

```js
// Before
import { Journey } from '../api/firebaseClient';

// After
import { getJourneys, createJourney, updateJourney, deleteJourney } from '../api/mongoClient';
```

Auth, file upload, and LLM helpers remain in `firebaseClient.js` and are re-exported from `mongoClient.js` so existing imports still work.

---

## Data Ownership

Every document stores a `created_by` field (user email). Set it in your frontend when creating records:

```js
await createJourney({
  title: 'Goa Trip',
  starting_point: 'Hyderabad',
  destination: 'Goa',
  created_by: currentUser.email,
});
```

Filter by owner when listing:

```js
const journeys = await getJourneys({ created_by: currentUser.email });
```
