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
- Chat API with optional OpenAI Responses API connection.
- One-time device pairing codes, device heartbeat and command polling API.
- Explicit approval queue for allowlisted commands.
- Health and status endpoints.

## Important limitations
This is a deployable first implementation, not a finished production device ecosystem. State is currently in memory and resets on restart; configure a persistent database before relying on device enrollment/audit history. No native iOS companion, Wear OS app, smartwatch firmware, continuous screen streaming, arbitrary shell access, camera/microphone remote access or unrestricted device control is included. Only implement device actions on devices you own and authorize. Use TLS and keep `ADMIN_TOKEN` private.

## Local run
`npm start` then open `http://localhost:10000`.
