const puppeteer = require('puppeteer');

async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testUserFlow() {
  console.log('🔥 Starting FireShift User Flow Testing...\n');
  
  const browser = await puppeteer.launch({
    headless: false,
    slowMo: 100, // Slow down to see actions
    args: ['--window-size=1920,1080']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  
  try {
    // Test Login Flow
    console.log('📍 Test: Login Flow');
    await page.goto('http://localhost:3001/login', { waitUntil: 'networkidle2' });
    
    // Check if we can interact with the auth form
    const authForm = await page.$('#auth-sign-in');
    if (authForm) {
      console.log('✅ Auth form found');
      
      // Try to find email/password fields
      const emailField = await page.$('input[type="email"]');
      const passwordField = await page.$('input[type="password"]');
      
      if (emailField && passwordField) {
        console.log('   📝 Filling in test credentials...');
        await page.type('input[type="email"]', 'test@fireshift.com', { delay: 50 });
        await page.type('input[type="password"]', 'testpassword123', { delay: 50 });
        await page.screenshot({ path: 'screenshots/login-filled.png' });
        console.log('   ✅ Login form filled');
      }
    }
    
    // Test Navigation Menu
    console.log('\n📍 Test: Navigation Menu');
    await page.goto('http://localhost:3001', { waitUntil: 'networkidle2' });
    
    // Check all navigation links
    const navLinks = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('nav a, header a'));
      return links.map(link => ({
        text: link.textContent.trim(),
        href: link.href
      }));
    });
    
    console.log(`   Found ${navLinks.length} navigation links:`);
    navLinks.forEach(link => {
      console.log(`   - ${link.text}: ${link.href}`);
    });
    
    // Test Shifts Table Interaction
    console.log('\n📍 Test: Shifts Table Features');
    await page.goto('http://localhost:3001/shifts', { waitUntil: 'networkidle2' });
    
    // Check if table exists
    const table = await page.$('table');
    if (table) {
      console.log('✅ Shifts table found');
      
      // Count columns
      const columns = await page.$$eval('thead th', headers => 
        headers.map(h => h.textContent.trim())
      );
      console.log(`   Table columns: ${columns.join(', ')}`);
    }
    
    // Test Schedule Calendar Interaction
    console.log('\n📍 Test: Schedule Calendar Navigation');
    await page.goto('http://localhost:3001/schedule/calendar', { waitUntil: 'networkidle2' });
    
    // Look for calendar navigation buttons
    const prevButton = await page.$('button[aria-label*="Previous"], button:has-text("Previous")');
    const nextButton = await page.$('button[aria-label*="Next"], button:has-text("Next")');
    
    if (prevButton && nextButton) {
      console.log('✅ Calendar navigation buttons found');
      
      // Try clicking next month
      await nextButton.click();
      await delay(500);
      console.log('   ✅ Navigated to next month');
      await page.screenshot({ path: 'screenshots/calendar-next-month.png' });
    }
    
    // Test Preferences Interface
    console.log('\n📍 Test: Preferences Interface');
    await page.goto('http://localhost:3001/preferences', { waitUntil: 'networkidle2' });
    
    // Check for preference buttons or calendar
    const preferenceElements = await page.$$('[data-preference], .preference-cell, .shift-preference');
    console.log(`   Found ${preferenceElements.length} preference elements`);
    
    if (preferenceElements.length > 0) {
      // Click on first preference element
      await preferenceElements[0].click();
      console.log('   ✅ Clicked on preference element');
      await delay(500);
      await page.screenshot({ path: 'screenshots/preference-interaction.png' });
    }
    
    // Test Reports Dashboard
    console.log('\n📍 Test: Reports Dashboard');
    await page.goto('http://localhost:3001/reports', { waitUntil: 'networkidle2' });
    
    // Check for charts or statistics
    const charts = await page.$$('.recharts-wrapper, canvas, svg.chart');
    const stats = await page.$$('.stat, .metric, [class*="statistic"]');
    
    console.log(`   Found ${charts.length} charts`);
    console.log(`   Found ${stats.length} statistics`);
    
    if (charts.length > 0 || stats.length > 0) {
      console.log('✅ Reports dashboard has visualizations');
      await page.screenshot({ path: 'screenshots/reports-dashboard.png' });
    }
    
    // Test Responsive Behavior
    console.log('\n📍 Test: Responsive Design');
    const viewports = [
      { name: 'Desktop', width: 1920, height: 1080 },
      { name: 'Tablet', width: 768, height: 1024 },
      { name: 'Mobile', width: 375, height: 812 }
    ];
    
    for (const viewport of viewports) {
      await page.setViewport({ width: viewport.width, height: viewport.height });
      await page.goto('http://localhost:3001', { waitUntil: 'networkidle2' });
      await page.screenshot({ path: `screenshots/responsive-${viewport.name.toLowerCase()}.png` });
      console.log(`   ✅ ${viewport.name} view captured`);
    }
    
    // Performance Analysis
    console.log('\n📍 Test: Page Load Performance');
    const performanceTimings = await page.evaluate(() => {
      const timing = performance.timing;
      return {
        domContentLoaded: timing.domContentLoadedEventEnd - timing.navigationStart,
        loadComplete: timing.loadEventEnd - timing.navigationStart
      };
    });
    
    console.log(`   DOM Content Loaded: ${performanceTimings.domContentLoaded}ms`);
    console.log(`   Page Load Complete: ${performanceTimings.loadComplete}ms`);
    
    console.log('\n✅ User flow testing completed!');
    console.log('📸 Check the screenshots folder for visual results');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    await page.screenshot({ path: 'screenshots/error-user-flow.png' });
  } finally {
    await browser.close();
  }
}

// Run the user flow tests
testUserFlow();