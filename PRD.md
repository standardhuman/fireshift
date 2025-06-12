# FireShift Product Requirements Document (PRD)

## 1. Executive Summary

FireShift is a web-based shift scheduling application designed to optimize shift assignments for event management. The system balances shift lead preferences with operational requirements to create fair and satisfactory schedules while ensuring full coverage of all shifts.

## 2. Problem Statement

Manual shift scheduling for events is time-consuming and often results in:
- Dissatisfied shift leads assigned to non-preferred shifts
- Unbalanced workload distribution
- Difficulty tracking who has fulfilled their shift requirements
- No systematic way to collect and consider preferences
- Manual schedule creation prone to errors and bias

## 3. Solution Overview

FireShift provides an automated scheduling system that:
- Collects shift preferences from leads through an intuitive interface
- Uses optimization algorithms to generate schedules that maximize satisfaction
- Ensures all shifts are covered and requirements are met
- Provides clear visibility into schedules and fulfillment status
- Enables easy distribution of finalized schedules

## 4. User Personas

### 4.1 Administrator (Event Coordinator)
- **Role**: Manages the overall shift scheduling process
- **Goals**: Ensure all shifts are covered, maintain fairness, minimize complaints
- **Needs**: Define shift requirements, set lead obligations, generate optimal schedules

### 4.2 Shift Lead
- **Role**: Volunteers or staff members who lead shifts
- **Goals**: Work preferred shifts, meet requirements, maintain work-life balance
- **Needs**: Easy preference submission, clear schedule visibility, fulfillment tracking

## 5. Functional Requirements

### 5.1 Authentication & Authorization

#### 5.1.1 User Authentication
- Support email/password authentication
- Support OAuth providers (Google, GitHub)
- Secure session management
- Password reset functionality

#### 5.1.2 Role-Based Access
- **Administrator**: Full system access
- **Shift Lead**: Access to preference submission and personal schedule viewing

### 5.2 Admin Interface

#### 5.2.1 Shift Lead Management
- Add/edit/remove shift leads
- Set minimum required shifts per lead
- Bulk import leads via CSV
- View lead status and contact information

#### 5.2.2 Shift Configuration
- Define shift periods (start/end dates)
- Configure shift types and time slots
- Set position requirements per shift
- Modify shift details as needed

#### 5.2.3 Schedule Generation Controls
- Trigger schedule generation
- Set optimization parameters
- Preview generated schedules
- Manually adjust assignments if needed
- Approve and publish final schedules

### 5.3 Lead Preference Interface

#### 5.3.1 Preference Submission
- View all available shifts in calendar or list format
- Set preferences for each shift:
  - **Preferred**: Actively wants this shift
  - **Neutral**: Available but no strong preference
  - **Not Preferred**: Available but would rather avoid
  - **Not Available**: Cannot work this shift
- Save draft preferences
- Submit final preferences by deadline

#### 5.3.2 Preference Management
- Edit preferences until submission deadline
- View preference history
- Copy preferences from previous periods

### 5.4 Automated Scheduling

#### 5.4.1 Scheduling Algorithm
- **Optimization Goals**:
  - Maximize assignment of "Preferred" shifts
  - Minimize assignment of "Not Preferred" shifts
  - Never assign "Not Available" shifts
  - Distribute shifts fairly among leads
  - Ensure all shifts have required coverage

#### 5.4.2 Constraints
- Each lead must work minimum required shifts
- Respect availability constraints
- Prevent double-booking (one shift per lead per time slot)
- Maintain position requirements per shift

#### 5.4.3 Algorithm Performance
- Generate schedules for 100+ leads within 60 seconds
- Support re-generation with different parameters
- Provide generation progress feedback

### 5.5 Schedule Viewing & Export

#### 5.5.1 Schedule Display
- **Calendar View**: Visual monthly/weekly calendar
- **List View**: Sortable/filterable table format
- **Personal View**: Individual lead's assigned shifts
- **Coverage View**: See which positions are filled for each shift

#### 5.5.2 Export Capabilities
- **CSV Export**: For data analysis and backup
- **PDF Export**: For printing and distribution
- **Calendar Integration**: .ics files for calendar apps
- **Email Distribution**: Send schedules to leads

### 5.6 Reporting & Analytics

#### 5.6.1 Lead Summary Report
- Total shifts assigned vs. required
- Satisfaction score calculation:
  - +2 points for each "Preferred" shift assigned
  - +1 point for each "Neutral" shift assigned
  - -1 point for each "Not Preferred" shift assigned
  - Show average satisfaction per lead
- Shifts remaining to meet requirements

#### 5.6.2 Coverage Report
- Shift coverage status (filled/unfilled positions)
- Lead distribution across shift types
- Identification of hard-to-fill shifts

#### 5.6.3 Preference Analytics
- Most/least preferred shifts
- Preference submission rate
- Conflict analysis (high-demand shifts)

