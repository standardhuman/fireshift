# FireShift Developer Agent Prompts

## Overview

This document contains detailed prompts for multiple developer agents to work on the FireShift project in parallel. Each agent should work in their designated branch and coordinate through pull requests.

---

## Agent 1: DevOps/Docker Setup Engineer

**Branch:** `feature/docker-setup`

**Priority:** URGENT - Other agents depend on this

### Prompt:

You are tasked with setting up a complete Docker development environment for the FireShift project, a Next.js application with Supabase backend.

**Project Location:** `/Users/brian/app-development/fireShift`

**Objectives:**
1. Create a Docker Compose setup that includes:
   - Next.js development server with hot reload
   - Local Supabase instance (using Supabase CLI or Docker images)
   - PostgreSQL database with persistent volumes
   - Proper networking between services

2. Ensure the setup:
   - Works on macOS, Linux, and Windows
   - Includes environment variable management
   - Has proper volume mounts for development
   - Supports both development and production builds

3. Create necessary configuration files:
   - `Dockerfile` for the Next.js application
   - `docker-compose.yml` for orchestration
   - `docker-compose.prod.yml` for production variant
   - `.dockerignore` file
   - Update `.env.example` with all required variables

4. Documentation:
   - Update README with Docker setup instructions
   - Include troubleshooting section
   - Add commands for common tasks

**Technical Requirements:**
- Use Node 20+ Alpine images for smaller size
- Implement multi-stage builds for production
- Set up health checks for all services
- Configure proper logging
- Ensure database migrations run automatically

**Deliverables:**
- Working Docker setup that starts with `docker-compose up`
- All developers can clone and run with minimal setup
- CI/CD ready Dockerfile
- Comprehensive documentation

**Testing:**
- Verify setup works on fresh clone
- Test hot reload functionality
- Ensure database persists between restarts
- Validate production build

---

## Agent 2: Admin Interface Developer

**Branch:** `feature/admin-interface`

**Dependencies:** Docker setup from Agent 1

### Prompt:

You are tasked with building the complete admin interface for FireShift, focusing on shift lead management and shift configuration.

**Project Location:** `/Users/brian/app-development/fireShift`

**Objectives:**
1. Create admin authentication and authorization:
   - Add `is_admin` field to user profiles
   - Implement admin-only middleware
   - Create admin route protection

2. Build Shift Lead Management interface (`/admin/leads`):
   - List all shift leads with pagination
   - Add/Edit/Delete shift leads
   - Set required shifts per lead
   - Bulk import via CSV upload
   - Search and filter functionality

3. Build Shift Configuration interface (`/admin/shifts`):
   - View/Edit existing shifts
   - Modify positions required per shift
   - Set shift active/inactive status
   - Bulk operations for shift updates

4. Create Admin Dashboard (`/admin`):
   - Overview statistics
   - Quick actions menu
   - Recent activity log

**Technical Requirements:**
- Use Next.js 15 App Router with RSC where appropriate
- Implement with TypeScript and full type safety
- Use Tailwind CSS v4 for styling
- Follow existing UI patterns from the codebase
- Use Supabase for all data operations
- Implement proper error handling and loading states

**UI/UX Requirements:**
- Responsive design (mobile-first)
- Data tables with sorting/filtering
- Form validation with clear error messages
- Confirmation dialogs for destructive actions
- Toast notifications for user feedback

**Security Requirements:**
- Row Level Security (RLS) policies for admin-only access
- Input sanitization
- CSRF protection
- Audit logging for all admin actions

**Deliverables:**
- Fully functional admin interfaces
- Database migrations for new fields/tables
- Comprehensive error handling
- Loading and empty states
- Unit tests for critical functions

**Testing:**
- Test all CRUD operations
- Verify authorization works correctly
- Test CSV import with various file formats
- Ensure RLS policies are effective

---

## Agent 3: Preference System Developer

**Branch:** `feature/preference-system`

**Dependencies:** Docker setup from Agent 1

### Prompt:

You are tasked with building the shift preference submission system for FireShift, allowing shift leads to indicate their availability and preferences.

**Project Location:** `/Users/brian/app-development/fireShift`

**Objectives:**
1. Create Preference Submission Interface (`/preferences`):
   - Calendar view showing all available shifts
   - List view as alternative display option
   - Click/tap to set preference level:
     - Preferred (green)
     - Neutral (gray)
     - Not Preferred (yellow)
     - Not Available (red)
   - Visual indicators for preference status
   - Progress indicator showing completion

2. Implement preference management:
   - Auto-save functionality
   - Preference validation rules
   - Submission deadline enforcement
   - Confirmation before final submission

3. Build preference review page (`/preferences/review`):
   - Summary of all selections
   - Ability to modify before final submission
   - Export personal preferences as PDF

