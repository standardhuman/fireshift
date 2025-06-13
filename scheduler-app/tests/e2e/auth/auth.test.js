const puppeteer = require('puppeteer');
const { TestHelpers, runTest, setupBrowser } = require('../utils/test-helpers');

async function runAuthTests() {
  console.log('🔐 Running Authentication E2E Tests\n');
  
  let browser;
  let page;
  let helpers;
  const results = [];
  
  try {
    // Setup browser
    ({ browser, page } = await setupBrowser(puppeteer));
    helpers = new TestHelpers(page);
    
    // Test 1: Login page renders correctly
    results.push(await runTest('Login page renders correctly', async () => {
      await helpers.goto('/login');
      await helpers.assertElementExists('form', 'Login form not found');
      await helpers.assertElementExists('input[name="email"]', 'Email input not found');
      await helpers.assertElementExists('input[name="password"]', 'Password input not found');
      await helpers.assertElementExists('button[type="submit"]', 'Submit button not found');
    }));
    
    // Test 2: Login with valid credentials
    results.push(await runTest('Login with valid credentials', async () => {
      await helpers.goto('/login');
      await helpers.fillForm({
        'input[name="email"]': 'admin@fireshift.app',
        'input[name="password"]': 'admin123'
      });
      await page.click('button[type="submit"]');
      await page.waitForNavigation({ waitUntil: 'networkidle0' });
      await helpers.assertUrlContains('/dashboard', 'Should redirect to dashboard after login');
    }));
    
    // Test 3: Login with invalid credentials
    results.push(await runTest('Login with invalid credentials', async () => {
      await helpers.goto('/login');
      await helpers.fillForm({
        'input[name="email"]': 'invalid@example.com',
        'input[name="password"]': 'wrongpassword'
      });
      await page.click('button[type="submit"]');
      await page.waitForTimeout(1000);
      await helpers.assertUrlContains('/login', 'Should stay on login page with invalid credentials');
      await helpers.assertTextExists('Invalid credentials', 'Error message should be displayed');
    }));
    
    // Test 4: Protected route redirect
    results.push(await runTest('Protected route redirects to login', async () => {
      await helpers.logout();
      await helpers.goto('/schedule');
      await helpers.assertUrlContains('/login', 'Should redirect to login when accessing protected route');
    }));
    
    // Test 5: Logout functionality
    results.push(await runTest('Logout functionality', async () => {
      // First login
      await helpers.login();
      await helpers.assertUrlContains('/dashboard', 'Should be logged in');
      
      // Find and click logout button
      await helpers.waitForElement('[data-testid="logout-button"], button:has-text("Logout"), a:has-text("Logout")');
      await page.click('[data-testid="logout-button"], button:has-text("Logout"), a:has-text("Logout")');
      await page.waitForTimeout(1000);
      
      // Try to access protected route
      await helpers.goto('/schedule');
      await helpers.assertUrlContains('/login', 'Should redirect to login after logout');
    }));
    
    // Test 6: Remember me functionality
    results.push(await runTest('Remember me functionality', async () => {
      await helpers.goto('/login');
      await helpers.fillForm({
        'input[name="email"]': 'admin@fireshift.app',
        'input[name="password"]': 'admin123',
        'input[name="remember"]': true
      });
      await page.click('button[type="submit"]');
      await page.waitForNavigation({ waitUntil: 'networkidle0' });
      
      // Check if auth token is stored
      const hasAuthToken = await page.evaluate(() => {
        return !!(localStorage.getItem('auth-token') || sessionStorage.getItem('auth-token'));
      });
      
      if (!hasAuthToken) {
        throw new Error('Auth token not found in storage');
      }
    }));
    
    // Test 7: Session persistence
    results.push(await runTest('Session persistence across page reloads', async () => {
      // Login first
      await helpers.login();
      
      // Reload page
      await page.reload({ waitUntil: 'networkidle0' });
      
      // Should still be logged in
      await helpers.assertUrlContains('/dashboard', 'Should remain logged in after reload');
    }));
    
    // Test 8: Concurrent session handling
    results.push(await runTest('Concurrent session handling', async () => {
      // Login in first tab
      await helpers.login();
      
      // Open new tab
      const newPage = await browser.newPage();
      const newHelpers = new TestHelpers(newPage);
      
      // Should be logged in in new tab
      await newHelpers.goto('/dashboard');
      await newHelpers.assertUrlContains('/dashboard', 'Should be logged in across tabs');
      
      await newPage.close();
    }));
    
    // Test 9: Password field security
    results.push(await runTest('Password field security', async () => {
      await helpers.goto('/login');
      const passwordFieldType = await page.$eval('input[name="password"]', el => el.type);
      
      if (passwordFieldType !== 'password') {
        throw new Error('Password field should be of type password');
      }
    }));
    
    // Test 10: Form validation
    results.push(await runTest('Form validation', async () => {
      await helpers.goto('/login');
      
      // Try to submit empty form
      await page.click('button[type="submit"]');
      await page.waitForTimeout(500);
      
      // Check for validation messages
      const emailRequired = await page.$eval('input[name="email"]', el => el.validity.valueMissing);
      const passwordRequired = await page.$eval('input[name="password"]', el => el.validity.valueMissing);
      
      if (!emailRequired || !passwordRequired) {
        throw new Error('Form validation not working properly');
      }
    }));
    
  } catch (error) {
    console.error('Test suite error:', error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
  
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
  runAuthTests().catch(console.error);
}

module.exports = { runAuthTests };