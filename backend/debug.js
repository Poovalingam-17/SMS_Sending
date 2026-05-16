const fs = require('fs');
try {
    require('./server.js');
} catch (e) {
    fs.writeFileSync('clean_error.txt', e.stack, 'utf8');
}
