# Travel Explore v2

Travel Explore v2 is a premium travel planning workspace built with `React`, `Vite`, and the current TravelExplore data layer.

## Local setup

1. Install dependencies with `npm install`
2. Copy `.env.example` to `.env.local`
3. Fill in your project values
4. Start the app with `npm run dev`

## Environment variables

Preferred app-facing keys:

```bash
VITE_TRAVEL_EXPLORE_APP_ID=your_app_id
VITE_TRAVEL_EXPLORE_APP_BASE_URL=https://your-project-instance.example.com
VITE_TRAVEL_EXPLORE_FUNCTIONS_VERSION=latest
```

Legacy compatibility keys are still supported if your environment still uses them:

```bash
VITE_BASE44_APP_ID=your_app_id
VITE_BASE44_APP_BASE_URL=https://your-project-instance.example.com
VITE_BASE44_FUNCTIONS_VERSION=latest
```

## Scripts

- `npm run dev` starts the local dev server
- `npm run build` creates the production build
- `npm run lint` checks the codebase
- `npm run typecheck` runs the project type check

## Deploy

The repo is ready for static deployment on Vercel or Netlify.

### Vercel

1. Import the repository in Vercel
2. Framework preset: `Vite`
3. Build command: `npm run build`
4. Output directory: `dist`
5. Add environment variables before deploying

### Netlify

1. Import the repository in Netlify
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Add environment variables before deploying

### Required production environment variables

```bash
VITE_TRAVEL_EXPLORE_APP_ID=your_app_id
VITE_TRAVEL_EXPLORE_APP_BASE_URL=https://your-project-instance.example.com
VITE_TRAVEL_EXPLORE_FUNCTIONS_VERSION=latest
```

If your integration still depends on the older provider naming, you can also set:

```bash
VITE_BASE44_APP_ID=your_app_id
VITE_BASE44_APP_BASE_URL=https://your-project-instance.example.com
VITE_BASE44_FUNCTIONS_VERSION=latest
```

## Notes

- The repo still uses the current SDK and Vite integration internally for data access.
- Project branding and environment naming have been updated for Travel Explore v2.
