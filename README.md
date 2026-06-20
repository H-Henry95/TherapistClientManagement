# TherapistClientManagement

A therapist client management dashboard built with React and Vite. The app helps therapists track clients, session notes, appointments, and treatment goals using browser `localStorage` for persistence.

## Features

- Dashboard overview with active clients, total sessions, and upcoming appointments
- Client directory with search and status labels
- Add new clients with contact details and intake date
- Client detail view for session notes, appointments, and goals
- Local browser storage so data persists between visits

## Getting Started

Install dependencies:

```bash
npm install
```

Run the app locally:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Publish

The app is a static React site. Build the app and deploy the `dist/` folder to any static host.

## Notes

- All client data is stored locally in the browser and is not shared with any external service.
- This repository includes a Vite setup for development and production builds.
