# FireShift Git Workflow

## 📌 Current Status
- **Current Branch**: `main`
- **Last Commit**: Merged MVP features including auth, UI redesign, and analytics
- **Latest Tag**: `v0.1.0` - Initial MVP release
- **Uncommitted**: None (all changes committed)

## 🌳 Branch Structure
```
main (current)
├── feature/admin-interface
├── feature/docker-setup
├── feature/preference-system
├── feature/reporting-analytics (merged)
├── feature/schedule-display
└── feature/scheduling-engine
```

## 📝 Commit Guidelines

### Commit Message Format
```
<type>: <subject>

<body>

<footer>
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Formatting, missing semicolons, etc
- `refactor`: Code change that neither fixes a bug nor adds a feature
- `test`: Adding missing tests
- `chore`: Maintain (deps, config, etc)

### Example
```bash
git commit -m "feat: Add user authentication

- Implement JWT-based sessions
- Add login/register pages
- Create auth middleware
- Update all routes to check auth

Closes #123"
```

## 🔄 Workflow

### Starting New Feature
```bash
# Update main
git checkout main
git pull origin main

# Create feature branch
git checkout -b feature/your-feature-name

# Work on feature
# ... make changes ...

# Commit frequently
git add .
git commit -m "feat: Description of change"
```

### Finishing Feature
```bash
# Ensure all changes committed
git status

# Push to remote
git push origin feature/your-feature-name

# Create PR or merge to main
git checkout main
git merge feature/your-feature-name
git push origin main
```

### Current State
```bash
# We're on main branch
# All MVP features merged
# Tagged as v0.1.0
# Ready for next feature development
```

## 🚫 Files Not Tracked (in .gitignore)
- `node_modules/` - Dependencies
- `prisma/dev.db` - Local database
- `test-results/` - Test screenshots
- `ui-analysis/` - Development screenshots
- `.env.local` - Environment variables
- `.next/` - Build output

## 📊 Recent Commits
```
6edb6f1 feat: Merge MVP features including auth, UI redesign, and analytics
e2eaa6a docs: Add git workflow documentation and update gitignore
f161727 feat: Major UI overhaul and authentication implementation
95d2a57 feat: Implement comprehensive reporting and analytics system
ce71ee3 Initial commit: FireShift project foundation
```

## 🎯 Next Steps for Version Control

1. **Merge Current Branch**
   ```bash
   git checkout main
   git merge feature/reporting-analytics
   git push origin main
   ```

2. **Create New Feature Branch**
   ```bash
   git checkout -b feature/preference-saving
   # or
   git checkout -b feature/scheduling-algorithm
   ```

3. **Clean Up Old Branches**
   ```bash
   git branch -d feature/reporting-analytics
   git push origin --delete feature/reporting-analytics
   ```

## 🔧 Useful Commands

```bash
# Check status
git status

# View commit history
git log --oneline --graph --all

# See what changed
git diff

# Stash changes temporarily
git stash
git stash pop

# Undo last commit (keep changes)
git reset --soft HEAD~1

# See remote info
git remote -v
```

## 🏷️ Tagging Releases
```bash
# Create annotated tag
git tag -a v0.1.0 -m "Initial release with auth"
git push origin v0.1.0
```

### Existing Tags
- **v0.1.0** - Initial MVP release (auth, UI, database)

## 📌 Important Notes
- Always pull before starting new work
- Commit often with meaningful messages
- Never commit sensitive data (.env files)
- Use feature branches for all new work
- Test before committing
- Update documentation with code changes