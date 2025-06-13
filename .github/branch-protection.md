# Branch Protection Rules

This document outlines the branch protection rules that should be configured for the FireShift repository.

## Main Branch Protection

To set up branch protection for the `main` branch, configure the following rules in your GitHub repository settings:

### Settings → Branches → Add Rule

**Branch name pattern:** `main`

### Protect matching branches

✅ **Require a pull request before merging**
- ✅ Require approvals: 1
- ✅ Dismiss stale pull request approvals when new commits are pushed
- ✅ Require review from CODEOWNERS

✅ **Require status checks to pass before merging**
- ✅ Require branches to be up to date before merging
- **Required status checks:**
  - `Lint`
  - `Type Check`
  - `Build`
  - `E2E Tests`

✅ **Require conversation resolution before merging**

✅ **Require signed commits** (optional but recommended)

✅ **Include administrators**
- Ensures even admins follow the same rules

✅ **Restrict who can push to matching branches**
- Add specific users or teams who can push directly (emergency fixes only)

### Do not allow bypassing the above settings

This ensures that all code goes through proper review and testing.

## Feature Branch Rules

**Branch name pattern:** `feature/*`

### Suggested rules:
- ✅ Require pull request reviews
- ✅ Require status checks (Lint, Type Check)
- ❌ Do not require administrator enforcement

## Agent Branch Rules

**Branch name pattern:** `agent/*`

### Suggested rules:
- ✅ Require pull request reviews from designated agent coordinators
- ✅ Require status checks
- ✅ Automatically delete head branches after merge

## Implementation Steps

1. Go to your repository on GitHub
2. Click on "Settings" tab
3. Select "Branches" from the left sidebar
4. Click "Add rule"
5. Enter "main" as the branch name pattern
6. Configure the rules as specified above
7. Click "Create" to save the rule

## Additional Recommendations

1. **CODEOWNERS file**: Create a `.github/CODEOWNERS` file to automatically request reviews from specific team members for different parts of the codebase.

2. **Protected tags**: Consider protecting version tags (v*) to ensure only authorized users can create releases.

3. **Required PR templates**: Use pull request templates to ensure consistent information is provided.

4. **Automated security scanning**: Enable Dependabot and code scanning to catch vulnerabilities early.

## Emergency Override Process

In case of critical production issues:
1. Create a hotfix branch from main
2. Make minimal necessary changes
3. Create PR with "HOTFIX:" prefix
4. Get expedited review from senior team member
5. Merge with admin override if absolutely necessary
6. Document the override in the PR description

## Monitoring

Regularly review:
- PR merge times to ensure rules aren't causing bottlenecks
- Override usage to ensure it's not being abused
- Failed status checks to identify flaky tests

These rules help maintain code quality while enabling efficient development workflows.