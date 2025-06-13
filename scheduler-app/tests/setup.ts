// Global test setup for Jest
// Configure any global test settings, mocks, or utilities here

// Mock console methods for cleaner test output
const originalError = console.error;
const originalWarn = console.warn;

beforeAll(() => {
  // Suppress console errors/warnings during tests unless needed
  console.error = (...args: any[]) => {
    if (process.env.VERBOSE_TESTS) {
      originalError(...args);
    }
  };
  
  console.warn = (...args: any[]) => {
    if (process.env.VERBOSE_TESTS) {
      originalWarn(...args);
    }
  };
});

afterAll(() => {
  // Restore console methods
  console.error = originalError;
  console.warn = originalWarn;
});

// Extend Jest matchers
expect.extend({
  toBeValidSchedule(received) {
    const pass = received && 
                 received.assignments && 
                 Array.isArray(received.assignments) &&
                 received.fitness !== undefined &&
                 received.metrics !== undefined;
    
    return {
      message: () => `expected ${received} to be a valid schedule`,
      pass,
    };
  },
  
  toHaveValidMetrics(received) {
    const pass = received &&
                 typeof received.coverageRate === 'number' &&
                 typeof received.preferenceScore === 'number' &&
                 typeof received.workloadBalance === 'number' &&
                 typeof received.constraintViolations === 'number';
    
    return {
      message: () => `expected ${received} to have valid metrics`,
      pass,
    };
  }
});

// Global test utilities
(global as any).testUtils = {
  generateRandomId: () => Math.random().toString(36).substr(2, 9),
  createDateRange: (start: Date, hours: number) => ({
    start,
    end: new Date(start.getTime() + hours * 60 * 60 * 1000)
  }),
  sleep: (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
};

// Type declarations for custom matchers
declare global {
  namespace jest {
    interface Matchers<R> {
      toBeValidSchedule(): R;
      toHaveValidMetrics(): R;
    }
  }
}