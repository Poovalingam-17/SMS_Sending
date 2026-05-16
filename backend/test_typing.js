const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

(async () => {
    const sessionPath = path.join(__dirname, '../google_messages_isolated_session');
    const possiblePaths = [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
    ];
    let executablePath = undefined;
    for (let p of possiblePaths) {
        if (fs.existsSync(p)) { executablePath = p; break; }
    }

    const browser = await puppeteer.launch({
        headless: false,
        userDataDir: sessionPath,
        executablePath: executablePath,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.goto('https://messages.google.com/web/conversations/new', {waitUntil: 'networkidle2'});
    await new Promise(r => setTimeout(r, 4000));
    
    // Type Phone Number
    await page.waitForSelector('input[data-e2e-contact-input]');
    const input = await page.$('input[data-e2e-contact-input]');
    await input.focus();
    // Type slowly
    await page.keyboard.type("7094524729", { delay: 100 });
    await new Promise(r => setTimeout(r, 2000));
    
    await page.screenshot({path: 'step1_typed.png'});
    
    // Press Enter to select
    await page.keyboard.press('Enter');
    await new Promise(r => setTimeout(r, 2000));
    
    await page.screenshot({path: 'step2_first_enter.png'});

    // Press Enter AGAIN
    await page.keyboard.press('Enter');
    await new Promise(r => setTimeout(r, 3000));

    await page.screenshot({path: 'step3_second_enter.png'});
    
    // Try Tab then Enter as a fallback
    await page.keyboard.press('Tab');
    await new Promise(r => setTimeout(r, 500));
    await page.keyboard.press('Enter');
    await new Promise(r => setTimeout(r, 2000));
    await page.screenshot({path: 'step4_tab_enter.png'});

    console.log("FINAL URL:", page.url());
    
    await browser.close();
})();
