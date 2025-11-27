# Deployment Guide

This guide covers deploying the Order Execution Engine to various platforms.

## Prerequisites

- Git repository with your code
- PostgreSQL database (managed service recommended)
- Redis instance (managed service recommended)

## Platform Options

### Option 1: Render.com (Recommended)

1. **Create a new Web Service**
   - Connect your GitHub repository
   - Select "Docker" as the environment
   - Set build command: `docker build -t order-engine .`
   - Set start command: `npm start`

2. **Add Environment Variables**
   ```
   NODE_ENV=production
   PORT=3000
   POSTGRES_HOST=<your-postgres-host>
   POSTGRES_PORT=5432
   POSTGRES_DB=order_execution
   POSTGRES_USER=<your-db-user>
   POSTGRES_PASSWORD=<your-db-password>
   REDIS_HOST=<your-redis-host>
   REDIS_PORT=6379
   REDIS_PASSWORD=<your-redis-password>
   ```

3. **Add PostgreSQL Database**
   - Create a PostgreSQL instance on Render
   - Copy connection details to environment variables

4. **Add Redis Instance**
   - Create a Redis instance on Render
   - Copy connection details to environment variables

5. **Deploy**
   - Render will automatically build and deploy
   - Run migrations: `npm run migrate`

### Option 2: Railway.app

1. **Create New Project**
   - Connect GitHub repository
   - Railway will auto-detect Node.js

2. **Add PostgreSQL Plugin**
   - Click "New" → "Database" → "PostgreSQL"
   - Railway auto-configures connection

3. **Add Redis Plugin**
   - Click "New" → "Database" → "Redis"
   - Railway auto-configures connection

4. **Configure Build**
   - Build Command: `npm run build`
   - Start Command: `npm start`

5. **Deploy**
   - Push to main branch to trigger deployment

### Option 3: Fly.io

1. **Install Fly CLI**
   ```bash
   curl -L https://fly.io/install.sh | sh
   ```

2. **Login and Initialize**
   ```bash
   fly auth login
   fly launch
   ```

3. **Configure fly.toml**
   ```toml
   app = "order-execution-engine"
   
   [env]
     NODE_ENV = "production"
     PORT = "3000"
   
   [[services]]
     internal_port = 3000
     protocol = "tcp"
   
     [[services.ports]]
       port = 80
       handlers = ["http"]
   
     [[services.ports]]
       port = 443
       handlers = ["tls", "http"]
   ```

4. **Add PostgreSQL**
   ```bash
   fly postgres create
   fly postgres attach <postgres-app-name>
   ```

5. **Add Redis**
   ```bash
   fly redis create
   ```

6. **Deploy**
   ```bash
   fly deploy
   ```

## Post-Deployment

### Run Migrations

```bash
# For Render/Railway
npm run migrate

# For Fly.io
fly ssh console
npm run migrate
```

### Verify Deployment

1. **Health Check**
   ```bash
   curl https://your-app-url.com/health/detailed
   ```

2. **Submit Test Order**
   ```bash
   curl -X POST https://your-app-url.com/api/orders/execute \
     -H "Content-Type: application/json" \
     -d '{
       "type": "market",
       "tokenIn": "SOL",
       "tokenOut": "USDC",
       "amountIn": 100,
       "slippage": 0.01
     }'
   ```

### Monitoring

- Set up logging aggregation (Datadog, LogDNA, etc.)
- Configure uptime monitoring (UptimeRobot, Pingdom)
- Set up error tracking (Sentry)

## Scaling

### Horizontal Scaling

- Increase number of web instances
- Ensure Redis and PostgreSQL can handle load
- Consider read replicas for PostgreSQL

### Vertical Scaling

- Increase instance size for higher throughput
- Adjust `MAX_CONCURRENT_ORDERS` based on resources

## Troubleshooting

### Database Connection Issues

```bash
# Check PostgreSQL connection
psql $DATABASE_URL

# Verify tables exist
\dt
```

### Redis Connection Issues

```bash
# Check Redis connection
redis-cli -h <host> -p <port> -a <password>
ping
```

### Queue Not Processing

- Check Redis is running
- Verify worker is started
- Check logs for errors

## Security Checklist

- [ ] Environment variables are set (not hardcoded)
- [ ] Database uses SSL/TLS
- [ ] Redis requires authentication
- [ ] HTTPS is enabled
- [ ] Rate limiting is configured
- [ ] Logs don't contain sensitive data
