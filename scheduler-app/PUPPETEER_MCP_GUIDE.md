# Puppeteer MCP Tool Guide

## Installation Complete ✅

The Puppeteer MCP (Model Context Protocol) tool has been successfully installed in your FireShift project.

## What is Puppeteer MCP?

Puppeteer MCP is a server that provides browser automation capabilities through the Model Context Protocol. It allows AI assistants to:
- Navigate web pages
- Take screenshots
- Extract data from websites
- Fill forms
- Interact with web applications
- Perform automated testing

## Installed Packages

1. **@modelcontextprotocol/server-puppeteer** - The MCP server for Puppeteer
2. **puppeteer** - Headless Chrome automation library

## Configuration

The MCP configuration is stored in `puppeteer-mcp-config.json`.

## Usage Examples

### Basic Page Navigation
```javascript
const puppeteer = require('puppeteer');

const browser = await puppeteer.launch();
const page = await browser.newPage();
await page.goto('https://example.com');
await browser.close();
```

### Taking Screenshots
```javascript
await page.screenshot({ path: 'screenshot.png' });
```

### Extracting Data
```javascript
const title = await page.title();
const content = await page.evaluate(() => document.body.innerText);
```

### Form Interaction
```javascript
await page.type('#email', 'user@example.com');
await page.type('#password', 'password');
await page.click('#submit-button');
```

## Integration with FireShift

Puppeteer can be used in FireShift for:

1. **Automated Testing**
   - Test the preference submission flow
   - Verify schedule displays correctly
   - Check export functionality

2. **Data Collection**
   - Scrape shift data from external sources
   - Import lead information from other systems

3. **Report Generation**
   - Generate PDF reports with actual browser rendering
   - Create visual reports with screenshots

4. **External Integrations**
   - Automate interactions with external scheduling systems
   - Sync data with third-party applications

## Example: Automated Schedule Testing

```javascript
const puppeteer = require('puppeteer');

async function testScheduleView() {
  const browser = await puppeteer.launch({ headless: false });
  const page = await browser.newPage();
  
  // Navigate to FireShift
  await page.goto('http://localhost:3000');
  
  // Login
  await page.type('#email', 'admin@fireshift.com');
  await page.type('#password', 'password');
  await page.click('button[type="submit"]');
  
  // Navigate to schedule view
  await page.waitForNavigation();
  await page.goto('http://localhost:3000/schedule/calendar');
  
  // Take screenshot of schedule
  await page.screenshot({ 
    path: 'schedule-calendar.png',
    fullPage: true 
  });
  
  // Test export functionality
  await page.click('button[aria-label="Export"]');
  await page.click('input[value="csv"]');
  await page.click('button[type="submit"]');
  
  await browser.close();
}
```

## Running the MCP Server

To start the Puppeteer MCP server:

```bash
npx @modelcontextprotocol/server-puppeteer
```

## Troubleshooting

1. **Chrome/Chromium not found**
   - Puppeteer downloads Chromium automatically on first run
   - If issues persist, set `PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=false`

2. **Permission errors**
   - Add `--no-sandbox` flag in headless environments
   - Ensure proper file permissions for screenshot/PDF generation

3. **Memory issues**
   - Close browser instances properly
   - Use `page.close()` when done with pages
   - Monitor memory usage in long-running scripts

## Security Considerations

- Never hardcode credentials in Puppeteer scripts
- Use environment variables for sensitive data
- Be cautious when automating login flows
- Respect robots.txt and terms of service
- Implement proper error handling

## Next Steps

1. Create automated tests for FireShift features
2. Build scheduled reporting with Puppeteer
3. Implement visual regression testing
4. Add web scraping for shift data imports

The Puppeteer MCP tool is now ready to use in your FireShift project!