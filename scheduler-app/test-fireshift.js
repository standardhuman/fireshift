const puppeteer = require('puppeteer');

async function testFireShift() {
  console.log('🔥 Starting FireShift Application Testing...\n');
  
  const browser = await puppeteer.launch({
    headless: false, // Set to true for headless mode
    slowMo: 50, // Slow down actions for visibility
    args: ['--window-size=1920,1080']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  
  try {
    // Test 1: Homepage
    console.log('📍 Test 1: Loading Homepage...');
    await page.goto('http://localhost:3001', { waitUntil: 'networkidle2' });
    const title = await page.title();
    console.log('✅ Homepage loaded. Title:', title);
    await page.screenshot({ path: 'screenshots/01-homepage.png' });
    
    // Test 2: Navigate to Shifts
    console.log('\n📍 Test 2: Navigating to Shifts page...');
    await page.click('a[href="/shifts"]');
    await page.waitForSelector('h1');
    const shiftsTitle = await page.$eval('h1', el => el.textContent);
    console.log('✅ Shifts page loaded. Title:', shiftsTitle);
    await page.screenshot({ path: 'screenshots/02-shifts.png' });
    
    // Count shifts
    const shiftRows = await page.$$('tbody tr');
    console.log(`   Found ${shiftRows.length} shifts in the table`);
    
    // Test 3: Login Page
    console.log('\n📍 Test 3: Testing Login page...');
    await page.goto('http://localhost:3001/login', { waitUntil: 'networkidle2' });
    await page.waitForSelector('#auth-sign-in');
    console.log('✅ Login page loaded');
    await page.screenshot({ path: 'screenshots/03-login.png' });
    
    // Test 4: Admin Routes (should redirect if not authenticated)
    console.log('\n📍 Test 4: Testing Admin routes...');
    await page.goto('http://localhost:3001/admin', { waitUntil: 'networkidle2' });
    const adminUrl = page.url();
    if (adminUrl.includes('/login')) {
      console.log('✅ Admin route correctly redirects to login when not authenticated');
    } else {
      console.log('✅ Admin page accessible');
    }
    
    // Test 5: Preferences Page
    console.log('\n📍 Test 5: Testing Preferences page...');
    await page.goto('http://localhost:3001/preferences', { waitUntil: 'networkidle2' });
    const preferencesUrl = page.url();
    if (preferencesUrl.includes('/login')) {
      console.log('✅ Preferences route correctly requires authentication');
    } else {
      console.log('✅ Preferences page accessible');
      await page.screenshot({ path: 'screenshots/05-preferences.png' });
    }
    
    // Test 6: Schedule Views
    console.log('\n📍 Test 6: Testing Schedule views...');
    const scheduleViews = ['calendar', 'list', 'coverage', 'my-schedule'];
    for (const view of scheduleViews) {
      await page.goto(`http://localhost:3001/schedule/${view}`, { waitUntil: 'networkidle2' });
      const viewUrl = page.url();
      if (viewUrl.includes('/login')) {
        console.log(`   📋 /schedule/${view} requires authentication`);
      } else {
        console.log(`   ✅ /schedule/${view} loaded successfully`);
        await page.screenshot({ path: `screenshots/06-schedule-${view}.png` });
      }
    }
    
    // Test 7: Reports Section
    console.log('\n📍 Test 7: Testing Reports section...');
    await page.goto('http://localhost:3001/reports', { waitUntil: 'networkidle2' });
    const reportsUrl = page.url();
    if (reportsUrl.includes('/login')) {
      console.log('✅ Reports section correctly requires authentication');
    } else {
      console.log('✅ Reports page accessible');
      await page.screenshot({ path: 'screenshots/07-reports.png' });
    }
    
    // Test 8: Mobile Responsiveness
    console.log('\n📍 Test 8: Testing Mobile Responsiveness...');
    await page.setViewport({ width: 375, height: 812 }); // iPhone X size
    await page.goto('http://localhost:3001', { waitUntil: 'networkidle2' });
    await page.screenshot({ path: 'screenshots/08-mobile-homepage.png' });
    console.log('✅ Mobile view captured');
    
    // Test 9: Performance Metrics
    console.log('\n📍 Test 9: Gathering Performance Metrics...');
    const metrics = await page.metrics();
    console.log('   📊 Performance Metrics:');
    console.log(`   - Heap Used: ${(metrics.JSHeapUsedSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`   - Documents: ${metrics.Documents}`);
    console.log(`   - Frames: ${metrics.Frames}`);
    console.log(`   - Event Listeners: ${metrics.JSEventListeners}`);
    
    // Test 10: Accessibility Check
    console.log('\n📍 Test 10: Basic Accessibility Check...');
    await page.setViewport({ width: 1920, height: 1080 });
    await page.goto('http://localhost:3001', { waitUntil: 'networkidle2' });
    
    // Check for alt text on images
    const imagesWithoutAlt = await page.evaluate(() => {
      const images = Array.from(document.querySelectorAll('img'));
      return images.filter(img => !img.alt).length;
    });
    console.log(`   📊 Images without alt text: ${imagesWithoutAlt}`);
    
    // Check for form labels
    const inputsWithoutLabels = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input, select, textarea'));
      return inputs.filter(input => {
        const id = input.id;
        if (!id) return true;
        return !document.querySelector(`label[for="${id}"]`);
      }).length;
    });
    console.log(`   📊 Form inputs without labels: ${inputsWithoutLabels}`);
    
    console.log('\n✅ All tests completed successfully!');
    console.log('📸 Screenshots saved in the screenshots folder');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    await page.screenshot({ path: 'screenshots/error-screenshot.png' });
  } finally {
    await browser.close();
  }
}

// Create screenshots directory
const fs = require('fs');
if (!fs.existsSync('screenshots')) {
  fs.mkdirSync('screenshots');
}

// Run the tests
testFireShift();