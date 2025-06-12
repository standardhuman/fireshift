// Test script for analytics functionality
// Run with: npx tsx src/scripts/test-analytics.ts

import { AnalyticsService } from '../lib/analytics-service';

async function testAnalytics() {
  console.log('Testing Analytics Service...\n');

  try {
    const analyticsService = await AnalyticsService.create();

    // Test 1: Dashboard Metrics
    console.log('1. Testing Dashboard Metrics...');
    const dashboardMetrics = await analyticsService.getDashboardMetrics();
    console.log('Dashboard Metrics:', JSON.stringify(dashboardMetrics, null, 2));
    console.log('✓ Dashboard metrics retrieved successfully\n');

    // Test 2: Lead Satisfaction Scores
    console.log('2. Testing Lead Satisfaction Scores...');
    const leadScores = await analyticsService.getLeadSatisfactionScores();
    console.log(`Found ${leadScores.length} leads with satisfaction scores`);
    if (leadScores.length > 0) {
      console.log('Top 3 satisfied leads:');
      leadScores.slice(0, 3).forEach((lead, index) => {
        console.log(`  ${index + 1}. ${lead.lead_name}: Score ${lead.satisfaction_score} (${lead.satisfaction_percentage.toFixed(1)}%)`);
      });
    }
    console.log('✓ Lead satisfaction scores retrieved successfully\n');

    // Test 3: Coverage Statistics
    console.log('3. Testing Coverage Statistics...');
    const coverageStats = await analyticsService.getShiftCoverageStats();
    console.log(`Found ${coverageStats.length} shifts`);
    const fullyCovered = coverageStats.filter(s => s.is_fully_covered).length;
    const partiallyCovered = coverageStats.filter(s => !s.is_fully_covered && s.filled_positions > 0).length;
    const uncovered = coverageStats.filter(s => s.filled_positions === 0).length;
    console.log(`  Fully covered: ${fullyCovered}`);
    console.log(`  Partially covered: ${partiallyCovered}`);
    console.log(`  Uncovered: ${uncovered}`);
    console.log('✓ Coverage statistics retrieved successfully\n');

    // Test 4: Preference Analytics
    console.log('4. Testing Preference Analytics...');
    const preferenceAnalytics = await analyticsService.getPreferenceAnalytics();
    console.log(`Most preferred shifts: ${preferenceAnalytics.most_preferred.length}`);
    console.log(`Least preferred shifts: ${preferenceAnalytics.least_preferred.length}`);
    console.log(`Conflicts identified: ${preferenceAnalytics.conflict_analysis.length}`);
    console.log('✓ Preference analytics retrieved successfully\n');

    // Test 5: Coverage Analytics
    console.log('5. Testing Coverage Analytics...');
    const coverageAnalytics = await analyticsService.getCoverageAnalytics();
    console.log('Coverage by shift type:');
    coverageAnalytics.by_shift_type.forEach(type => {
      console.log(`  ${type.shift_type}: ${type.coverage_percentage.toFixed(1)}% (${type.filled_positions}/${type.total_positions})`);
    });
    console.log('✓ Coverage analytics retrieved successfully\n');

    console.log('All tests completed successfully!');
  } catch (error) {
    console.error('Test failed:', error);
    process.exit(1);
  }
}

// Run the tests
testAnalytics().catch(console.error);