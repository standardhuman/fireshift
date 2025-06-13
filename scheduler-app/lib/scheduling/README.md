# Scheduling System

Core scheduling algorithm implementation for FireShift application.

## Features

- **Greedy Algorithm**: Fast initial schedule generation with preference-based scoring
- **Genetic Algorithm**: Advanced optimization using evolutionary computation
- **Hybrid Mode**: Combines greedy initialization with genetic optimization
- **Comprehensive Metrics**: Coverage, preference satisfaction, workload balance
- **Constraint Handling**: Experience requirements, skills matching, workload limits

## Quick Start

```typescript
import { ScheduleGenerator, SchedulingRequest, SchedulingOptions } from './index';

// Create scheduling request
const request: SchedulingRequest = {
  shifts: [/* your shifts */],
  leads: [/* your leads */],
  preferences: [/* lead preferences */],
  availabilities: [/* lead availabilities */],
  startDate: new Date(),
  endDate: new Date(),
};

// Configure options
const options: SchedulingOptions = {
  algorithm: 'hybrid', // 'greedy' | 'genetic' | 'hybrid'
  maxIterations: 100,
  timeoutMs: 30000,
};

// Generate schedule
const generator = new ScheduleGenerator();
const result = await generator.generateSchedule(request, options);

if (result.success) {
  console.log('Schedule generated:', result.schedule);
  console.log('Metrics:', result.metrics);
} else {
  console.error('Errors:', result.errors);
}
```

## Algorithm Details

### Greedy Scheduler
- Sorts shifts by priority
- Scores potential assignments based on:
  - Lead preferences (0-50 points)
  - Experience match (0-20 points)
  - Skills match (0-20 points)
  - Workload balance (0-10 points)
  - Team match bonus (0-10 points)

### Genetic Algorithm
- Population-based optimization
- Tournament selection
- Uniform crossover with repair
- Swap and replacement mutations
- Fitness based on coverage, preferences, and balance
- Convergence detection

## Types

Key interfaces include:
- `SchedulingRequest`: Input data (shifts, leads, preferences)
- `SchedulingOptions`: Algorithm configuration
- `SchedulingResult`: Output with schedule and metrics
- `ScheduleCandidate`: Individual schedule solution
- `ScheduleMetrics`: Performance measurements

## Extensibility

The system is designed for easy extension:
- Add new algorithms by implementing the same interface
- Extend constraint types and validation rules
- Customize fitness functions and scoring
- Add new optimization goals and metrics