4. Create preference history (`/preferences/history`):
   - View past preference submissions
   - Copy preferences from previous periods

**Technical Requirements:**
- Optimistic UI updates for better UX
- Real-time sync using Supabase subscriptions
- Efficient data structure for preferences
- Mobile-optimized touch interactions
- Keyboard navigation support

**UI/UX Requirements:**
- Intuitive color coding system
- Drag-to-select multiple shifts
- Undo/redo functionality
- Clear visual feedback
- Accessibility compliant (WCAG 2.1 AA)

**Data Management:**
- Implement database constraints
- Prevent duplicate preferences
- Handle concurrent updates gracefully
- Validate against shift availability

**Deliverables:**
- Complete preference submission flow
- Calendar and list view components
- Preference review and confirmation
- Database queries optimized for performance
- Comprehensive test coverage

**Testing:**
- Test preference submission flow end-to-end
- Verify deadline enforcement
- Test on mobile devices
- Ensure data integrity

---

## Agent 4: Scheduling Algorithm Developer

**Branch:** `feature/scheduling-engine`

**Dependencies:** Docker setup from Agent 1

### Prompt:

You are tasked with implementing the core scheduling algorithm for FireShift that optimizes shift assignments based on preferences while meeting all constraints.

**Project Location:** `/Users/brian/app-development/fireShift`

**Objectives:**
1. Implement the scheduling algorithm:
   - Maximize satisfaction scores
   - Ensure all shifts are covered
   - Meet minimum shift requirements per lead
   - Respect availability constraints
   - Distribute shifts fairly

2. Create the algorithm architecture:
   - Separate algorithm logic from API
   - Support different optimization strategies
   - Allow for manual overrides
   - Provide progress feedback

3. Build API endpoints:
   - `/api/schedule/generate` - Generate new schedule
   - `/api/schedule/validate` - Validate a schedule
   - `/api/schedule/optimize` - Re-optimize existing schedule
   - `/api/schedule/stats` - Get schedule statistics

4. Implement satisfaction scoring:
   - Calculate individual satisfaction scores
   - Generate overall schedule metrics
   - Identify problematic assignments

**Technical Requirements:**
- Algorithm must handle 100+ leads efficiently
- Complete generation in under 60 seconds
- Use TypeScript for type safety
- Implement as Edge Functions or API routes
- Support incremental improvements

**Algorithm Approach:**
Consider using one or combination of:
- Constraint satisfaction problem (CSP) solver
- Genetic algorithm
- Simulated annealing
- Linear programming
- Greedy algorithm with backtracking

**Constraints to Implement:**
- Hard constraints (must satisfy):
  - No double-booking
  - Respect "Not Available"
  - Meet position requirements
  - Minimum shifts per lead
- Soft constraints (optimize):
  - Maximize "Preferred" assignments
  - Minimize "Not Preferred" assignments
  - Balance workload
  - Spread shifts across period

**Deliverables:**
- Working scheduling algorithm
- API endpoints with documentation
- Performance benchmarks
- Algorithm explanation document
- Comprehensive test suite

**Testing:**
- Unit tests for algorithm components
- Integration tests for API endpoints
- Performance tests with large datasets
- Edge case handling (no valid solution)
- Verification of constraint satisfaction

---

## Agent 5: Schedule Display & Export Developer

**Branch:** `feature/schedule-display`

**Dependencies:** Scheduling Algorithm from Agent 4

### Prompt:

You are tasked with building the schedule viewing and export functionality for FireShift, making schedules easy to read and distribute.

**Project Location:** `/Users/brian/app-development/fireShift`

**Objectives:**
1. Create Schedule Views:
   - **Calendar View** (`/schedule/calendar`):
     - Monthly/weekly/daily views
     - Color coding by shift type
     - Hover details for assignments
     - Print-friendly layout
   
   - **List View** (`/schedule/list`):
     - Sortable by date/lead/shift type
     - Filterable by various criteria
     - Bulk selection for exports
     - Pagination for large datasets

   - **Personal View** (`/schedule/my-schedule`):
     - Individual lead's assignments
     - Add to calendar buttons
     - Personal statistics

   - **Coverage View** (`/schedule/coverage`):
     - Visual coverage indicators
     - Identify gaps in coverage
     - Shift fulfillment status

2. Implement Export Functionality:
   - CSV export with customizable columns
   - PDF generation with branding
   - iCal/ICS files for calendar import
   - Email distribution system

3. Build Schedule Management (`/schedule/manage`):
   - Manual adjustment interface
   - Swap assignments between leads
   - Add/remove assignments
   - Lock/unlock schedules

