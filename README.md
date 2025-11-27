# Order Execution Engine

A high-performance order execution engine for Solana DEX trading with intelligent routing between Raydium and Meteora, real-time WebSocket updates, and concurrent order processing.

## 🎯 Features

- **Market Order Execution**: Immediate execution at current market price
- **Smart DEX Routing**: Automatically routes to best price between Raydium and Meteora
- **Real-time Updates**: WebSocket streaming of order lifecycle (pending → routing → building → submitted → confirmed)
- **Concurrent Processing**: Handles up to 10 concurrent orders with 100 orders/minute throughput
- **Retry Logic**: Exponential backoff with up to 3 retry attempts
- **Mock Implementation**: Simulates DEX interactions with realistic delays and price variations

## 🏗️ Architecture

### Tech Stack

- **Runtime**: Node.js 18+ with TypeScript
- **Web Framework**: Fastify (with built-in WebSocket support)
- **Queue**: BullMQ + Redis
- **Database**: PostgreSQL (order history) + Redis (active orders)
- **Testing**: Jest with 70%+ coverage

### Order Type Choice: Market Orders

**Why Market Orders?**
Market orders provide immediate execution at the current market price, making them ideal for demonstrating the core routing and execution logic without the complexity of price monitoring or trigger conditions.

**Extension to Other Order Types:**
- **Limit Orders**: Add a price monitoring service that continuously checks market prices against target prices, triggering execution when conditions are met.
- **Sniper Orders**: Implement event listeners for token launches/migrations using Solana's account subscription mechanism, executing instantly when the target event is detected.

### System Flow

```
Client Request (HTTP POST)
    ↓
WebSocket Upgrade
    ↓
Order Validation & Creation
    ↓
BullMQ Queue (Redis)
    ↓
Worker Pool (10 concurrent)
    ↓
DEX Router (Raydium vs Meteora)
    ↓
Transaction Building & Execution
    ↓
WebSocket Status Updates
    ↓
PostgreSQL Persistence
```

## 📦 Installation

### Prerequisites

- Node.js 18+
- Docker & Docker Compose (for Redis & PostgreSQL)
- Git

### Setup

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd order-execution-engine
```

2. **Install dependencies**
```bash
npm install
```

3. **Start infrastructure (Redis & PostgreSQL)**
```bash
npm run docker:up
```

4. **Configure environment**
```bash
cp .env.example .env
# Edit .env if needed (defaults work for local development)
```

5. **Run database migrations**
```bash
npm run migrate
```

6. **Start the server**
```bash
# Development mode with hot reload
npm run dev

# Production mode
npm run build
npm start
```

The server will start on `http://localhost:3000`

## 🚀 API Usage

### Submit Order (HTTP → WebSocket)

**Endpoint**: `POST /api/orders/execute`

**Request Body**:
```json
{
  "type": "market",
  "tokenIn": "SOL",
  "tokenOut": "USDC",
  "amountIn": 100,
  "slippage": 0.01
}
```

**WebSocket Response Stream**:
```json
// 1. Initial acknowledgment
{
  "orderId": "uuid-here",
  "status": "pending",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "message": "Order received and queued"
}

// 2. Routing phase
{
  "orderId": "uuid-here",
  "status": "routing",
  "timestamp": "2024-01-01T00:00:00.200Z",
  "data": {
    "quotes": [
      {
        "dex": "raydium",
        "price": 1.002,
        "fee": 0.003,
        "estimatedOutput": 99.9,
        "priceImpact": 0.0012
      },
      {
        "dex": "meteora",
        "price": 1.005,
        "fee": 0.002,
        "estimatedOutput": 100.3,
        "priceImpact": 0.0009
      }
    ],
    "selectedDex": "meteora"
  }
}

// 3. Building transaction
{
  "orderId": "uuid-here",
  "status": "building",
  "timestamp": "2024-01-01T00:00:00.700Z"
}

// 4. Transaction submitted
{
  "orderId": "uuid-here",
  "status": "submitted",
  "timestamp": "2024-01-01T00:00:01.200Z"
}

// 5. Confirmed
{
  "orderId": "uuid-here",
  "status": "confirmed",
  "timestamp": "2024-01-01T00:00:03.500Z",
  "data": {
    "txHash": "5Kn...abc",
    "executedPrice": 1.004,
    "selectedDex": "meteora"
  }
}
```

