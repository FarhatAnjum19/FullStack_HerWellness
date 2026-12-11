# HerWellness

The React frontend for the HerWellness wellness platform.

## Run locally

```bash
npm install
npm run dev
```

The frontend uses the backend at `http://localhost:5000` by default. To use a different backend URL, add `VITE_API_URL` to a local `.env` file in this folder.

## Build

```bash
npm run build
npm run preview
```

Sign-in, cycle journaling, mood tracking, yoga and meditation, meal planning, and the learning library are in `src/pages`. Shared navigation, dialogs, and notifications are in `src/components`.
