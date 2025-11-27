# Quick Setup Guide

This guide will help you get the Order Execution Engine running locally in under 5 minutes.

## Prerequisites

- Node.js 18+ installed
- Docker Desktop installed and running
- Git installed

## Step-by-Step Setup

### 1. Install Dependencies

```bash
npm install
```

This will install all required packages including:
- Fastify (web framework)
- BullMQ (queue management)
- PostgreSQL client
- Redis client
- TypeScript and testing tools

### 2. Start Infrastructure

Start PostgreSQL and Redis using Docker:

```bash
npm run docker:up
```

Wait for containers to be healthy (about 10-15 seconds).

### 3. Setup Database

Run database migrations to create tables:

```bash
npm run migrate
```

You should see: "Database migration completed successfully"

### 4. Start the Server

```bash
npm run dev
```

The server will start on `http://localhost:3000`

You should see:
```
🚀 Order Execution Engine running on http://0.0.0.0:3000
Environment: development
Mock Mode: true
```

## Verify Installation

### Test Health Endpoint

```bash
curl http://localhost:3000/health/detailed
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "...",
  "services": {
    "database": "ok",
    "redis": "ok"
  }
}
```

### Submit a Test Order

You can use the provided Postman collection or curl:

```bash
curl -X POST http://localhost:3000/api/orders/execute \
  -H "Content-Type: application/json" \
  -d '{
    "type": "market",
    "tokenIn": "SOL",
    "tokenOut": "USDC",
    "amountIn": 100,
    "slippage": 0.01
  }'
```

Note: For WebSocket testing, use a WebSocket client or the provided test scripts.

## Testing WebSocket Connection

Create a simple WebSocket test file `test-ws.js`:

```javascript
const WebSocket = require('ws');

const ws = new WebSocket('ws://localhost:3000/api/orders/execute');

ws.on('open', () => {
  console.log('Connected to WebSocket');
  
  // Send order
  ws.send(JSON.stringify({
    type: 'market',
    tokenIn: 'SOL',
    tokenOut: 'USDC',
    amountIn: 100,
    slippage: 0.01
  }));
});

ws.on('message', (data) => {
  console.log('Received:', JSON.parse(data.toString()));
});

ws.on('error', (error) => {
  console.error('WebSocket error:', error);
});
```

Run it:
```bash
node test-ws.js
```

## Running Tests

```bash
npm test
```

## Common Issues

### Port 3000 Already in Use

Change the port in `.env`:
```
PORT=3001
```

### Docker Containers Not Starting

```bash
# Stop and remove containers
npm run docker:down

# Start fresh
npm run docker:up
```

### Database Connection Error

Ensure PostgreSQL container is running:
```bash
docker ps | grep postgres
```

### Redis Connection Error

Ensure Redis container is running:
```bash
docker ps | grep redis
```

## Next Steps

1. Import `postman_collection.json` into Postman
2. Read the main `README.md` for detailed API documentation
3. Check `DEPLOYMENT.md` for production deployment
4. Review `CONTRIBUTING.md` if you want to contribute

## Stopping the Application

```bash
# Stop the server: Ctrl+C

# Stop Docker containers
npm run docker:down
```

## Environment Variables

Copy `.env.example` to `.env` if you need custom configuration:

```bash
cp .env.example .env
```

Default values work for local development.
