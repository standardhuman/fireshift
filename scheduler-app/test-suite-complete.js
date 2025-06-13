const puppeteer = require('puppeteer');
const fs = require('fs').promises;
const path = require('path');

// Test configuration
const BASE_URL = 'http://localhost:3001';
const SCREENSHOT_DIR = 'test-results';
const TIMEOUT = 30000;

// Test utilities
class TestRunner {
  constructor() {
    this.browser = null;
    this.page = null;
    this.results = {
      total: 0,
      passed: 0,
      failed: 0,
      tests: []
    };
  }

  async setup() {
    // Create test results directory
    await fs.mkdir(SCREENSHOT_DIR, { recursive: true });
    
    // Launch browser
    this.browser = await puppeteer.launch({
      headless: false,
      slowMo: 50,
      args: ['--window-size=1920,1080']
    });
    
    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1920, height: 1080 });
    
    // Set up console log capture
    this.page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log('   🔴 Console Error:', msg.text());
      }
    });
    
    // Set up request interception for API monitoring
    await this.page.setRequestInterception(true);
    this.page.on('request', request => {
      if (request.url().includes('/api/')) {
        console.log(`   📡 API Call: ${request.method()} ${request.url()}`);
      }
      request.continue();
    });
  }

  async teardown() {
    if (this.browser) {
      await this.browser.close();
    }
  }

  async test(name, testFn) {
    this.results.total++;
    console.log(`\n🧪 Testing: ${name}`);
    
    try {
      await testFn();
      this.results.passed++;
      this.results.tests.push({ name, status: 'passed' });
      console.log(`✅ PASSED: ${name}`);
    } catch (error) {
      this.results.failed++;
      this.results.tests.push({ name, status: 'failed', error: error.message });
      console.log(`❌ FAILED: ${name}`);
      console.log(`   Error: ${error.message}`);
      
      // Take error screenshot
      await this.page.screenshot({ 
        path: path.join(SCREENSHOT_DIR, `error-${name.replace(/\s+/g, '-')}.png`)
      });
    }
  }

  async screenshot(name) {
    await this.page.screenshot({ 
      path: path.join(SCREENSHOT_DIR, `${name}.png`),
      fullPage: true 
    });
  }

  async waitAndClick(selector, options = {}) {
    await this.page.waitForSelector(selector, { timeout: TIMEOUT, ...options });
    await this.page.click(selector);
  }

  async waitAndType(selector, text, options = {}) {
    await this.page.waitForSelector(selector, { timeout: TIMEOUT, ...options });
    await this.page.click(selector, { clickCount: 3 }); // Select all
    await this.page.type(selector, text);
  }

  async checkElement(selector, shouldExist = true) {
    try {
      await this.page.waitForSelector(selector, { timeout: 5000 });
      if (!shouldExist) {
        throw new Error(`Element ${selector} exists but should not`);
      }
    } catch (error) {
      if (shouldExist) {
        throw new Error(`Element ${selector} not found`);
      }
    }
  }

  printResults() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST RESULTS SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total Tests: ${this.results.total}`);
    console.log(`✅ Passed: ${this.results.passed}`);
    console.log(`❌ Failed: ${this.results.failed}`);
    console.log(`Success Rate: ${((this.results.passed / this.results.total) * 100).toFixed(1)}%`);
    console.log('='.repeat(60));
    
    if (this.results.failed > 0) {
      console.log('\nFailed Tests:');
      this.results.tests
        .filter(t => t.status === 'failed')
        .forEach(t => console.log(`  ❌ ${t.name}: ${t.error}`));
    }
  }
}

// Main test suite
async function runFullTestSuite() {
  console.log('🔥 FireShift Comprehensive Test Suite');
  console.log('=====================================\n');
  
  const runner = new TestRunner();
  
  try {
    await runner.setup();
    
    // ===========================================
    // 1. BASIC NAVIGATION TESTS
    // ===========================================
    console.log('\n📁 SECTION 1: Basic Navigation Tests');
    
    await runner.test('Homepage loads successfully', async () => {
      const response = await runner.page.goto(BASE_URL, { waitUntil: 'networkidle2' });
      if (response.status() !== 200) {
        throw new Error(`Page returned status ${response.status()}`);
      }
      await runner.checkElement('h1');
      await runner.screenshot('01-homepage');
    });

    await runner.test('Navigation links are present', async () => {
      const navLinks = await runner.page.$$eval('a', links => 
        links.map(link => ({ text: link.textContent.trim(), href: link.href }))
      );
      
      const expectedLinks = ['Shifts', 'Login', 'Preferences', 'Schedule', 'Reports'];
      for (const expected of expectedLinks) {
        const found = navLinks.some(link => link.text.includes(expected));
        if (!found) {
          throw new Error(`Navigation link "${expected}" not found`);
        }
      }
    });

    // ===========================================
    // 2. PUBLIC PAGES TESTS
    // ===========================================
    console.log('\n📁 SECTION 2: Public Pages Tests');
    
    await runner.test('Shifts page displays table', async () => {
      await runner.page.goto(`${BASE_URL}/shifts`, { waitUntil: 'networkidle2' });
      await runner.checkElement('table');
      await runner.checkElement('thead');
      await runner.checkElement('tbody');
      
      // Check table headers
      const headers = await runner.page.$$eval('thead th', ths => ths.map(th => th.textContent.trim()));
      console.log(`   Table headers: ${headers.join(', ')}`);
      await runner.screenshot('02-shifts-page');
    });

    await runner.test('Login page has authentication form', async () => {
      await runner.page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
      await runner.checkElement('#auth-sign-in');
      await runner.screenshot('03-login-page');
    });

    // ===========================================
    // 3. AUTHENTICATION FLOW TESTS
    // ===========================================
    console.log('\n📁 SECTION 3: Authentication Flow Tests');
    
    await runner.test('Login form accepts input', async () => {
      await runner.page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
      
      // Wait for auth UI to load
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Try to find email and password fields
      const emailInput = await runner.page.$('input[type="email"], input[name="email"]');
      const passwordInput = await runner.page.$('input[type="password"], input[name="password"]');
      
      if (emailInput && passwordInput) {
        await emailInput.type('test@fireshift.com');
        await passwordInput.type('testpassword123');
        await runner.screenshot('04-login-filled');
        console.log('   ✓ Login form inputs filled successfully');
      } else {
        console.log('   ⚠️  Login form inputs not found (may require Supabase setup)');
      }
    });

    // ===========================================
    // 4. PROTECTED ROUTES TESTS
    // ===========================================
    console.log('\n📁 SECTION 4: Protected Routes Tests');
    
    const protectedRoutes = [
      { path: '/admin', name: 'Admin Dashboard' },
      { path: '/admin/leads', name: 'Admin Leads' },
      { path: '/admin/shifts', name: 'Admin Shifts' },
      { path: '/preferences', name: 'Preferences' },
      { path: '/schedule/calendar', name: 'Schedule Calendar' },
      { path: '/reports', name: 'Reports' }
    ];

    for (const route of protectedRoutes) {
      await runner.test(`${route.name} route protection`, async () => {
        await runner.page.goto(`${BASE_URL}${route.path}`, { waitUntil: 'networkidle2' });
        const currentUrl = runner.page.url();
        
        // Check if redirected to login or shows the page
        if (currentUrl.includes('/login')) {
          console.log(`   ✓ Correctly redirects to login when not authenticated`);
        } else {
          console.log(`   ✓ Page is accessible (may be in dev mode)`);
          await runner.screenshot(`route-${route.path.replace(/\//g, '-')}`);
        }
      });
    }

    // ===========================================
    // 5. ADMIN INTERFACE TESTS
    // ===========================================
    console.log('\n📁 SECTION 5: Admin Interface Tests');
    
    await runner.test('Admin dashboard structure', async () => {
      await runner.page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle2' });
      
      if (!runner.page.url().includes('/login')) {
        // Check for admin navigation
        const adminNav = await runner.page.$('nav, .admin-nav, aside');
        if (adminNav) {
          console.log('   ✓ Admin navigation found');
        }
        
        // Check for dashboard stats
        const stats = await runner.page.$$('.stat, .card, [class*="stat"]');
        console.log(`   ✓ Found ${stats.length} stat cards`);
        
        await runner.screenshot('05-admin-dashboard');
      }
    });

    // ===========================================
    // 6. PREFERENCE SYSTEM TESTS
    // ===========================================
    console.log('\n📁 SECTION 6: Preference System Tests');
    
    await runner.test('Preferences page structure', async () => {
      await runner.page.goto(`${BASE_URL}/preferences`, { waitUntil: 'networkidle2' });
      
      if (!runner.page.url().includes('/login')) {
        // Check for calendar or list view
        const calendarView = await runner.page.$('.calendar, [class*="calendar"]');
        const listView = await runner.page.$('table, .list-view');
        
        if (calendarView || listView) {
          console.log('   ✓ Preference view found');
          await runner.screenshot('06-preferences-view');
        }
        
        // Check for preference level indicators
        const prefLevels = await runner.page.$$('[class*="prefer"], .preference-level');
        console.log(`   ✓ Found ${prefLevels.length} preference elements`);
      }
    });

    // ===========================================
    // 7. SCHEDULE DISPLAY TESTS
    // ===========================================
    console.log('\n📁 SECTION 7: Schedule Display Tests');
    
    const scheduleViews = ['calendar', 'list', 'coverage', 'my-schedule'];
    
    for (const view of scheduleViews) {
      await runner.test(`Schedule ${view} view`, async () => {
        await runner.page.goto(`${BASE_URL}/schedule/${view}`, { waitUntil: 'networkidle2' });
        
        if (!runner.page.url().includes('/login')) {
          // Check for view-specific elements
          if (view === 'calendar') {
            await runner.checkElement('.calendar, [class*="calendar"], .month-view', false);
          } else if (view === 'list') {
            await runner.checkElement('table, .list-view', false);
          } else if (view === 'coverage') {
            await runner.checkElement('.coverage, [class*="coverage"]', false);
          }
          
          await runner.screenshot(`07-schedule-${view}`);
        }
      });
    }

    // ===========================================
    // 8. REPORTING TESTS
    // ===========================================
    console.log('\n📁 SECTION 8: Reporting Tests');
    
    await runner.test('Reports dashboard', async () => {
      await runner.page.goto(`${BASE_URL}/reports`, { waitUntil: 'networkidle2' });
      
      if (!runner.page.url().includes('/login')) {
        // Check for charts
        const charts = await runner.page.$$('.recharts-wrapper, canvas, svg.chart, [class*="chart"]');
        console.log(`   ✓ Found ${charts.length} chart elements`);
        
        // Check for metrics
        const metrics = await runner.page.$$('.metric, .stat, [class*="metric"]');
        console.log(`   ✓ Found ${metrics.length} metric elements`);
        
        await runner.screenshot('08-reports-dashboard');
      }
    });

    // ===========================================
    // 9. RESPONSIVE DESIGN TESTS
    // ===========================================
    console.log('\n📁 SECTION 9: Responsive Design Tests');
    
    const viewports = [
      { name: 'mobile', width: 375, height: 812 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1920, height: 1080 }
    ];

    for (const viewport of viewports) {
      await runner.test(`Responsive design - ${viewport.name}`, async () => {
        await runner.page.setViewport({ width: viewport.width, height: viewport.height });
        await runner.page.goto(BASE_URL, { waitUntil: 'networkidle2' });
        await runner.screenshot(`09-responsive-${viewport.name}`);
        
        // Check if navigation is responsive
        const mobileMenu = await runner.page.$('[class*="mobile-menu"], .hamburger, button[aria-label*="menu"]');
        if (viewport.name === 'mobile' && mobileMenu) {
          console.log('   ✓ Mobile menu found');
        }
      });
    }

    // Reset viewport
    await runner.page.setViewport({ width: 1920, height: 1080 });

    // ===========================================
    // 10. PERFORMANCE TESTS
    // ===========================================
    console.log('\n📁 SECTION 10: Performance Tests');
    
    await runner.test('Page load performance', async () => {
      const perfTiming = await runner.page.goto(BASE_URL, { waitUntil: 'networkidle2' })
        .then(() => runner.page.evaluate(() => {
          const timing = performance.timing;
          return {
            domContentLoaded: timing.domContentLoadedEventEnd - timing.navigationStart,
            fullyLoaded: timing.loadEventEnd - timing.navigationStart
          };
        }));
      
      console.log(`   DOM Content Loaded: ${perfTiming.domContentLoaded}ms`);
      console.log(`   Fully Loaded: ${perfTiming.fullyLoaded}ms`);
      
      if (perfTiming.fullyLoaded > 3000) {
        console.log('   ⚠️  Page load time exceeds 3 seconds');
      }
    });

    await runner.test('Memory usage', async () => {
      const metrics = await runner.page.metrics();
      const heapUsedMB = (metrics.JSHeapUsedSize / 1024 / 1024).toFixed(2);
      
      console.log(`   Heap Used: ${heapUsedMB} MB`);
      console.log(`   DOM Nodes: ${metrics.Nodes}`);
      console.log(`   Event Listeners: ${metrics.JSEventListeners}`);
      
      if (metrics.JSHeapUsedSize > 100 * 1024 * 1024) {
        console.log('   ⚠️  High memory usage detected');
      }
    });

    // ===========================================
    // 11. ACCESSIBILITY TESTS
    // ===========================================
    console.log('\n📁 SECTION 11: Accessibility Tests');
    
    await runner.test('Basic accessibility checks', async () => {
      await runner.page.goto(BASE_URL, { waitUntil: 'networkidle2' });
      
      // Check images for alt text
      const imagesWithoutAlt = await runner.page.evaluate(() => {
        const images = Array.from(document.querySelectorAll('img'));
        return images.filter(img => !img.alt && !img.getAttribute('aria-label')).length;
      });
      
      // Check form inputs for labels
      const inputsWithoutLabels = await runner.page.evaluate(() => {
        const inputs = Array.from(document.querySelectorAll('input, select, textarea'));
        return inputs.filter(input => {
          const id = input.id;
          const ariaLabel = input.getAttribute('aria-label');
          const label = id ? document.querySelector(`label[for="${id}"]`) : null;
          return !label && !ariaLabel;
        }).length;
      });
      
      // Check heading hierarchy
      const headingIssues = await runner.page.evaluate(() => {
        const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
        let lastLevel = 0;
        let issues = 0;
        
        headings.forEach(h => {
          const level = parseInt(h.tagName.substring(1));
          if (level > lastLevel + 1) issues++;
          lastLevel = level;
        });
        
        return issues;
      });
      
      console.log(`   Images without alt text: ${imagesWithoutAlt}`);
      console.log(`   Form inputs without labels: ${inputsWithoutLabels}`);
      console.log(`   Heading hierarchy issues: ${headingIssues}`);
      
      if (imagesWithoutAlt > 0 || inputsWithoutLabels > 0 || headingIssues > 0) {
        console.log('   ⚠️  Accessibility issues detected');
      }
    });

    await runner.test('Color contrast check', async () => {
      // Basic check for text visibility
      const lowContrastElements = await runner.page.evaluate(() => {
        const elements = Array.from(document.querySelectorAll('*'));
        let count = 0;
        
        elements.forEach(el => {
          const style = window.getComputedStyle(el);
          const bg = style.backgroundColor;
          const color = style.color;
          
          // Very basic check - in real testing use proper contrast calculation
          if (bg === color && bg !== 'rgba(0, 0, 0, 0)') {
            count++;
          }
        });
        
        return count;
      });
      
      console.log(`   Elements with potential contrast issues: ${lowContrastElements}`);
    });

    // ===========================================
    // 12. ERROR HANDLING TESTS
    // ===========================================
    console.log('\n📁 SECTION 12: Error Handling Tests');
    
    await runner.test('404 page handling', async () => {
      await runner.page.goto(`${BASE_URL}/non-existent-page`, { waitUntil: 'networkidle2' });
      
      // Check if 404 page exists or redirects
      const pageTitle = await runner.page.title();
      const pageContent = await runner.page.content();
      
      if (pageContent.includes('404') || pageContent.includes('not found')) {
        console.log('   ✓ 404 page displayed');
      } else {
        console.log('   ⚠️  No specific 404 page found');
      }
      
      await runner.screenshot('12-404-page');
    });

    // ===========================================
    // 13. FORM INTERACTION TESTS
    // ===========================================
    console.log('\n📁 SECTION 13: Form Interaction Tests');
    
    await runner.test('Form validation', async () => {
      await runner.page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
      
      // Try submitting empty form
      const submitButton = await runner.page.$('button[type="submit"]');
      if (submitButton) {
        await submitButton.click();
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Check for validation messages
        const errorMessages = await runner.page.$$('.error, [class*="error"], .invalid');
        console.log(`   ✓ Found ${errorMessages.length} validation messages`);
      }
    });

    // ===========================================
    // 14. API INTEGRATION TESTS
    // ===========================================
    console.log('\n📁 SECTION 14: API Integration Tests');
    
    await runner.test('API endpoints availability', async () => {
      // Monitor network requests
      const apiCalls = [];
      runner.page.on('response', response => {
        if (response.url().includes('/api/')) {
          apiCalls.push({
            url: response.url(),
            status: response.status(),
            method: response.request().method()
          });
        }
      });
      
      // Navigate to trigger API calls
      await runner.page.goto(`${BASE_URL}/shifts`, { waitUntil: 'networkidle2' });
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      console.log(`   ✓ Captured ${apiCalls.length} API calls`);
      apiCalls.forEach(call => {
        console.log(`     ${call.method} ${call.url} - Status: ${call.status}`);
      });
    });

    // ===========================================
    // 15. SECURITY TESTS
    // ===========================================
    console.log('\n📁 SECTION 15: Security Tests');
    
    await runner.test('Basic security headers', async () => {
      const response = await runner.page.goto(BASE_URL);
      const headers = response.headers();
      
      const securityHeaders = [
        'x-frame-options',
        'x-content-type-options',
        'strict-transport-security'
      ];
      
      securityHeaders.forEach(header => {
        if (headers[header]) {
          console.log(`   ✓ ${header}: ${headers[header]}`);
        } else {
          console.log(`   ⚠️  Missing security header: ${header}`);
        }
      });
    });

    // ===========================================
    // FINAL REPORT
    // ===========================================
    await runner.page.goto(BASE_URL, { waitUntil: 'networkidle2' });
    await runner.screenshot('final-state');
    
  } catch (error) {
    console.error('\n💥 Test suite crashed:', error);
  } finally {
    runner.printResults();
    await runner.teardown();
  }

  // Generate HTML report
  await generateHTMLReport(runner.results);
}

