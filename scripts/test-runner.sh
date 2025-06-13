#!/bin/bash

# FireShift Test Runner Script
# Runs all tests with proper setup

set -e

echo "🧪 FireShift Test Runner"
echo "======================="

# Parse command line arguments
TEST_TYPE=${1:-"all"}
HEADLESS=${HEADLESS:-"true"}

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to run tests
run_tests() {
    local test_name=$1
    local test_command=$2
    
    echo -e "\n${YELLOW}Running ${test_name}...${NC}"
    
    if eval $test_command; then
        echo -e "${GREEN}✅ ${test_name} passed${NC}"
        return 0
    else
        echo -e "${RED}❌ ${test_name} failed${NC}"
        return 1
    fi
}

# Ensure we're in the right directory
cd scheduler-app

# Setup test database
echo "🗄️  Setting up test database..."
DATABASE_URL="file:./data/fireshift-test.db" npx prisma db push --force-reset
DATABASE_URL="file:./data/fireshift-test.db" npm run db:seed || echo "No seed script"

# Start the application in test mode
if [ "$TEST_TYPE" = "e2e" ] || [ "$TEST_TYPE" = "all" ]; then
    echo "🚀 Starting application for E2E tests..."
    DATABASE_URL="file:./data/fireshift-test.db" npm run build
    DATABASE_URL="file:./data/fireshift-test.db" npm run start &
    APP_PID=$!
    
    # Wait for app to be ready
    echo "⏳ Waiting for application to start..."
    sleep 10
    
    # Check if app is running
    if ! curl -s http://localhost:3000 > /dev/null; then
        echo -e "${RED}❌ Application failed to start${NC}"
        exit 1
    fi
fi

# Track test results
FAILED_TESTS=0

# Run tests based on type
case $TEST_TYPE in
    "unit")
        run_tests "Unit Tests" "npm run test:unit" || ((FAILED_TESTS++))
        ;;
    "integration")
        run_tests "Integration Tests" "npm run test:integration" || ((FAILED_TESTS++))
        ;;
    "e2e")
        run_tests "E2E Tests" "HEADLESS=$HEADLESS npm run test:e2e" || ((FAILED_TESTS++))
        ;;
    "auth")
        run_tests "Auth Tests" "HEADLESS=$HEADLESS npm run test:auth" || ((FAILED_TESTS++))
        ;;
    "admin")
        run_tests "Admin Tests" "HEADLESS=$HEADLESS npm run test:admin" || ((FAILED_TESTS++))
        ;;
    "all")
        run_tests "Unit Tests" "npm run test:unit" || ((FAILED_TESTS++))
        run_tests "Integration Tests" "npm run test:integration" || ((FAILED_TESTS++))
        run_tests "E2E Tests" "HEADLESS=$HEADLESS npm run test:e2e" || ((FAILED_TESTS++))
        ;;
    *)
        echo "Unknown test type: $TEST_TYPE"
        echo "Usage: $0 [unit|integration|e2e|auth|admin|all]"
        exit 1
        ;;
esac

# Cleanup
if [ ! -z "$APP_PID" ]; then
    echo "🛑 Stopping application..."
    kill $APP_PID 2>/dev/null || true
fi

# Summary
echo -e "\n📊 Test Summary"
echo "==============="
if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}All tests passed! 🎉${NC}"
    exit 0
else
    echo -e "${RED}${FAILED_TESTS} test suite(s) failed${NC}"
    exit 1
fi