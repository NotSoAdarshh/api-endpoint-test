# aCAPTCHA-gated users API

Node 18+ and Express.

    npm install
    npm test
    npm start          # http://localhost:3000

## Deploy (Render, Railway, Fly or any Docker host)
Push this folder to a **private** GitHub repo (the corpus holds the answers) and create a web service.
Build command: `npm install`. Start command: `npm start`. Environment:

| Variable | Purpose | Default |
|---|---|---|
| TOKEN_SECRET | long random string for signing tokens | random per start |
| TRUST_PROXY | set to 1 behind the host's proxy | off (on in Dockerfile) |
| ROUND_SECONDS | time limit per round | 30 |
| STARTS_PER_10_MIN | attempts allowed per IP | 5 |

Run **one instance**: sessions live in memory. This is not for Vercel/serverless without moving them to Redis.

## Use
1. `POST /api/acaptcha/start` returns round 1.
2. `POST /api/acaptcha/answer` with `{"session_id","answer"}`, three times. The last returns a token.
3. `GET /api/users` with `Authorization: Bearer <token>`. One token, one fetch.

## Before real use
The starter corpus has one set. Anyone who has solved it can script it. Add private sets:
`ANTHROPIC_API_KEY=... npm run generate -- "clinical trials"`, read them, then delete `water-plant.json`.
