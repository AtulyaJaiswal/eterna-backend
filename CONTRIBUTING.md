# Contributing Guide

Thank you for considering contributing to the Order Execution Engine!

## Development Setup

1. Fork and clone the repository
2. Install dependencies: `npm install`
3. Start infrastructure: `npm run docker:up`
4. Run migrations: `npm run migrate`
5. Start dev server: `npm run dev`

## Code Standards

### TypeScript

- Use strict mode
- Avoid `any` types when possible
- Properly type all function parameters and returns

### Testing

- Write tests for new features
- Maintain >70% code coverage
- Run tests before submitting PR: `npm test`

### Commit Messages

Follow conventional commits:
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `test:` Test additions/changes
- `refactor:` Code refactoring
- `chore:` Maintenance tasks

Example: `feat: add limit order support`

## Pull Request Process

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes
3. Add tests
4. Run linter: `npm run lint`
5. Run tests: `npm test`
6. Commit with conventional commits
7. Push and create PR
8. Wait for review

## Architecture Guidelines

### Adding New Order Types

1. Update `OrderType` enum in `src/types/index.ts`
2. Implement order logic in `src/services/order-queue.ts`
3. Add validation in `src/routes/order.routes.ts`
4. Write tests
5. Update documentation

### Adding New DEX Support

1. Create DEX adapter in `src/services/dex-adapters/`
2. Implement quote fetching
3. Update router to include new DEX
4. Add tests
5. Update README

## Questions?

Open an issue for discussion before starting major changes.
