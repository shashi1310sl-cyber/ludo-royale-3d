# Ludo Royale 3D — Online Multiplayer

A four-player online Ludo web app with private rooms, shareable invite links, real-time Socket.IO synchronization, Three.js 3D pawns and dice, and a responsive interface.

## Run locally
1. Install Node.js 18+.
2. Run `npm install` then `npm start`.
3. Open http://localhost:3000 in four browser sessions.
4. Create a private room and share its invite link with the other three players.

## Deploy on Render
Create a Render Web Service connected to this repository. Use build command `npm install` and start command `npm start`. Render will provide a public HTTPS URL.

Keep a single server instance because room state is stored in memory. Restarting the service clears active rooms. Persistent rooms and multi-instance hosting require a database or Redis adapter.

## Current scope
Includes core Ludo movement, captures, safe squares, exact finish and extra turns on six. Reconnect seat recovery, persistent room storage, spectators, matchmaking, anti-abuse rate limiting and advanced tournament rules are not included yet.