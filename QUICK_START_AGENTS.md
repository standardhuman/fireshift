# FireShift - Quick Start for Developer Agents

## Immediate Action Items

### Step 1: Start Docker Agent (URGENT)
```bash
# Agent 1 - DevOps/Docker Setup
cd /Users/brian/app-development/fireShift
git checkout -b feature/docker-setup

# Read your prompt in DEVELOPER_AGENT_PROMPTS.md (Agent 1 section)
# Complete Docker setup first - all other agents depend on this
```

### Step 2: Start Parallel Agents (After Docker is Ready)
```bash
# Agent 2 - Admin Interface
cd /Users/brian/app-development/fireShift
docker-compose up -d  # Use Docker setup from Agent 1
git checkout -b feature/admin-interface

# Agent 3 - Preference System
cd /Users/brian/app-development/fireShift
docker-compose up -d  # Use Docker setup from Agent 1
git checkout -b feature/preference-system

# Agent 4 - Scheduling Algorithm  
cd /Users/brian/app-development/fireShift
docker-compose up -d  # Use Docker setup from Agent 1
git checkout -b feature/scheduling-engine
```

### Step 3: Start Dependent Agents (After Prerequisites)
```bash
# Agent 5 - Schedule Display (wait for Agent 4 to be ~50% done)
cd /Users/brian/app-development/fireShift
docker-compose up -d
git checkout -b feature/schedule-display

# Agent 6 - Reporting (wait for Agent 5 to have basic functionality)
cd /Users/brian/app-development/fireShift
docker-compose up -d
git checkout -b feature/reporting-analytics
```

## Essential Files

1. **DEVELOPER_AGENT_PROMPTS.md** - Your detailed instructions
2. **PRD.md** - Product requirements and specifications
3. **AGENT_COORDINATION_GUIDE.md** - How to work with other agents

## Key Dependencies

```
Docker Agent (1)
    ├── Admin Interface (2)
    ├── Preference System (3)  
    └── Scheduling Algorithm (4)
            └── Schedule Display (5)
                    └── Reporting (6)
```

## Docker Commands You'll Need

```bash
# Start environment
docker-compose up -d

# View logs
docker-compose logs -f

# Run database migrations
docker-compose exec app npm run migrate

# Run tests
docker-compose exec app npm test

# Stop everything
docker-compose down
```

## Creating Your Pull Request

```bash
# When your feature is ready
git add .
git commit -m "feat(your-area): description of changes"
git push origin feature/your-branch-name

# Then create PR on GitHub with:
# - Clear description of changes
# - List of completed requirements
# - Any API documentation
# - Test results
```

## Questions?

- Check **AGENT_COORDINATION_GUIDE.md** for detailed workflows
- Review **API_CONTRACTS.md** (create if not exists) for endpoint documentation
- Coordinate with other agents on integration points