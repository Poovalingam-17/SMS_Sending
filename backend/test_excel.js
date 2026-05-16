const path = require('path');
const excelService = require('./services/excelService');
const fs = require('fs');

async function test() {
    // Create a dummy image
    const imagePath = path.join(__dirname, 'screenshots', 'dummy.png');
    if (!fs.existsSync(path.dirname(imagePath))) {
        fs.mkdirSync(path.dirname(imagePath), { recursive: true });
    }
    fs.writeFileSync(imagePath, 'dummy image data base64 or whatever, actually lets copy an existing one if possible');

    // just create a tiny valid red dot png
    const pngHex = "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8cfc000000301010018dd8d400000000049454e44ae426082";
    fs.writeFileSync(imagePath, Buffer.from(pngHex, 'hex'));

    const data = [
        { Name: "Test User 1", Screenshot: "/screenshots/dummy.png" }
    ];

    const outPath = path.join(__dirname, 'test_out.xlsx');

    console.log("Generating excel...");
    await excelService.generateExcel(data, outPath);
    console.log("Done. Check test_out.xlsx");
}

test().catch(console.error);
