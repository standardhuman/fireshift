const puppeteer = require('puppeteer');
const fs = require('fs').promises;

async function captureUIState() {
  console.log('📸 Capturing current UI state...\n');
  
  await fs.mkdir('ui-analysis', { recursive: true });
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--window-size=1920,1080']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  
  const pages = [
    { url: 'http://localhost:3001/', name: 'homepage' },
    { url: 'http://localhost:3001/shifts', name: 'shifts' },
    { url: 'http://localhost:3001/login', name: 'login' },
    { url: 'http://localhost:3001/schedule/calendar', name: 'schedule' },
    { url: 'http://localhost:3001/reports', name: 'reports' }
  ];
  
  for (const pageInfo of pages) {
    await page.goto(pageInfo.url, { waitUntil: 'networkidle2' });
    await page.screenshot({ 
      path: `ui-analysis/${pageInfo.name}-current.png`,
      fullPage: true 
    });
    console.log(`✅ Captured ${pageInfo.name}`);
  }
  
  await browser.close();
  console.log('\n✅ UI analysis complete!');
}

captureUIState();