## 6. Non-Functional Requirements

### 6.1 Performance
- Page load times < 2 seconds
- Schedule generation < 60 seconds for 100+ leads
- Support 500+ concurrent users

### 6.2 Usability
- Mobile-responsive design
- Intuitive preference submission (< 5 minutes to complete)
- Clear visual indicators for shift status
- Accessible to users with disabilities (WCAG 2.1 AA)

### 6.3 Security
- Encrypted data transmission (HTTPS)
- Secure authentication with session timeouts
- Role-based access control
- Data encryption at rest
- GDPR compliance for user data

### 6.4 Reliability
- 99.9% uptime during critical scheduling periods
- Automated backups of all data
- Data integrity validation
- Graceful error handling

## 7. Technical Specifications

### 7.1 Technology Stack
- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Authentication, Realtime)
- **Hosting**: Vercel or similar JAMstack platform
- **Additional Services**: Email service for notifications

### 7.2 Data Model

#### Core Entities:
1. **shift_leads**: Lead profiles with requirements
2. **shifts**: Shift definitions with time and position details
3. **preferences**: Lead preferences for each shift
4. **schedule**: Final shift assignments
5. **audit_log**: Track all system changes

### 7.3 Integration Requirements
- Email service for notifications
- Calendar application exports
- CSV import/export functionality
- Optional: Slack/Discord notifications

## 8. User Interface Requirements

### 8.1 Design Principles
- Clean, minimalist interface
- Clear visual hierarchy
- Consistent interaction patterns
- Immediate feedback for user actions
- Mobile-first responsive design

### 8.2 Key Screens
1. **Dashboard**: Overview of schedule status and next actions
2. **Preference Submission**: Intuitive shift selection interface
3. **Schedule View**: Clear, readable schedule display
4. **Admin Panel**: Comprehensive management tools
5. **Reports**: Visual analytics and summaries

## 9. Implementation Phases

### Phase 1: Foundation (Completed)
- Basic authentication system
- Database schema
- Shift viewing functionality

### Phase 2: Core Functionality
- Admin interface for lead management
- Preference submission system
- Basic schedule viewing

### Phase 3: Scheduling Engine
- Implement optimization algorithm
- Manual adjustment capabilities
- Schedule approval workflow

### Phase 4: Export & Communication
- Export functionality (CSV, PDF)
- Email notifications
- Calendar integration

### Phase 5: Analytics & Polish
- Reporting dashboard
- Satisfaction scoring
- Performance optimizations
- UI/UX refinements

## 10. Success Metrics

### 10.1 Operational Metrics
- 100% shift coverage achieved
- < 5% of shifts require manual adjustment
- 90%+ of leads meet their requirements

### 10.2 User Satisfaction
- Average satisfaction score > 75%
- < 10% of leads request schedule changes
- 95%+ preference submission rate

### 10.3 Efficiency Metrics
- 80% reduction in scheduling time vs. manual process
- < 5 minutes for leads to submit preferences
- < 1 minute to generate complete schedule

## 11. Constraints & Assumptions

### 11.1 Constraints
- Must work within Supabase free tier limits initially
- No budget for external scheduling services
- Must be deployed by event date (August 2025)

### 11.2 Assumptions
- Shift leads have internet access and basic computer skills
- Shifts are predefined and don't change frequently
- All leads must work minimum shifts (no exceptions)
- One lead can only work one position per time slot

## 12. Future Enhancements

### 12.1 Version 2.0 Features
- Shift trading between leads
- Mobile native applications
- Advanced constraints (skills, certifications)
- Multi-event support
- Automated conflict resolution

### 12.2 Long-term Vision
- AI-powered preference prediction
- Integration with HR systems
- Real-time shift adjustments
- Comprehensive workforce management suite

## 13. Risks & Mitigation

### 13.1 Technical Risks
- **Risk**: Algorithm fails to find valid solution
- **Mitigation**: Fallback to manual assignment, constraint relaxation

### 13.2 User Adoption Risks
- **Risk**: Low preference submission rate
- **Mitigation**: Email reminders, simplified interface, incentives

### 13.3 Operational Risks
- **Risk**: Last-minute changes to shift requirements
- **Mitigation**: Flexible admin tools, quick re-generation capability

## 14. Appendix

### 14.1 Shift Types (Current Configuration)
- **Grave**: 00:00 - 06:00 (1 position)
- **Morning**: 06:00 - 12:00 (2 positions)
- **Noon**: 12:00 - 18:00 (2 positions)
- **Swing**: 18:00 - 00:00 (2 positions)

### 14.2 Glossary
- **Shift Lead**: Person responsible for leading/managing a shift
- **Position**: A slot within a shift that needs to be filled
- **Preference**: Lead's availability and desire for a specific shift
- **Satisfaction Score**: Metric measuring how well assignments match preferences
- **Coverage**: Whether all required positions for a shift are filled