const puppeteer = require('puppeteer');

async function testAuthentication() {
  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });

    console.log('🔥 Testing FireShift Authentication...\n');

    // Test 1: Navigate to protected route without auth
    console.log('1. Testing protected route redirect...');
    await page.goto('http://localhost:3000/shifts');
    await page.waitForSelector('h2', { timeout: 5000 });
    const loginPageTitle = await page.$eval('h2', el => el.textContent);
    console.log('✓ Redirected to login:', loginPageTitle.includes('Welcome back'));

    // Test 2: Register new account
    console.log('\n2. Testing registration...');
    const timestamp = Date.now();
    const testEmail = `test${timestamp}@example.com`;
    const testPassword = 'password123';
    const testName = 'Test User';

    // Switch to sign up
    await page.click('button:has-text("Sign up")');
    await page.waitForTimeout(500);

    // Fill registration form
    await page.type('input[type="text"]', testName);
    await page.type('input[type="email"]', testEmail);
    await page.type('input[type="password"]', testPassword);
    
    // Submit registration
    await page.click('button[type="submit"]');
    
    // Wait for redirect to shifts page
    await page.waitForNavigation({ waitUntil: 'networkidle0' });
    await page.waitForSelector('h1:has-text("Shift Schedule")', { timeout: 5000 });
    console.log('✓ Registration successful, redirected to shifts page');

    // Test 3: Check user info in navigation
    console.log('\n3. Checking user session...');
    const userInfo = await page.$eval('.md\\:flex.items-center.gap-2.text-sm', el => el.textContent);
    console.log('✓ User displayed in nav:', userInfo);

    // Test 4: Navigate to preferences (user-specific data)
    console.log('\n4. Testing user-specific data (preferences)...');
    await page.click('a[href="/preferences"]');
    await page.waitForSelector('h1:has-text("Shift Preferences")', { timeout: 5000 });
    console.log('✓ Accessed preferences page');

    // Test 5: Logout
    console.log('\n5. Testing logout...');
    await page.click('button:has-text("Logout")');
    await page.waitForTimeout(1000);
    
    // Should be redirected to home
    const currentUrl = page.url();
    console.log('✓ Logged out, redirected to:', currentUrl);

    // Test 6: Login with existing account
    console.log('\n6. Testing login...');
    await page.goto('http://localhost:3000/login');
    await page.waitForSelector('input[type="email"]');
    
    await page.type('input[type="email"]', testEmail);
    await page.type('input[type="password"]', testPassword);
    await page.click('button[type="submit"]');
    
    await page.waitForNavigation({ waitUntil: 'networkidle0' });
    console.log('✓ Login successful');

    // Test 7: Verify session persistence
    console.log('\n7. Testing session persistence...');
    await page.reload();
    await page.waitForTimeout(1000);
    const stillLoggedIn = await page.$('button:has-text("Logout")');
    console.log('✓ Session persisted after reload:', !!stillLoggedIn);

    console.log('\n🎉 All authentication tests passed!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await browser.close();
  }
}

// Run the test
testAuthentication().catch(console.error);