# FireShift Scheduling System Test Suite

This directory contains comprehensive tests for the FireShift scheduling system, implementing >80% test coverage across all scheduling components.

## Test Structure

```
tests/
├── fixtures/
│   └── test-data-generator.ts     # Test data generation utilities
├── helpers/
│   └── test-helpers.ts            # Test helper functions and utilities
├── unit/
│   └── scheduling/
│       ├── ScheduleGenerator.test.ts              # Core schedule generator tests
│       ├── algorithms/
│       │   └── GreedyScheduler.test.ts           # Greedy algorithm tests
│       └── constraints/
│           └── ConstraintValidator.test.ts        # Constraint validation tests
├── integration/
│   └── scheduling-api.test.ts     # API endpoint integration tests
├── e2e/
│   └── schedule-generation.test.ts # End-to-end UI workflow tests
├── performance/
│   └── algorithm-benchmarks.test.ts # Performance benchmarks
├── setup.ts                       # Global test setup
└── simple.test.ts                 # Basic Jest verification
```

## Test Categories

### Unit Tests (`tests/unit/`)
- **ScheduleGenerator.test.ts**: Tests for the main scheduling orchestrator
  - Algorithm execution (greedy, genetic, hybrid)
  - Input validation
  - Error handling
  - Edge cases and stress tests
  
- **GreedyScheduler.test.ts**: Tests for the greedy scheduling algorithm
  - Assignment logic
  - Scoring mechanisms
  - Performance characteristics
  - Determinism validation

- **ConstraintValidator.test.ts**: Tests for constraint validation system
  - Individual constraint testing
  - Violation detection
  - Suggestion generation
  - Performance validation

### Integration Tests (`tests/integration/`)
- **scheduling-api.test.ts**: API endpoint testing
  - Request/response validation
  - Error handling scenarios
  - Performance under load
  - Concurrent request handling

### End-to-End Tests (`tests/e2e/`)
- **schedule-generation.test.ts**: Complete workflow testing
  - UI interaction flows
  - Schedule generation through browser
  - Authentication and authorization
  - Mobile responsiveness
  - Accessibility compliance

### Performance Tests (`tests/performance/`)
- **algorithm-benchmarks.test.ts**: Performance benchmarking
  - Algorithm scalability testing
  - Memory usage analysis
  - Quality vs. performance trade-offs
  - Stress testing and concurrent execution

## Test Data Generation

The test suite includes sophisticated test data generators:

### TestDataGenerator
- Generates realistic leads, shifts, and preferences
- Supports multiple scenarios (small, medium, large, conflicted, balanced)
- Configurable parameters for different test needs
- Realistic skill distributions and availability patterns

### Test Scenarios
- **Small**: 5 leads, 8 shifts - Quick validation tests
- **Medium**: 15 leads, 25 shifts - Standard functionality tests  
- **Large**: 30 leads, 50 shifts - Performance and scalability tests
- **Conflicted**: Low availability scenarios - Edge case testing
- **Balanced**: High availability scenarios - Optimal performance testing

## Running Tests

### Basic Commands
```bash
# Run all tests
npm test

# Run specific test suites
npm run test:unit              # Unit tests only
npm run test:integration       # Integration tests only
npm run test:e2e:scheduling    # E2E scheduling tests only
npm run test:performance       # Performance benchmarks

# Development utilities
npm run test:watch             # Watch mode for development
npm run test:coverage          # Generate coverage report
npm run test:scheduling        # All scheduling-related tests
```

### Test Configuration
- **Jest Configuration**: `jest.config.js`
- **Coverage Threshold**: 80% minimum for branches, functions, lines, statements
- **Test Timeout**: 30 seconds (configurable per test)
- **Setup Files**: Global test setup in `tests/setup.ts`

## Coverage Requirements

The test suite enforces minimum coverage thresholds:
- **Branches**: 80%
- **Functions**: 80% 
- **Lines**: 80%
- **Statements**: 80%

Coverage focuses on:
- `lib/scheduling/**/*.ts` - Core scheduling logic
- `app/api/schedule/**/*.ts` - API endpoints

## Test Utilities

### Custom Jest Matchers
- `toBeValidSchedule()` - Validates schedule structure
- `toHaveValidMetrics()` - Validates metric completeness

### Helper Functions
- Schedule creation and validation utilities
- Performance measurement tools
- Mock data generators
- API response helpers

## Performance Benchmarking

The performance test suite provides:
- Algorithm execution time analysis
- Memory usage tracking
- Scalability testing across different data sizes
- Quality vs. performance trade-off analysis
- Concurrent execution testing

### Benchmark Results Format
```
ALGORITHM PERFORMANCE BENCHMARK RESULTS

GREEDY ALGORITHM:
Scenario | Time (ms) | Memory (MB) | Assignments | Coverage | Fitness
---------|-----------|-------------|-------------|----------|--------
small    |     45.23 |        2.15 |          15 |    0.850 |   0.742
medium   |    156.78 |        5.42 |          42 |    0.825 |   0.718
large    |    423.15 |       12.88 |          87 |    0.798 |   0.695
```

## End-to-End Testing

E2E tests use Puppeteer for browser automation:
- Schedule management page interactions
- Calendar and list view navigation
- Authentication flow testing
- Mobile responsiveness validation
- Accessibility testing
- Error handling validation

### E2E Configuration
- **Browser**: Chromium (headless by default)
- **Viewport**: 1280x720 (desktop), 375x667 (mobile)
- **Base URL**: `http://localhost:3000` (configurable via `TEST_BASE_URL`)

## Development Guidelines

### Writing New Tests
1. Use descriptive test names following the pattern: "should [expected behavior] when [condition]"
2. Group related tests using `describe` blocks
3. Use test data generators for realistic scenarios
4. Include both positive and negative test cases
5. Test edge cases and error conditions

### Test Data Best Practices
- Use `TestDataGenerator` for consistent test data
- Prefer predefined scenarios over random data for repeatability
- Include boundary condition testing
- Test with both minimal and maximal data sets

### Performance Test Guidelines
- Always include baseline measurements
- Test across multiple data sizes
- Monitor memory usage
- Validate algorithmic complexity
- Include stress testing for production scenarios

## Continuous Integration

Tests are designed to run in CI/CD environments:
- No external dependencies required
- Configurable timeouts for different environments
- Comprehensive error reporting
- Performance regression detection
- Coverage reporting integration

## Troubleshooting

### Common Issues
1. **Tests timing out**: Increase timeout in test configuration
2. **Memory leaks**: Use `TestHelpers.deepClone()` for test isolation
3. **Flaky E2E tests**: Add explicit waits and retry logic
4. **Coverage gaps**: Check excluded files in Jest configuration

### Debug Mode
Set environment variables for verbose output:
```bash
VERBOSE_TESTS=true npm run test:unit
VERBOSE_E2E=true npm run test:e2e:scheduling
```

## Contributing

When adding new scheduling features:
1. Write tests first (TDD approach)
2. Ensure >80% coverage for new code
3. Add performance benchmarks for algorithms
4. Include integration tests for API changes
5. Update E2E tests for UI modifications