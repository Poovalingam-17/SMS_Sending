const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
    const sessionPath = path.join(__dirname, '../google_messages_isolated_session');
    
    // Check which chrome exists
    const fs = require('fs');
    const possiblePaths = [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
    ];
    let executablePath = undefined;
    for (let p of possiblePaths) {
        if (fs.existsSync(p)) {
        executablePath = p;
        break;
        }
    }

    const browser = await puppeteer.launch({
        headless: false,
        userDataDir: sessionPath,
        executablePath: executablePath,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.goto('https://messages.google.com/web/conversations/new', {waitUntil: 'networkidle2'});
    await new Promise(r => setTimeout(r, 6000));
    
    const inputs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('input:not([type="hidden"]), textarea')).map(el => {
            return {
                tag: el.tagName.toLowerCase(),
                type: el.type,
                placeholder: el.placeholder,
                className: el.className,
                ariaLabel: el.getAttribute('aria-label'),
                id: el.id,
                outerHTML: el.outerHTML.substring(0, 150)
            };
        });
    });
    
    console.log("=== DOM INPUT ELEMENTS ===");
    console.log(JSON.stringify(inputs, null, 2));
    await browser.close();
})();
