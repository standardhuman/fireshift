# FireShift Agent Coordination Guide

## Quick Start for Project Manager

### 1. Initial Setup (Day 1)
```bash
# Clone the repository
cd /Users/brian/app-development/fireShift

# Start Agent 1 (DevOps/Docker) immediately
# Give Agent 1 the DEVELOPER_AGENT_PROMPTS.md file, specifically their section

# Agent 1 will create the Docker setup that all other agents need
```

### 2. Parallel Development Phase (Day 2-3)
Once Agent 1 completes Docker setup, start these three agents simultaneously:

```bash
# Agent 2 - Admin Interface
git checkout -b feature/admin-interface

# Agent 3 - Preference System  
git checkout -b feature/preference-system

# Agent 4 - Scheduling Algorithm
git checkout -b feature/scheduling-engine
```

### 3. Sequential Development Phase (Day 4-5)
After Agent 4 reaches ~50% completion:

```bash
# Agent 5 - Schedule Display & Export
git checkout -b feature/schedule-display

# Agent 6 - Reporting & Analytics (after Agent 5 has basic functionality)
git checkout -b feature/reporting-analytics
```

## Development Workflow

### Daily Standup Questions
1. What did you complete yesterday?
2. What are you working on today?
3. Any blockers or dependencies?
4. Any API changes other agents should know about?

### API Contract Management

Create a shared document `API_CONTRACTS.md` where agents document their endpoints:

```markdown
## Admin API (Agent 2)
- GET /api/admin/leads - List all shift leads
- POST /api/admin/leads - Create new lead
- PUT /api/admin/leads/:id - Update lead
- DELETE /api/admin/leads/:id - Delete lead

## Preference API (Agent 3)
- GET /api/preferences - Get user's preferences
- POST /api/preferences - Save preferences
- POST /api/preferences/submit - Final submission

## Schedule API (Agent 4)
- POST /api/schedule/generate - Generate new schedule
- GET /api/schedule/current - Get current schedule
```

### Database Migration Coordination

1. Each agent creates migrations in sequential order:
   ```bash
   # Agent 2 creates:
   supabase migration new admin_tables

   # Agent 3 creates:
   supabase migration new preference_updates

   # Etc.
   ```

2. Communicate any schema changes immediately
3. Pull other agents' migrations before creating new ones

### Dependency Management

```mermaid
graph LR
    A[Docker Setup] --> B[Admin Interface]
    A --> C[Preference System]
    A --> D[Scheduling Algorithm]
    D --> E[Schedule Display]
    E --> F[Reporting]
```

### Integration Points

#### Agent 2 ↔ Agent 3
- Shared user authentication
- Lead data structure
- Navigation components

#### Agent 3 ↔ Agent 4
- Preference data format
- Submission status tracking
- Validation rules

#### Agent 4 ↔ Agent 5
- Schedule data structure
- Assignment format
- Status indicators

#### Agent 5 ↔ Agent 6
- Data aggregation queries
- Export formats
- UI components

## Code Standards

### TypeScript Interfaces
Create shared types in `/types/index.ts`:

```typescript
export interface ShiftLead {
  id: string;
  name: string;
  email: string;
  required_shifts: number;
  is_active: boolean;
}

export interface Preference {
  lead_id: string;
  shift_id: string;
  preference_level: 'preferred' | 'neutral' | 'not_preferred' | 'not_available';
}

export interface ScheduleAssignment {
  id: string;
  shift_id: string;
  lead_id: string;
  position: number;
  created_at: string;
}
```

### Component Structure
```
/app
  /admin          (Agent 2)
    /leads
    /shifts
  /preferences    (Agent 3)
    /review
    /history
  /schedule       (Agent 5)
    /calendar
    /list
    /coverage
  /reports        (Agent 6)
    /leads
    /coverage
  /api
    /admin        (Agent 2)
    /preferences  (Agent 3)
    /schedule     (Agent 4)
    /reports      (Agent 6)
```