**Technical Requirements:**
- Server-side rendering for initial load
- Client-side interactivity for filtering
- Efficient data fetching strategies
- Print CSS for physical schedules
- Real-time updates for changes

**Export Requirements:**
- Use libraries like react-pdf for PDF generation
- Implement worker threads for large exports
- Queue system for email distribution
- Template system for customization

**UI/UX Requirements:**
- Responsive grid layouts
- Intuitive navigation between views
- Loading states for data fetching
- Empty states with clear CTAs
- Keyboard shortcuts for power users

**Deliverables:**
- All schedule view components
- Export functionality for all formats
- Email distribution system
- Print stylesheets
- User documentation

**Testing:**
- Test all view types with various data sizes
- Verify export formats open correctly
- Test email delivery
- Performance test with large schedules
- Mobile responsiveness testing

---

## Agent 6: Reporting & Analytics Developer

**Branch:** `feature/reporting-analytics`

**Dependencies:** Schedule Display from Agent 5

### Prompt:

You are tasked with building comprehensive reporting and analytics for FireShift to provide insights into scheduling effectiveness and satisfaction.

**Project Location:** `/Users/brian/app-development/fireShift`

**Objectives:**
1. Create Analytics Dashboard (`/reports`):
   - Overall satisfaction metrics
   - Shift coverage statistics
   - Lead participation rates
   - Preference submission stats

2. Build Individual Reports (`/reports/leads`):
   - Per-lead satisfaction scores
   - Shift fulfillment progress
   - Historical performance
   - Comparative rankings

3. Implement Coverage Reports (`/reports/coverage`):
   - Shift fill rates
   - Hard-to-fill shift identification
   - Position utilization
   - Time-based coverage analysis

4. Create Preference Analytics (`/reports/preferences`):
   - Most/least preferred shifts
   - Preference conflict analysis
   - Submission timing patterns
   - Preference vs assignment correlation

**Technical Requirements:**
- Use chart libraries (Chart.js or Recharts)
- Implement data aggregation queries
- Cache computed metrics
- Export reports as PDF/CSV
- Real-time data updates

**Visualization Requirements:**
- Interactive charts and graphs
- Drill-down capabilities
- Customizable date ranges
- Comparison views
- Mobile-optimized displays

**Metrics to Calculate:**
- **Satisfaction Score Formula:**
  - Preferred shift assigned: +2 points
  - Neutral shift assigned: +1 point
  - Not Preferred assigned: -1 point
  - Average score per lead
- **Coverage Metrics:**
  - Fill rate percentage
  - Average positions per shift
  - Unfilled shift patterns
- **System Metrics:**
  - Algorithm performance
  - User engagement
  - System utilization

**Deliverables:**
- Complete reporting dashboard
- All report types implemented
- Export functionality
- Automated report generation
- Performance optimizations

**Testing:**
- Verify calculation accuracy
- Test with various data scenarios
- Performance test with large datasets
- Export format validation
- Mobile layout testing

---

## Coordination Guidelines

### Branch Strategy:
```bash
# Each agent creates their feature branch
git checkout -b feature/[branch-name]

# Regular commits and pushes
git add .
git commit -m "feat: [descriptive message]"
git push origin feature/[branch-name]

# Create PR when ready
```

### Docker Commands:
```bash
# Start development environment
docker-compose up -d

# View logs
docker-compose logs -f [service-name]

# Run database migrations
docker-compose exec app npm run migrate

# Access database
docker-compose exec db psql -U postgres -d fireshift

# Stop all services
docker-compose down
```

### Communication:
1. Use PR descriptions to document changes
2. Tag related agents in PR comments
3. Update the PRD with any scope changes
4. Document API changes clearly
5. Maintain backwards compatibility

### Testing Strategy:
1. Unit tests for business logic
2. Integration tests for API endpoints
3. E2E tests for critical user flows
4. Performance benchmarks
5. Accessibility audits

### Code Review Checklist:
- [ ] TypeScript types are comprehensive
- [ ] Error handling is robust
- [ ] Loading states are implemented
- [ ] Mobile responsive design
- [ ] Accessibility standards met
- [ ] Security best practices followed
- [ ] Documentation updated
- [ ] Tests are passing

---

## Priority Order:

1. **Agent 1** (DevOps/Docker) - Start immediately
2. **Agents 2, 3, 4** (Admin, Preferences, Algorithm) - Start after Docker setup
3. **Agent 5** (Schedule Display) - Start after Algorithm is 50% complete  
4. **Agent 6** (Reporting) - Start after Schedule Display is functional

## Success Criteria:

The project is complete when:
- All features from the PRD are implemented
- Test coverage exceeds 80%
- Performance benchmarks are met
- Documentation is comprehensive
- System handles 100+ leads efficiently
- User satisfaction scores average >75%