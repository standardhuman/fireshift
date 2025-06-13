const puppeteer = require('puppeteer');

async function testAuth() {
  const browser = await puppeteer.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    
    console.log('🔥 Testing FireShift Authentication...\n');
    
    // Test 1: Protected route redirect
    console.log('1. Testing protected route redirect...');
    await page.goto('http://localhost:3000/shifts', { waitUntil: 'networkidle0' });
    const loginUrl = page.url();
    console.log('✓ Redirected to:', loginUrl);
    console.log('✓ Protected route working:', loginUrl.includes('/login'));
    
    // Test 2: Registration
    console.log('\n2. Testing registration...');
    const timestamp = Date.now();
    const testEmail = `test${timestamp}@example.com`;
    
    // Navigate to login page
    await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle0' });
    
    // Switch to sign up
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const signUpButton = buttons.find(btn => btn.textContent.includes('Sign up'));
      if (signUpButton) signUpButton.click();
    });
    
    await new Promise(r => setTimeout(r, 500));
    
    // Fill registration form
    await page.type('input[placeholder="John Doe"]', 'Test User');
    await page.type('input[type="email"]', testEmail);
    await page.type('input[type="password"]', 'password123');
    
    console.log('✓ Form filled with:', testEmail);
    
    // Submit
    await page.click('button[type="submit"]');
    
    // Wait for response
    await new Promise(r => setTimeout(r, 3000));
    
    const currentUrl = page.url();
    const isLoggedIn = !currentUrl.includes('/login');
    
    console.log('✓ Registration result:');
    console.log('  - Current URL:', currentUrl);
    console.log('  - Logged in:', isLoggedIn);
    
    // Take screenshot
    await page.screenshot({ path: 'ui-analysis/auth-test-result.png' });
    
    // Test 3: Check user session
    if (isLoggedIn) {
      console.log('\n3. Testing session...');
      
      // Check for logout button
      const logoutButton = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        return buttons.some(btn => btn.textContent.includes('Logout'));
      });
      console.log('✓ Logout button present:', logoutButton);
      
      // Navigate to preferences (user-specific page)
      await page.goto('http://localhost:3000/preferences', { waitUntil: 'networkidle0' });
      const preferencesLoaded = await page.$('h1');
      const preferencesTitle = preferencesLoaded ? await page.$eval('h1', el => el.textContent) : '';
      console.log('✓ User-specific page loaded:', preferencesTitle);
    }
    
    console.log('\n✅ Authentication test complete!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (page) {
      await page.screenshot({ path: 'ui-analysis/auth-test-error.png' });
    }
  } finally {
    await browser.close();
  }
}

testAuth();