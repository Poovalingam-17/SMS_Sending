const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');

let globalBrowser = null;
let globalPage = null;
let isFirstRun = true;

// Helper function to check login state
async function checkLoginState(page) {
  return await page.evaluate(() => {
    return !!(document.querySelector('[aria-label="Start chat"]') ||
      document.querySelector('mw-main-nav') ||
      document.querySelector('input[placeholder*="Search"]') ||
      document.querySelector('[data-e2e-conversation-list]'));
  });
}

// Helper function to wait for element with retry
async function waitForElement(page, selectors, timeout = 10000, interval = 500) {
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    for (const selector of selectors) {
      try {
        const element = await page.$(selector);
        if (element) {
          const isVisible = await page.evaluate(el => {
            const style = window.getComputedStyle(el);
            return style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              style.opacity !== '0' &&
              el.offsetWidth > 0 &&
              el.offsetHeight > 0;
          }, element);

          if (isVisible) {
            return { element, selector };
          }
        }
      } catch (e) {
        // Ignore errors and continue
      }
    }
    await new Promise(r => setTimeout(r, interval));
  }

  throw new Error(`Element not found with selectors: ${selectors.join(', ')}`);
}

// Helper function to clear input field
async function clearInput(page, element) {
  await element.click({ clickCount: 3 }); // Triple click to select all
  await new Promise(r => setTimeout(r, 300));
  await page.keyboard.press('Backspace');
  await new Promise(r => setTimeout(r, 500));
}

// Process handlers for cleanup
process.on('SIGINT', async () => {
  console.log('Received SIGINT, closing browser...');
  await exports.closeGoogleMessages();
  process.exit();
});

process.on('SIGTERM', async () => {
  console.log('Received SIGTERM, closing browser...');
  await exports.closeGoogleMessages();
  process.exit();
});

exports.initGoogleMessages = async () => {
  if (globalBrowser && globalPage) {
    // Check if page is still usable
    try {
      await globalPage.evaluate(() => document.title);
      return { browser: globalBrowser, page: globalPage };
    } catch (e) {
      // Page is dead, close and reinitialize
      await exports.closeGoogleMessages();
    }
  }

  // Find regular Chrome on Windows
  const possiblePaths = [
    'C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe',
    'C:\\\\Program Files (x86)\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe'
  ];
  let executablePath = undefined;
  for (let p of possiblePaths) {
    if (fs.existsSync(p)) {
      executablePath = p;
      break;
    }
  }

  const sessionPath = path.join(__dirname, '../../google_messages_isolated_session');

  // Ensure session directory exists
  if (!fs.existsSync(sessionPath)) {
    fs.mkdirSync(sessionPath, { recursive: true });
  }

  console.log("Launching isolated browser for Google Messages Automation...");

  try {
    globalBrowser = await puppeteer.launch({
      headless: false,
      userDataDir: sessionPath,
      executablePath: executablePath,
      defaultViewport: null,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-notifications',
        '--disable-blink-features=AutomationControlled',
        '--start-maximized',
        '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process'
      ],
      ignoreDefaultArgs: ['--enable-automation']
    });

    globalPage = await globalBrowser.newPage();

    // Set a normal desktop viewport
    await globalPage.setViewport({ width: 1280, height: 800 });

    // Set user agent to appear more like a real browser
    await globalPage.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    console.log("Navigating to Google Messages Web...");
    await globalPage.goto('https://messages.google.com/web/', {
      waitUntil: 'networkidle2',
      timeout: 60000
    });

    // Check login state
    const isLoggedIn = await checkLoginState(globalPage);
    isFirstRun = !isLoggedIn;

    if (!isLoggedIn) {
      console.log(`
        ========================================================
        IMPORTANT: You are not logged in. A Chromium window 
        has opened. Please scan the QR code with your phone's 
        Google Messages app within 60 seconds!
        ========================================================
      `);

      try {
        console.log("Waiting up to 3 minutes for you to scan the QR code...");

        await globalPage.waitForFunction(checkLoginState, {
          timeout: 180000,
          polling: 1000
        });

        isFirstRun = true;
        console.log("Successfully logged in!");
        await new Promise(r => setTimeout(r, 5000));
      } catch (e) {
        if (e.name === 'TimeoutError') {
          console.error("Authentication timeout - no QR code scan detected");
          await exports.closeGoogleMessages();
          throw new Error("Authentication failed: QR code not scanned in time");
        }
        throw e;
      }
    } else {
      console.log("Already logged in, using existing session");
      await new Promise(r => setTimeout(r, 3000));
    }

    console.log("Google Messages session is ready!");
    return { browser: globalBrowser, page: globalPage };

  } catch (error) {
    console.error("Failed to initialize Google Messages:", error);
    if (globalBrowser) {
      await exports.closeGoogleMessages();
    }
    throw error;
  }
};

