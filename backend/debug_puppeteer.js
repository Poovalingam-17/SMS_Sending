const smsService = require('./services/smsService');
const fs = require('fs');

smsService.initGoogleMessages().then(() => {
    console.log("Success");
    process.exit(0);
}).catch(e => {
    fs.writeFileSync('puppeteer_error.txt', e.stack || e.message);
    process.exit(1);
});
