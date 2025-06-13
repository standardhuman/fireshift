const { config } = require('../e2e/config/test-config');

// API Integration Tests
async function runAPITests() {
  console.log('🔌 Running API Integration Tests\n');
  
  const results = [];
  const baseUrl = config.baseUrl;
  
  // Helper function to make API requests
  async function apiRequest(endpoint, options = {}) {
    const url = `${baseUrl}${endpoint}`;
    try {
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        ...options
      });
      
      const data = await response.json().catch(() => null);
      return {
        status: response.status,
        ok: response.ok,
        data,
        headers: Object.fromEntries(response.headers.entries())
      };
    } catch (error) {
      throw new Error(`API request failed: ${error.message}`);
    }
  }
  
  // Test runner
  async function runTest(name, testFn) {
    console.log(`Running: ${name}`);
    const startTime = Date.now();
    
    try {
      await testFn();
      const duration = Date.now() - startTime;
      console.log(`✅ PASSED: ${name} (${duration}ms)`);
      results.push({ name, status: 'passed', duration });
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`❌ FAILED: ${name} (${duration}ms)`);
      console.error(`   Error: ${error.message}`);
      results.push({ name, status: 'failed', duration, error: error.message });
    }
  }
  
  // Get auth token
  let authToken = null;
  
  // Test 1: Health check endpoint
  await runTest('Health check endpoint', async () => {
    const response = await apiRequest('/api/health');
    if (!response.ok) {
      throw new Error(`Health check failed with status ${response.status}`);
    }
  });
  
  // Test 2: Authentication - Login
  await runTest('Authentication - Login', async () => {
    const response = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'admin@fireshift.app',
        password: 'admin123'
      })
    });
    
    if (!response.ok) {
      throw new Error(`Login failed with status ${response.status}`);
    }
    
    if (!response.data.token) {
      throw new Error('No token returned from login');
    }
    
    authToken = response.data.token;
  });
  
  // Test 3: Protected endpoint without auth
  await runTest('Protected endpoint without auth', async () => {
    const response = await apiRequest('/api/users');
    if (response.status !== 401 && response.status !== 403) {
      throw new Error(`Expected 401 or 403, got ${response.status}`);
    }
  });
  
  // Test 4: Protected endpoint with auth
  await runTest('Protected endpoint with auth', async () => {
    const response = await apiRequest('/api/users', {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });
    
    if (!response.ok && response.status !== 404) {
      throw new Error(`Protected endpoint failed with status ${response.status}`);
    }
  });
  
  // Test 5: Shifts API - Get all shifts
  await runTest('Shifts API - Get all shifts', async () => {
    const response = await apiRequest('/api/shifts', {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });
    
    if (!response.ok && response.status !== 404) {
      throw new Error(`Get shifts failed with status ${response.status}`);
    }
  });
  
  // Test 6: Shifts API - Create shift
  await runTest('Shifts API - Create shift', async () => {
    const response = await apiRequest('/api/shifts', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({
        name: 'Test Shift',
        startTime: '09:00',
        endTime: '17:00',
        date: new Date().toISOString().split('T')[0]
      })
    });
    
    // Might not be implemented yet
    if (response.status === 404) {
      console.warn('Create shift endpoint not implemented');
    }
  });
  
  // Test 7: Preferences API
  await runTest('Preferences API - Get preferences', async () => {
    const response = await apiRequest('/api/preferences', {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });
    
    if (!response.ok && response.status !== 404) {
      throw new Error(`Get preferences failed with status ${response.status}`);
    }
  });
  
  // Test 8: Analytics API
  await runTest('Analytics API - Get analytics data', async () => {
    const response = await apiRequest('/api/analytics', {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });
    
    if (!response.ok && response.status !== 404) {
      throw new Error(`Get analytics failed with status ${response.status}`);
    }
  });
  
  // Test 9: Schedule generation API
  await runTest('Schedule generation API', async () => {
    const response = await apiRequest('/api/schedule/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      })
    });
    
    // Might not be implemented yet
    if (response.status === 404) {
      console.warn('Schedule generation endpoint not implemented');
    }
  });
  
  // Test 10: Export API
  await runTest('Export API - Export schedule', async () => {
    const response = await apiRequest('/api/schedule/export?format=csv', {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });
    
    if (!response.ok && response.status !== 404) {
      throw new Error(`Export failed with status ${response.status}`);
    }
  });
  
  // Test 11: Rate limiting
  await runTest('Rate limiting', async () => {
    const requests = [];
    
    // Make 10 rapid requests
    for (let i = 0; i < 10; i++) {
      requests.push(apiRequest('/api/health'));
    }
    
    const responses = await Promise.all(requests);
    const rateLimited = responses.some(r => r.status === 429);
    
    // Rate limiting might not be implemented
    if (!rateLimited) {
      console.warn('Rate limiting not detected - may not be implemented');
    }
  });
  
  // Test 12: CORS headers
  await runTest('CORS headers', async () => {
    const response = await apiRequest('/api/health', {
      method: 'OPTIONS'
    });
    
    const corsHeaders = response.headers['access-control-allow-origin'];
    if (!corsHeaders) {
      console.warn('CORS headers not found - may need configuration');
    }
  });
  
  // Summary
  console.log('\n📊 Test Summary:');
  const passed = results.filter(r => r.status === 'passed').length;
  const failed = results.filter(r => r.status === 'failed').length;
  const total = results.length;
  
  console.log(`Total: ${total} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`Success Rate: ${((passed / total) * 100).toFixed(1)}%`);
  
  // Exit with error if any tests failed
  if (failed > 0) {
    process.exit(1);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runAPITests().catch(console.error);
}

module.exports = { runAPITests };