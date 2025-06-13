# FireShift - Modern Shift Scheduling for Fire Departments

![Version](https://img.shields.io/badge/version-0.1.0-orange.svg)
![Next.js](https://img.shields.io/badge/Next.js-15.3.3-black.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

FireShift is a modern, web-based shift scheduling application designed specifically for fire departments. Built with the latest web technologies, it provides an intuitive interface for managing shifts, preferences, and schedules with a beautiful fire-themed design.

## Features

### Core Functionality
- **User Authentication**: Secure login/registration with JWT-based sessions
- **Shift Management**: View and manage different shift types (Grave, Morning, Noon, Swing)
- **Preference System**: Submit shift preferences and availability
- **Schedule Views**: Multiple viewing options (Calendar, List, Coverage, Personal)
- **Automated Scheduling**: AI-powered schedule generation with multiple algorithms
- **Admin Dashboard**: User management and system administration
- **Reporting & Analytics**: Comprehensive insights into scheduling patterns
- **Schedule Management**: Manual adjustments with auto-scheduling capabilities

### Technical Highlights
- **Modern Stack**: Next.js 15, React 19, TypeScript
- **Beautiful UI**: Fire-themed design with glass morphism effects
- **Database**: SQLite with Prisma ORM for type-safe database access
- **Authentication**: Custom JWT implementation with secure HTTP-only cookies
- **Responsive**: Mobile-friendly design that works on all devices
- **Performance**: Optimized with React Server Components
- **Scheduling Engine**: Advanced algorithms (Greedy, Genetic, Hybrid) for optimal scheduling
- **Constraint System**: Flexible validation for coverage, availability, fairness, and limits
- **Real-time Metrics**: Schedule quality scoring and improvement suggestions

## Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd fireShift/scheduler-app
```

2. Install dependencies:
```bash
npm install
```

3. Set up the database:
```bash
npx prisma generate
npx prisma db push
```

4. Seed the database with test data:
```bash
node prisma/seed.ts
```

5. Create an admin user:
```bash
node create-admin.js
```

6. Start the development server:
```bash
npm run dev
```

Visit `http://localhost:3000` to see the application.

### Test Credentials

**Admin User:**
- Email: `admin@fireshift.app`
- Password: `admin123`

**Regular Users:**
- Register with any email address
- Minimum 6 character password

## Project Structure

```
scheduler-app/
├── src/
│   ├── app/              # Next.js app directory
│   │   ├── api/          # API routes (including scheduling endpoints)
│   │   ├── (pages)/      # Page components
│   │   └── app.css       # Global styles
│   ├── components/       # Reusable components
│   │   └── schedule/     # Scheduling UI components
│   ├── lib/              # Utilities and services
│   └── contexts/         # React contexts
├── lib/
│   └── scheduling/       # Core scheduling engine
│       ├── algorithms/   # Scheduling algorithms
│       ├── constraints/  # Constraint validation
│       └── core/         # Core scheduling logic
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── seed.ts           # Database seeding
├── public/               # Static assets
├── tests/                # Comprehensive test suite
└── package.json          # Dependencies
```

## Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm test             # Run all tests
npm run test:unit    # Run unit tests
npm run test:e2e     # Run E2E tests
npm run lint         # Run ESLint
npm run typecheck    # Run TypeScript checks
npx prisma studio    # Open database GUI
```

## Key Technologies

- **Framework**: [Next.js 15](https://nextjs.org/) with App Router
- **UI**: [React 19](https://react.dev/) with TypeScript
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) + Custom CSS
- **Database**: [SQLite](https://www.sqlite.org/) + [Prisma ORM](https://www.prisma.io/)
- **Authentication**: Custom JWT with bcrypt
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Icons**: [Lucide React](https://lucide.dev/)

## Development Workflow

### Creating a New Feature

1. Create a feature branch:
```bash
git checkout -b feature/your-feature-name
```

2. Make your changes and commit:
```bash
git add .
git commit -m "feat: Add your feature"
```

3. Push and create a pull request:
```bash
git push origin feature/your-feature-name
```

### Database Changes

1. Modify `prisma/schema.prisma`
2. Apply changes:
```bash
npx prisma db push
npx prisma generate
```

## Documentation

- [Project Status](PROJECT_STATUS.md) - Current state and roadmap
- [Quick Reference](QUICK_REFERENCE.md) - Common commands and tips
- [Git Workflow](GIT_WORKFLOW.md) - Version control guidelines
- [API Contracts](API_CONTRACTS.md) - API endpoint documentation
- [Scheduling System](SCHEDULING_IMPLEMENTATION_COMPLETE.md) - Automated scheduling details
- [Docker Setup](DOCKER.md) - Containerization and deployment

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues and feature requests, please use the GitHub issue tracker.

---

Built with ❤️ and 🔥 by the FireShift team