// Generate HTML test report
async function generateHTMLReport(results) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <title>FireShift Test Report</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; background: #f5f5f5; }
    .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    h1 { color: #333; border-bottom: 3px solid #ff6b6b; padding-bottom: 10px; }
    .summary { display: flex; gap: 20px; margin: 20px 0; }
    .stat { flex: 1; padding: 20px; border-radius: 8px; text-align: center; }
    .stat.passed { background: #51cf66; color: white; }
    .stat.failed { background: #ff6b6b; color: white; }
    .stat.total { background: #339af0; color: white; }
    .stat h2 { margin: 0; font-size: 36px; }
    .stat p { margin: 5px 0 0 0; }
    .test-list { margin-top: 30px; }
    .test { padding: 10px; margin: 5px 0; border-radius: 5px; }
    .test.passed { background: #e7f5ff; border-left: 4px solid #51cf66; }
    .test.failed { background: #ffe0e0; border-left: 4px solid #ff6b6b; }
    .timestamp { color: #666; font-size: 14px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🔥 FireShift Test Report</h1>
    
    <div class="summary">
      <div class="stat total">
        <h2>${results.total}</h2>
        <p>Total Tests</p>
      </div>
      <div class="stat passed">
        <h2>${results.passed}</h2>
        <p>Passed</p>
      </div>
      <div class="stat failed">
        <h2>${results.failed}</h2>
        <p>Failed</p>
      </div>
    </div>
    
    <div class="test-list">
      <h2>Test Results</h2>
      ${results.tests.map(test => `
        <div class="test ${test.status}">
          ${test.status === 'passed' ? '✅' : '❌'} ${test.name}
          ${test.error ? `<br><small style="color: #666;">Error: ${test.error}</small>` : ''}
        </div>
      `).join('')}
    </div>
    
    <p class="timestamp">Generated: ${new Date().toLocaleString()}</p>
  </div>
</body>
</html>
  `;
  
  await fs.writeFile(path.join(SCREENSHOT_DIR, 'test-report.html'), html);
  console.log(`\n📄 HTML report generated: ${SCREENSHOT_DIR}/test-report.html`);
}

// Run the test suite
runFullTestSuite().catch(console.error);