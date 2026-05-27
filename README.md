**TravelBag**

**About**

TravelBag is a React + Vite travel planning app with Firebase/Base44 integration and an Express API scaffold for production backend modules.

This project contains everything you need to run your app locally.

**Edit the code in your local development environment**

Any change pushed to the repo will also be reflected in the Base44 Builder.

**Prerequisites:** 

1. Clone the repository using the project's Git URL 
2. Navigate to the project directory
3. Install dependencies: `npm install`
4. Install backend dependencies: `npm --prefix backend install`
5. Create an `.env.local` file and set the right environment variables
6. Create `backend/.env` from `backend/.env.example` when running the API locally

```
VITE_BASE44_APP_ID=your_app_id
VITE_BASE44_APP_BASE_URL=your_backend_url
VITE_API_BASE_URL=http://localhost:5000/api/v1

e.g.
VITE_BASE44_APP_ID=cbef744a8545c389ef439ea6
VITE_BASE44_APP_BASE_URL=https://my-to-do-list-81bfaad7.base44.app
```

Run the app: `npm run dev`

Run the frontend and backend together: `npm run dev:all`

Backend health check: `http://localhost:5000/health`

API module index: `http://localhost:5000/api/v1`

Run validation: `npm test`

This runs frontend linting, JS type checking, backend smoke tests, and the production frontend build.

**Production roadmap**

The current API exposes placeholders for the major production modules: auth, users, trips, bookings, payments, reviews, hotels, flights, buses, cabs, notifications, admin, and analytics. Implement these modules behind `/api/v1/*` as the database schema, payment gateway, travel supplier integrations, and admin workflows are added.

The project is now structured as a stabilized MVP scaffold, not a complete production travel platform. Production readiness still requires real database models, supplier integrations, payment reconciliation, admin workflows, monitoring, and compliance work.

**Publish your changes**

Open [Base44.com](http://Base44.com) and click on Publish.

**Docs & Support**

Documentation: [https://docs.base44.com/Integrations/Using-GitHub](https://docs.base44.com/Integrations/Using-GitHub)

Support: [https://app.base44.com/support](https://app.base44.com/support)
