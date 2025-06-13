const puppeteer = require('puppeteer');

async function testSimpleFlow() {
  console.log('🔥 FireShift Simple Flow Test\n');
  
  const browser = await puppeteer.launch({
    headless: true, // Run in headless mode for speed
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  try {
    // Test 1: Check all main routes
    console.log('📍 Checking all main routes...\n');
    
    const routes = [
      { path: '/', name: 'Homepage' },
      { path: '/shifts', name: 'Shifts' },
      { path: '/login', name: 'Login' },
      { path: '/admin', name: 'Admin' },
      { path: '/admin/leads', name: 'Admin Leads' },
      { path: '/admin/shifts', name: 'Admin Shifts' },
      { path: '/preferences', name: 'Preferences' },
      { path: '/preferences/review', name: 'Preferences Review' },
      { path: '/schedule/calendar', name: 'Schedule Calendar' },
      { path: '/schedule/list', name: 'Schedule List' },
      { path: '/schedule/coverage', name: 'Schedule Coverage' },
      { path: '/schedule/manage', name: 'Schedule Management' },
      { path: '/reports', name: 'Reports Dashboard' },
      { path: '/reports/leads', name: 'Lead Reports' },
      { path: '/reports/coverage', name: 'Coverage Reports' }
    ];
    
    for (const route of routes) {
      try {
        const response = await page.goto(`http://localhost:3001${route.path}`, { 
          waitUntil: 'domcontentloaded',
          timeout: 10000 
        });
        
        const status = response.status();
        const title = await page.title();
        const url = page.url();
        
        if (status === 200) {
          console.log(`✅ ${route.name}: OK`);
          console.log(`   Title: ${title}`);
          console.log(`   URL: ${url}`);
        } else {
          console.log(`⚠️  ${route.name}: Status ${status}`);
        }
        
        // Check for any console errors
        page.on('console', msg => {
          if (msg.type() === 'error') {
            console.log(`   ❌ Console Error: ${msg.text()}`);
          }
        });
        
        console.log('');
      } catch (error) {
        console.log(`❌ ${route.name}: Failed to load`);
        console.log(`   Error: ${error.message}\n`);
      }
    }
    
    // Test 2: Check page content
    console.log('📍 Checking page content...\n');
    
    await page.goto('http://localhost:3001', { waitUntil: 'networkidle2' });
    
    // Get all text content
    const textContent = await page.evaluate(() => {
      return {
        headings: Array.from(document.querySelectorAll('h1, h2, h3')).map(h => h.textContent.trim()),
        buttons: Array.from(document.querySelectorAll('button')).map(b => b.textContent.trim()),
        links: Array.from(document.querySelectorAll('a')).map(a => a.textContent.trim()).filter(t => t)
      };
    });
    
    console.log('Page Content Analysis:');
    console.log(`- Headings: ${textContent.headings.join(', ')}`);
    console.log(`- Buttons: ${textContent.buttons.join(', ')}`);
    console.log(`- Links: ${textContent.links.join(', ')}`);
    
    // Test 3: Performance metrics
    console.log('\n📍 Performance Metrics...\n');
    
    const metrics = await page.metrics();
    console.log(`Memory Usage: ${(metrics.JSHeapUsedSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`DOM Nodes: ${metrics.Nodes}`);
    console.log(`Event Listeners: ${metrics.JSEventListeners}`);
    
    console.log('\n✅ Testing completed!');
    
  } catch (error) {
    console.error('\n❌ Test error:', error);
  } finally {
    await browser.close();
  }
}

testSimpleFlow();