### Get Order Details

**Endpoint**: `GET /api/orders/:orderId`

**Response**:
```json
{
  "id": "uuid-here",
  "type": "market",
  "tokenIn": "SOL",
  "tokenOut": "USDC",
  "amountIn": 100,
  "slippage": 0.01,
  "status": "confirmed",
  "selectedDex": "meteora",
  "executedPrice": 1.004,
  "txHash": "5Kn...abc",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:03.500Z"
}
```

### Get Order History

**Endpoint**: `GET /api/orders?limit=100`

### Get Queue Metrics

**Endpoint**: `GET /api/queue/metrics`

**Response**:
```json
{
  "waiting": 5,
  "active": 3,
  "completed": 142,
  "failed": 2
}
```

### Health Check

**Endpoint**: `GET /health/detailed`

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "services": {
    "database": "ok",
    "redis": "ok"
  }
}
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm test -- --coverage
```

**Test Coverage**: 10+ unit and integration tests covering:
- DEX routing logic
- Queue behavior and concurrency
- WebSocket lifecycle
- Order repository operations
- Error handling and retries

## 🔧 Configuration

Environment variables (`.env`):

```env
# Server
PORT=3000
HOST=0.0.0.0
NODE_ENV=development

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# PostgreSQL
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=order_execution
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres

# Queue
MAX_CONCURRENT_ORDERS=10
ORDERS_PER_MINUTE=100
MAX_RETRY_ATTEMPTS=3

# DEX
MOCK_MODE=true
SLIPPAGE_TOLERANCE=0.01
```

## 📊 DEX Routing Logic

The engine fetches quotes from both Raydium and Meteora in parallel and selects the DEX offering the best estimated output after fees and slippage.

**Raydium**:
- Fee: 0.3%
- Typical price impact: 0.1-0.3%

**Meteora**:
- Fee: 0.2%
- Typical price impact: 0.08-0.23%

The router compares `estimatedOutput = amountIn * price * (1 - fee)` and routes to the higher value.

## 🐳 Docker Deployment

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

## 📝 Postman Collection

Import the `postman_collection.json` file into Postman to test all endpoints.

## 🎥 Demo Video

[Link to YouTube demo video showing concurrent order processing and WebSocket updates]

## 🚢 Deployment

**Deployed URL**: [Your deployment URL here]

The application is deployed on [Render/Railway/Fly.io] with:
- Auto-scaling based on load
- PostgreSQL managed database
- Redis managed cache
- Health check monitoring

## 🔐 Security Considerations

- Input validation using Zod schemas
- SQL injection prevention via parameterized queries
- Rate limiting on queue (100 orders/minute)
- Graceful shutdown handling
- Error logging without sensitive data exposure

## 📈 Performance

- **Throughput**: 100 orders/minute
- **Concurrency**: 10 simultaneous orders
- **Latency**: ~3-4 seconds per order (including simulated execution)
- **Queue Processing**: Exponential backoff retry with 3 attempts

## 🛠️ Development

```bash
# Run linter
npm run lint

# Format code
npm run format

# Type check
npm run build
```

## 📄 License

MIT

## 👥 Author

[Your Name]

---

**Note**: This implementation uses mock DEX interactions for reliability and demonstration purposes. For production use with real Solana devnet/mainnet, integrate actual Raydium SDK (`@raydium-io/raydium-sdk-v2`) and Meteora SDK (`@meteora-ag/dynamic-amm-sdk`).
