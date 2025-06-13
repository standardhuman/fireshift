# FireShift Quick Reference Guide

## 🚀 Quick Commands

### Start Development
```bash
npm run dev          # Start Next.js dev server (http://localhost:3000)
npx prisma studio    # Open database GUI
```

### Database Operations
```bash
npx prisma db push                # Apply schema changes
npx prisma generate              # Regenerate Prisma client
node prisma/seed.ts              # Seed database with test data
node create-admin.js             # Create admin user
```

### Testing
```bash
node test-auth-simple.js         # Test authentication flow
```

## 🔐 Test Accounts

### Admin User
- Email: `admin@fireshift.app`
- Password: `admin123`
- Has access to Admin panel

### Regular User
- Register any email at `/login`
- Min 6 character password
- Automatically creates ShiftLead profile

## 📁 Key Files to Know

### Authentication
- `/src/lib/auth.ts` - Auth utilities (hash, verify, sessions)
- `/src/app/api/auth/*` - Auth API routes
- `/src/middleware.ts` - Route protection

### Styling
- `/src/app/app.css` - Main styles (fire theme)
- Colors: Orange (#f97316), Red (#dc2626), Yellow (#fbbf24)

### Database
- `/prisma/schema.prisma` - Database schema
- `/prisma/dev.db` - SQLite database file

### Pages
- `/src/app/page.tsx` - Homepage
- `/src/app/login/page.tsx` - Auth page
- `/src/app/shifts/page.tsx` - Shifts list
- `/src/app/preferences/page.tsx` - User preferences
- `/src/app/admin/page.tsx` - Admin dashboard

## 🎨 UI Components

### Buttons
```jsx
<button className="btn btn-primary">Primary</button>
<button className="btn btn-ghost">Ghost</button>
```

### Cards
```jsx
<div className="card-glass">Glass effect card</div>
<div className="card">Regular card</div>
```

### Badges
```jsx
<span className="badge badge-success">Active</span>
<span className="badge badge-warning">Pending</span>
```

## 🔥 Fire Color Palette

### Gradients
- Primary: `from-orange-500 to-red-600`
- Secondary: `from-yellow-500 to-orange-500`
- Accent: `from-amber-500 to-orange-600`

### Shift Colors
- GRAVE: Amber (`from-amber-600 to-amber-700`)
- MORNING: Yellow/Orange (`from-yellow-500 to-orange-500`)
- NOON: Orange/Red (`from-orange-500 to-red-500`)
- SWING: Red (`from-red-500 to-red-600`)

## 🛠️ Common Tasks

### Add New Page
1. Create file in `/src/app/[page-name]/page.tsx`
2. Add navigation link in `/src/components/Navigation.tsx`
3. Add to public routes in `/src/middleware.ts` if needed

### Modify Database Schema
1. Edit `/prisma/schema.prisma`
2. Run `npx prisma db push`
3. Run `npx prisma generate`

### Create API Route
1. Create file in `/src/app/api/[route]/route.ts`
2. Import `getSession` from auth for protected routes
3. Export async functions: GET, POST, PUT, DELETE

### Debug Auth Issues
1. Check browser DevTools > Application > Cookies
2. Look for `fireshift-session` cookie
3. Check `/api/auth/session` response
4. Verify middleware.ts matcher config

## 🚦 Current Status
- ✅ Authentication working
- ✅ User registration/login
- ✅ Protected routes
- ✅ Session management
- ✅ Beautiful fire-themed UI
- ⏳ Preference saving
- ⏳ Scheduling algorithm
- ⏳ Real-time updates

## 📞 Support
- Errors? Check browser console first
- Database issues? Try `npx prisma studio`
- Auth problems? Delete cookies and try again
- UI broken? Check if Tailwind classes are compiling