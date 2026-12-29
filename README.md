# AUREALIS AI Mobile — JARVIS Master Assistant

Node.js web app packaged for Render Docker runtime.

## Render configuration
- Runtime: Docker
- Dockerfile: `./Dockerfile`
- Health check: `/healthz`
- Region: Frankfurt

## Required environment variables
- `ADMIN_TOKEN`: long random secret used by the owner UI for pairing and approvals.
- `OPENAI_API_KEY`: optional until AI chat is enabled; store only in Render environment, never commit it.
- `OPENAI_MODEL`: optional, defaults to `gpt-4.1-mini`.

## Features in this initial deployable build
- Responsive AUREALIS JARVIS interface and wearable concept screen.
- Browser speech input/output where supported.
- Selectable agent personas: AUREALIS and Jaufrey, plus admin-created custom profiles.
- Spiritual avatar design presets and an avatar personality library.
- Conversation report generation from the active server-side conversation history.
- Chat API with optional OpenAI Responses API connection.
- One-time device pairing codes, device heartbeat and command polling API.
- Explicit approval queue for allowlisted commands.
- Health and status endpoints.

## Important limitations
This is a deployable first implementation, not a finished production device ecosystem. Agent profiles and generated reports currently live in server memory and reset on restart/redeploy; durable persistence requires an approved database connection. Conversation reports require a configured OpenAI API key. The ULTIMA site directory and cloud inventory have been updated, but the central PostgreSQL site_registry is only synchronized by the archive ingest path when the database and migration are available. State is currently in memory and resets on restart; configure a persistent database before relying on device enrollment/audit history. No native iOS companion, Wear OS app, smartwatch firmware, continuous screen streaming, arbitrary shell access, camera/microphone remote access or unrestricted device control is included. Only implement device actions on devices you own and authorize. Use TLS and keep `ADMIN_TOKEN` private.

## Local run
`npm start` then open `http://localhost:10000`.
