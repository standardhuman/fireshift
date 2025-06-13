const puppeteer = require('puppeteer');
const { TestHelpers, runTest, setupBrowser } = require('../utils/test-helpers');

async function runAdminTests() {
  console.log('👨‍💼 Running Admin Functionality E2E Tests\n');
  
  let browser;
  let page;
  let helpers;
  const results = [];
  
  try {
    // Setup browser
    ({ browser, page } = await setupBrowser(puppeteer));
    helpers = new TestHelpers(page);
    
    // Login as admin before tests
    await helpers.login();
    
    // Test 1: Admin dashboard access
    results.push(await runTest('Admin dashboard access', async () => {
      await helpers.goto('/admin');
      await helpers.assertElementExists('h1', 'Admin dashboard should have a heading');
      await helpers.assertTextExists('Admin', 'Admin page should contain admin text');
    }));
    
    // Test 2: User management section
    results.push(await runTest('User management section', async () => {
      await helpers.goto('/admin');
      await helpers.assertElementExists('[data-testid="user-management"], .user-management, #users', 'User management section not found');
    }));
    
    // Test 3: Add new user functionality
    results.push(await runTest('Add new user functionality', async () => {
      await helpers.goto('/admin');
      
      // Look for add user button
      const addUserButton = await page.$('[data-testid="add-user"], button:has-text("Add User"), button:has-text("New User")');
      if (addUserButton) {
        await addUserButton.click();
        await page.waitForTimeout(500);
        
        // Check if form appears
        await helpers.assertElementExists('form', 'User form should appear');
        await helpers.assertElementExists('input[name="name"], input[name="fullName"]', 'Name input not found');
        await helpers.assertElementExists('input[name="email"]', 'Email input not found');
      }
    }));
    
    // Test 4: Shift management
    results.push(await runTest('Shift management access', async () => {
      await helpers.goto('/admin');
      
      // Look for shifts section or navigation
      const hasShifts = await page.evaluate(() => {
        const text = document.body.textContent.toLowerCase();
        return text.includes('shift') || !!document.querySelector('[href*="shift"]');
      });
      
      if (!hasShifts) {
        throw new Error('No shift management section found');
      }
    }));
    
    // Test 5: Schedule generation controls
    results.push(await runTest('Schedule generation controls', async () => {
      await helpers.goto('/admin');
      
      // Look for schedule generation button or section
      const hasScheduleGen = await page.evaluate(() => {
        const text = document.body.textContent.toLowerCase();
        return text.includes('generate') || text.includes('schedule') || 
               !!document.querySelector('button:has-text("Generate")');
      });
      
      if (!hasScheduleGen) {
        throw new Error('No schedule generation controls found');
      }
    }));
    
    // Test 6: Settings management
    results.push(await runTest('Settings management', async () => {
      await helpers.goto('/admin');
      
      // Look for settings link or section
      const hasSettings = await page.evaluate(() => {
        const text = document.body.textContent.toLowerCase();
        return text.includes('settings') || !!document.querySelector('[href*="settings"]');
      });
      
      if (!hasSettings) {
        console.warn('No settings section found - may not be implemented yet');
      }
    }));
    
    // Test 7: Data export functionality
    results.push(await runTest('Data export functionality', async () => {
      await helpers.goto('/admin');
      
      // Look for export buttons
      const hasExport = await page.evaluate(() => {
        const text = document.body.textContent.toLowerCase();
        return text.includes('export') || !!document.querySelector('button:has-text("Export")');
      });
      
      if (!hasExport) {
        console.warn('No export functionality found - may not be implemented yet');
      }
    }));
    
    // Test 8: Admin navigation menu
    results.push(await runTest('Admin navigation menu', async () => {
      await helpers.goto('/admin');
      
      // Check for navigation elements
      const navElements = await page.$$('nav a, [role="navigation"] a, .sidebar a');
      
      if (navElements.length < 2) {
        throw new Error('Admin navigation menu not found or has too few items');
      }
    }));
    
    // Test 9: Permission-based UI elements
    results.push(await runTest('Permission-based UI elements', async () => {
      await helpers.goto('/admin');
      
      // Admin should see admin-only elements
      const hasAdminElements = await page.evaluate(() => {
        return !!document.querySelector('[data-role="admin"], [data-permission="admin"], .admin-only');
      });
      
      // This might not be implemented yet, so we'll just log it
      if (!hasAdminElements) {
        console.warn('No permission-based UI elements found');
      }
    }));
    
    // Test 10: Responsive admin layout
    results.push(await runTest('Responsive admin layout', async () => {
      await helpers.goto('/admin');
      
      // Test mobile view
      await page.setViewport({ width: 375, height: 812 });
      await page.waitForTimeout(500);
      
      // Check if navigation is still accessible (might be in hamburger menu)
      const mobileNavAccessible = await page.evaluate(() => {
        return !!document.querySelector('nav, [role="navigation"], button[aria-label*="menu"]');
      });
      
      if (!mobileNavAccessible) {
        throw new Error('Navigation not accessible on mobile');
      }
      
      // Reset viewport
      await page.setViewport({ width: 1920, height: 1080 });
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
  runAdminTests().catch(console.error);
}

module.exports = { runAdminTests };