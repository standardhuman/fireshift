const puppeteer = require('puppeteer');

async function testPuppeteer() {
  console.log('Testing Puppeteer installation...');
  
  try {
    // Launch a new browser instance
    const browser = await puppeteer.launch({
      headless: 'new', // Use new headless mode
      args: ['--no-sandbox', '--disable-setuid-sandbox'] // Required for some environments
    });
    
    // Create a new page
    const page = await browser.newPage();
    
    // Navigate to a website
    await page.goto('https://example.com');
    
    // Get the page title
    const title = await page.title();
    console.log('Page title:', title);
    
    // Take a screenshot
    await page.screenshot({ path: 'example-screenshot.png' });
    console.log('Screenshot saved as example-screenshot.png');
    
    // Close the browser
    await browser.close();
    
    console.log('✅ Puppeteer is working correctly!');
  } catch (error) {
    console.error('❌ Error testing Puppeteer:', error);
  }
}

testPuppeteer();