exports.sendViaGoogleMessages = async (page, phoneNumber, studentName, messageBody, screenshotPath) => {
  let retryCount = 0;
  const maxRetries = 2;

  // Format the phone number (remove any non-numeric characters)
  const formattedPhone = phoneNumber.toString().replace(/\D/g, '');

  console.log(`\n📱 Sending to: ${studentName} (${formattedPhone})`);

  while (retryCount < maxRetries) {
    try {
      // Step 1: Handle first-load modals
      if (isFirstRun) {
        console.log("Dismissing potential welcome modals...");
        for (let i = 0; i < 3; i++) {
          await page.keyboard.press('Escape');
          await new Promise(r => setTimeout(r, 500));
        }
        isFirstRun = false;
      }

      // Step 2: Navigate to new conversation
      console.log("Navigating to new conversation...");
      await page.goto('https://messages.google.com/web/conversations/new', {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });

      await new Promise(r => setTimeout(r, 3000));

      // Step 3: Find and fill the recipient input
      console.log("Looking for recipient input...");

      const recipientSelectors = [
        'input[placeholder*="name, phone number"]',
        'input[placeholder*="Type a name"]',
        'input[placeholder*="Search"]',
        'input[data-e2e-contact-input]',
        'input[aria-label*="contact"]',
        'input[aria-label*="phone"]',
        'mw-contact-chip-input input',
        'input[type="text"]'
      ];

      let recipientInput = null;

      // Try multiple times to find the input
      for (let attempt = 0; attempt < 5; attempt++) {
        for (const selector of recipientSelectors) {
          try {
            const input = await page.$(selector);
            if (input) {
              const isValid = await page.evaluate(el => {
                const style = window.getComputedStyle(el);
                return style.display !== 'none' &&
                  style.visibility !== 'hidden' &&
                  !el.disabled &&
                  el.offsetWidth > 0;
              }, input);

              if (isValid) {
                recipientInput = input;
                console.log(`✅ Found recipient input with selector: ${selector}`);
                break;
              }
            }
          } catch (e) { }
        }
        if (recipientInput) break;
        await new Promise(r => setTimeout(r, 1000));
      }

      if (!recipientInput) {
        throw new Error("Could not find recipient input field");
      }

      // Step 4: Clear and focus the input
      await clearInput(page, recipientInput);

      // Step 5: Type the phone number character by character
      console.log(`📞 Typing phone number: ${formattedPhone}`);

      // Focus the input
      await recipientInput.focus();
      await new Promise(r => setTimeout(r, 500));

      // Type each digit with realistic delays
      for (let i = 0; i < formattedPhone.length; i++) {
        await page.keyboard.type(formattedPhone[i], { delay: 100 });

        // Small pause every 3-4 digits
        if (i % 4 === 3) {
          await new Promise(r => setTimeout(r, 200));
        }
      }

      await new Promise(r => setTimeout(r, 2000)); // Wait for search

      // Step 6: Press Enter to select the contact
      console.log("⏎ Pressing Enter to select contact...");
      await page.keyboard.press('Enter');
      await new Promise(r => setTimeout(r, 3000));

      // Step 7: Verify contact was selected (check for chip)
      const chipSelectors = [
        '[data-e2e-contact-chip]',
        '.contact-chip',
        'mw-contact-chip',
        '.recipient-chip',
        '[role="button"][tabindex="-1"]'
      ];

      let chipFound = false;
      for (let attempt = 0; attempt < 5; attempt++) {
        for (const selector of chipSelectors) {
          const chip = await page.$(selector);
          if (chip) {
            const chipText = await page.evaluate(el => el.textContent, chip);
            if (chipText && chipText.includes(formattedPhone.slice(-4))) {
              console.log(`✅ Contact chip confirmed (last 4 digits: ${formattedPhone.slice(-4)})`);
              chipFound = true;
              break;
            }
          }
        }
        if (chipFound) break;
        await new Promise(r => setTimeout(r, 1000));
      }

      // We MUST press Tab then Enter to actually START the conversation and close the 'To' field
      // Once the chip is verified (or even if it isn't, as a fallback), this sequence advances the UI into the chat.
      console.log("➡️ Advancing from 'To' field into the Conversation Window...");
      await page.keyboard.press('Tab');
      await new Promise(r => setTimeout(r, 500));
      await page.keyboard.press('Enter');
      await new Promise(r => setTimeout(r, 2500));

      // Step 8: Wait for conversation to be created
      console.log("Waiting for conversation to load...");
      try {
        await page.waitForFunction(
          () => !window.location.href.includes('/new'),
          { timeout: 10000, polling: 500 }
        );
        console.log("✅ Conversation created!");
      } catch (e) {
        console.log("URL didn't change, checking if we're in conversation anyway...");
      }

      await new Promise(r => setTimeout(r, 2000));

      // Step 9: Find message input
      console.log("Looking for message input...");

      const messageSelectors = [
        'textarea[placeholder*="message"]',
        'textarea[placeholder*="Message"]',
        'textarea[placeholder*="RCS"]',
        'textarea[placeholder*="Text"]',
        'textarea[data-e2e-message-input]',
        'div[contenteditable="true"]',
        'mw-message-compose-area textarea',
        '[role="textbox"]',
        'div[contenteditable]',
        'textarea' // Ultimate fallback
      ];

      const { element: messageInput } = await waitForElement(page, messageSelectors, 10000);
      console.log("✅ Message input found!");

      // Step 10: Type the message
      console.log("✍️ Typing message...");
      await messageInput.focus();
      await messageInput.click();
      await new Promise(r => setTimeout(r, 500));

      // Clear any existing text
      await page.keyboard.down('Control');
      await page.keyboard.press('A');
      await page.keyboard.up('Control');
      await page.keyboard.press('Backspace');
      await new Promise(r => setTimeout(r, 500));

      // Type the message with realistic delays
      const lines = messageBody.split('\n');
      for (let i = 0; i < lines.length; i++) {
        await page.keyboard.type(lines[i], { delay: 50 });
        if (i < lines.length - 1) {
          // Use Shift+Enter to create a new line inside the SAME message bubble
          await page.keyboard.down('Shift');
          await page.keyboard.press('Enter');
          await page.keyboard.up('Shift');
          await new Promise(r => setTimeout(r, 100));
        }
      }

      await new Promise(r => setTimeout(r, 1000));

      // Step 11: Send the message
      console.log("📤 Sending message...");
      let sent = false;

      // Try send button first
      const sendButtonSelectors = [
        'button[aria-label*="Send"]',
        'button[data-e2e-send-text-button]',
        'mw-message-send-button button',
        '.send-button button',
        'button[aria-label*="send message"]'
      ];

      for (const selector of sendButtonSelectors) {
        try {
          const sendButton = await page.$(selector);
          if (sendButton) {
            const isDisabled = await page.evaluate(btn => {
              return btn.disabled ||
                btn.getAttribute('aria-disabled') === 'true' ||
                btn.hasAttribute('disabled');
            }, sendButton);

            if (!isDisabled) {
              await sendButton.click();
              console.log(`✅ Clicked send button`);
              sent = true;
              break;
            }
          }
        } catch (e) { }
      }

      // Fallback: Press Enter
      if (!sent) {
        console.log("Using Enter key to send...");
        await messageInput.focus();
        await page.keyboard.press('Enter');
        sent = true;
      }

      // Step 12: Wait for message to be sent
      console.log("⏳ Waiting for message to send...");
      await new Promise(r => setTimeout(r, 7000));

      // Step 13: Take screenshot
      console.log("📸 Taking screenshot...");
      await page.screenshot({
        path: screenshotPath,
        fullPage: false
      });

      console.log(`✅ Message sent successfully to ${studentName}!`);
      return { success: true };

    } catch (err) {
      console.error(`❌ Error on attempt ${retryCount + 1}:`, err.message);
      retryCount++;

      if (retryCount >= maxRetries) {
        // Take error screenshot
        try {
          await page.screenshot({
            path: screenshotPath.replace('.png', '_error.png'),
            fullPage: true
          });
        } catch (e) { }

        throw new Error(`Failed to send message to ${studentName}: ${err.message}`);
      }

      console.log(`Waiting 3 seconds before retry...`);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
};

// Main function to read Excel and send messages
exports.sendBulkMessagesFromExcel = async (excelPath, screenshotDir) => {
  try {
    // Read Excel file
    console.log(`📖 Reading Excel file: ${excelPath}`);
    const workbook = XLSX.readFile(excelPath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    console.log(`Found ${data.length} students in Excel`);

    // Initialize browser
    const { page } = await exports.initGoogleMessages();

    // Ensure screenshot directory exists
    if (!fs.existsSync(screenshotDir)) {
      fs.mkdirSync(screenshotDir, { recursive: true });
    }

    // Send messages to each student
    for (let i = 0; i < data.length; i++) {
      const student = data[i];

      // Extract student data
      const registerNumber = student['Register Number'] || student['Register_Number'];
      const studentName = student['Student Name'] || student['Student_Name'];
      const phoneNumber = student['Parent Phone Number'] || student['Parent_Phone_Number'];

      // Extract marks (adjust column names as needed)
      const marks = {
        OOSE: parseInt(student['OOSE'] || student['OOSE'] || 0),
        EAI: parseInt(student['EAI'] || student['EAI'] || 0),
        RES: parseInt(student['RES'] || student['RES'] || 0),
        NS: parseInt(student['NS'] || student['NS'] || 0),
        DM: parseInt(student['DM'] || student['DM'] || 0),
        CC: parseInt(student['CC'] || student['CC'] || 0),
        ESIOT: parseInt(student['ESIOT'] || student['ESIOT'] || 0)
      };

      // Create screenshot path
      const screenshotPath = path.join(screenshotDir, `${registerNumber}_${Date.now()}.png`);

      console.log(`\n📨 [${i + 1}/${data.length}] Processing: ${studentName}`);

      // Send message
      try {
        await exports.sendViaGoogleMessages(
          page,
          phoneNumber,
          studentName,
          marks,
          screenshotPath
        );

        // Wait between messages to avoid rate limiting
        if (i < data.length - 1) {
          console.log("⏱️ Waiting 5 seconds before next message...");
          await new Promise(r => setTimeout(r, 5000));
        }
      } catch (error) {
        console.error(`❌ Failed to send to ${studentName}:`, error.message);
        // Continue with next student
      }
    }

    console.log("\n✅ All messages processed!");

  } catch (error) {
    console.error("Error in bulk send:", error);
    throw error;
  } finally {
    // Close browser
    await exports.closeGoogleMessages();
  }
};

exports.closeGoogleMessages = async () => {
  if (globalBrowser) {
    try {
      await globalBrowser.close();
    } catch (e) {
      console.error("Error closing browser:", e.message);
    } finally {
      globalBrowser = null;
      globalPage = null;
      isFirstRun = true;
      console.log("Closed Google Messages browser.");
    }
  }
};

// Legacy function kept for compatibility
exports.sendAndCapture = async (phoneNumber, messageBody, screenshotPath) => {
  console.log("Warning: Using legacy method. Please use sendViaGoogleMessages instead.");

  if (!globalPage) {
    await exports.initGoogleMessages();
  }

  const marks = { OOSE: 0, EAI: 0, RES: 0, NS: 0, DM: 0, CC: 0, ESIOT: 0 };
  return exports.sendViaGoogleMessages(globalPage, phoneNumber, "Student", marks, screenshotPath);
};

// If running directly (not imported)
if (require.main === module) {
  // Example usage
  const excelPath = path.join(__dirname, 'SMS.xlsx');
  const screenshotDir = path.join(__dirname, 'screenshots');

  exports.sendBulkMessagesFromExcel(excelPath, screenshotDir)
    .then(() => {
      console.log("Script completed successfully");
      process.exit(0);
    })
    .catch(error => {
      console.error("Script failed:", error);
      process.exit(1);
    });
}