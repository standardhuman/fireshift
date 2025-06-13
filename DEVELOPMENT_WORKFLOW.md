# FireShift Development Workflow

This document outlines the development workflow for the FireShift project.

## Table of Contents
- [Getting Started](#getting-started)
- [Development Environment](#development-environment)
- [Docker Workflow](#docker-workflow)
- [Testing](#testing)
- [Git Workflow](#git-workflow)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

## Getting Started

### Prerequisites
- Node.js 20+ and npm
- Docker and Docker Compose
- Git
- A code editor (VS Code recommended)

### Initial Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd fireShift
   ```

2. **Run the setup script**
   ```bash
   ./scripts/setup-dev.sh
   ```

   This script will:
   - Check Docker installation
   - Create necessary directories
   - Copy environment files
   - Install dependencies
   - Build Docker images
   - Initialize the database

3. **Configure environment**
   - Copy `.env.example` to `scheduler-app/.env.local`
   - Update the values as needed

## Development Environment

### With Docker (Recommended)

Start the full development environment:
```bash
docker-compose up
```

Services available:
- **Application**: http://localhost:3000
- **Prisma Studio**: http://localhost:5555 (run with `docker-compose --profile tools up prisma-studio`)
- **PostgreSQL**: localhost:5432 (optional, for future use)

### Without Docker

1. Navigate to the app directory:
   ```bash
   cd scheduler-app
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Generate Prisma client:
   ```bash
   npx prisma generate
   ```

4. Initialize database:
   ```bash
   npx prisma db push
   npm run db:seed
   ```

5. Start development server:
   ```bash
   npm run dev
   ```

## Docker Workflow

### Common Commands

```bash
# Start all services
docker-compose up

# Start in background
docker-compose up -d

# View logs
docker-compose logs -f app

# Rebuild images
docker-compose build

# Stop all services
docker-compose down

# Reset everything (including volumes)
docker-compose down -v

# Run tests in Docker
docker-compose --profile test up test

# Access Prisma Studio
docker-compose --profile tools up prisma-studio
```

### Production Build

```bash
# Build production image
docker build -t fireshift:prod --target runner .

# Run production container
docker run -p 3000:3000 -v $(pwd)/data:/app/data fireshift:prod
```

## Testing

### Test Scripts

We provide comprehensive test scripts for different scenarios:

```bash
# Run all tests
./scripts/test-runner.sh all

# Run specific test suites
./scripts/test-runner.sh unit
./scripts/test-runner.sh integration
./scripts/test-runner.sh e2e
./scripts/test-runner.sh auth
./scripts/test-runner.sh admin

# Run tests with visible browser
HEADLESS=false ./scripts/test-runner.sh e2e
```

### npm Scripts

```bash
# Run all tests
npm test

# Run specific test types
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:auth
npm run test:admin

# Run tests in Docker
npm run test:e2e:docker

# Watch mode for E2E tests
npm run test:e2e:watch
```

### Writing Tests

- **Unit Tests**: Place in `tests/unit/`
- **Integration Tests**: Place in `tests/integration/`
- **E2E Tests**: Place in `tests/e2e/`

Example test structure:
```javascript
const { TestHelpers, runTest, setupBrowser } = require('../utils/test-helpers');

async function runMyTests() {
  const { browser, page } = await setupBrowser(puppeteer);
  const helpers = new TestHelpers(page);
  
  await runTest('My test', async () => {
    await helpers.goto('/');
    await helpers.assertTextExists('Welcome');
  });
  
  await browser.close();
}
```

## Git Workflow

### Branch Strategy

- `main`: Production-ready code
- `develop`: Integration branch
- `feature/*`: New features
- `fix/*`: Bug fixes
- `hotfix/*`: Emergency fixes

### Commit Conventions

Follow conventional commits:
```
feat: Add user authentication
fix: Resolve database connection issue
docs: Update API documentation
test: Add E2E tests for admin panel
chore: Update dependencies
```

### Pull Request Process

1. Create feature branch:
   ```bash
   git checkout -b feature/my-feature
   ```

2. Make changes and commit:
   ```bash
   git add .
   git commit -m "feat: Add new feature"
   ```

3. Push to remote:
   ```bash
   git push origin feature/my-feature
   ```

4. Create pull request on GitHub
5. Wait for CI checks to pass
6. Request review from team members

## Deployment

### Staging Deployment

Automatic deployment to staging occurs on push to `main`:
- CI/CD pipeline runs tests
- Docker image is built
- Application is deployed to staging

### Production Deployment

1. Create a release tag:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

2. GitHub Actions will:
   - Run full test suite
   - Build production Docker image
   - Deploy to production
   - Create GitHub release

### Manual Deployment

```bash
# Build production image
docker build -t fireshift:latest .

# Push to registry
docker tag fireshift:latest your-registry/fireshift:latest
docker push your-registry/fireshift:latest

# Deploy (example with docker-compose)
docker-compose -f docker-compose.prod.yml up -d
```

## Troubleshooting

### Common Issues

**Port already in use**
```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>
```

**Database connection issues**
```bash
# Reset database
rm -rf scheduler-app/data/fireshift.db
cd scheduler-app
npx prisma db push
npm run db:seed
```

**Docker build fails**
```bash
# Clean Docker cache
docker system prune -a

# Rebuild without cache
docker-compose build --no-cache
```

**Tests failing**
```bash
# Check if app is running
curl http://localhost:3000/api/health

# Run tests with debug output
DEBUG=* npm run test:e2e

# Check test screenshots
ls -la scheduler-app/test-results/
```

### Debug Mode

Enable debug logging:
```bash
# For development
DEBUG=* npm run dev

# For tests
DEBUG=puppeteer:* npm run test:e2e
```

### Getting Help

1. Check existing documentation
2. Search issues on GitHub
3. Ask in team chat
4. Create a new issue with:
   - Problem description
   - Steps to reproduce
   - Error messages
   - Environment details

## Best Practices

1. **Always use Docker** for consistency
2. **Run tests before committing**
3. **Keep dependencies updated**
4. **Document significant changes**
5. **Follow code style guidelines**
6. **Use meaningful commit messages**
7. **Review your own PR first**
8. **Test in multiple browsers**

## Useful Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Docker Documentation](https://docs.docker.com)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [TypeScript Documentation](https://www.typescriptlang.org/docs)