### Git Commit Convention
```bash
# Format: type(scope): description

feat(admin): add lead management interface
fix(preferences): resolve duplicate submission bug
docs(api): update schedule endpoint documentation
test(algorithm): add constraint validation tests
refactor(ui): extract common table component
```

## Testing Coordination

### Test Database
Each agent should use isolated test data:
- Agent 2: Test leads with IDs starting with 'test-admin-'
- Agent 3: Test preferences for specific test leads
- Agent 4: Use seed data for algorithm testing
- Agent 5: Use generated test schedules
- Agent 6: Use historical test data

### E2E Test Scenarios
Coordinate to avoid conflicts:
1. Agent 2 tests: 9am-11am
2. Agent 3 tests: 11am-1pm  
3. Agent 4 tests: 1pm-3pm
4. Agent 5 tests: 3pm-5pm
5. Agent 6 tests: 5pm-7pm

## Conflict Resolution

### Merge Conflicts
1. Always pull latest main before starting work
2. Resolve conflicts in feature branch
3. Test thoroughly after resolution
4. Request review from affected agent

### API Changes
1. Announce in team channel before changing
2. Version APIs when possible (/api/v1/, /api/v2/)
3. Maintain backwards compatibility
4. Update API_CONTRACTS.md immediately

### Database Conflicts
1. Coordinate migration numbers
2. Review schema changes as a team
3. Test migrations on fresh database
4. Document any RLS policy changes

## Progress Tracking

### GitHub Project Board
Create columns:
- Backlog
- In Progress  
- In Review
- Testing
- Done

### Daily Metrics
Track and report:
- Lines of code
- Test coverage
- Open PRs
- Completed features
- Blockers resolved

## Communication Channels

### Urgent Issues
1. Database is down
2. Blocking another agent
3. Security vulnerability found
4. Breaking API change needed

### Regular Updates
1. Feature completed
2. PR ready for review
3. Test results
4. Performance benchmarks

## Quality Checklist

Before marking any task complete:

- [ ] Code follows TypeScript best practices
- [ ] All tests passing (unit, integration, e2e)
- [ ] Documentation updated
- [ ] API contracts documented
- [ ] No console.log statements
- [ ] Error handling implemented
- [ ] Loading states added
- [ ] Mobile responsive
- [ ] Accessibility checked
- [ ] Security reviewed

## Docker Development Tips

### Common Commands
```bash
# View all agent logs simultaneously
docker-compose logs -f

# Restart specific service
docker-compose restart app

# Reset database
docker-compose down -v && docker-compose up -d

# Run migrations
docker-compose exec app npm run migrate

# Access PostgreSQL
docker-compose exec db psql -U postgres -d fireshift
```

### Performance Monitoring
```bash
# Check resource usage
docker stats

# Monitor database queries
docker-compose exec db pg_stat_activity
```

## Final Integration Checklist

Week 1 End:
- [ ] Docker environment running
- [ ] Admin can manage leads
- [ ] Leads can submit preferences
- [ ] Algorithm generates valid schedules

Week 2 End:
- [ ] Schedules display correctly
- [ ] Export functionality works
- [ ] Reports show accurate data
- [ ] Full system integration test passes

## Handoff Process

When an agent completes their work:

1. **Documentation**
   - Update README with feature details
   - Document all API endpoints
   - Add usage examples

2. **Testing**
   - Ensure >80% test coverage
   - Document test scenarios
   - Provide test data

3. **Code Review**
   - Request review from 2 other agents
   - Address all feedback
   - Merge to main after approval

4. **Knowledge Transfer**
   - 30-minute demo to team
   - Q&A session
   - Written handoff notes

## Success Metrics

The project succeeds when:
- All 6 agents complete their tasks
- Integration tests pass
- Performance benchmarks met
- User acceptance criteria satisfied
- Deploy to production ready