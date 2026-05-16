const xlsx = require('xlsx');
const exceljs = require('exceljs');
const fs = require('fs');
const path = require('path');

exports.parseExcel = async (buffer) => {
    return new Promise((resolve, reject) => {
        try {
            const workbook = xlsx.read(buffer, { type: 'buffer' });
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            const data = xlsx.utils.sheet_to_json(sheet);

            // Basic validation
            if (data.length === 0) {
                throw new Error("Excel file is empty");
            }
            resolve(data);
        } catch (err) {
            reject(err);
        }
    });
};

exports.generateExcel = async (dataArray, outputPath) => {
    try {
        const workbook = new exceljs.Workbook();
        const worksheet = workbook.addWorksheet('Processed Results');

        if (dataArray.length === 0) {
            await workbook.xlsx.writeFile(outputPath);
            return outputPath;
        }

        // Get headers from the first object
        const headers = Object.keys(dataArray[0]);

        // Define columns
        worksheet.columns = headers.map(header => ({
            header: header,
            key: header,
            width: header === 'Screenshot' ? 30 : 20 // Make screenshot column wider
        }));

        // Add rows and images
        for (let i = 0; i < dataArray.length; i++) {
            const rowData = dataArray[i];
            const row = worksheet.addRow(rowData);
            const rowIndex = i + 2; // +1 for 1-based index, +1 for header row

            // Make the row taller to fit the image
            row.height = 100;

            // Handle the Screenshot column
            if (rowData.Screenshot && typeof rowData.Screenshot === 'string') {
                let imagePath = rowData.Screenshot;

                // Convert relative path to absolute path
                if (imagePath.startsWith('/screenshots/')) {
                    imagePath = path.join(__dirname, '..', 'screenshots', path.basename(imagePath));
                }

                if (fs.existsSync(imagePath) && !imagePath.startsWith('ERROR:')) {
                    const imageId = workbook.addImage({
                        filename: imagePath,
                        extension: 'png',
                    });

                    // Find the column index for 'Screenshot' (0-based for exceljs addImage)
                    const colIndex = headers.indexOf('Screenshot');

                    if (colIndex !== -1) {
                        const cell = row.getCell(colIndex + 1);

                        // Clear the text content explicitly 
                        cell.value = null;

                        // Add the image to the specific cell using fixed pixel extensions instead of stretching to bottom right. This fixes row-bleeding bugs in Excel.
                        worksheet.addImage(imageId, {
                            tl: { col: colIndex + 0.1, row: rowIndex - 1 + 0.1 }, // slight padding from top-left
                            ext: { width: 180, height: 120 }, // Fixed size to fit neatly inside the 100pt row height
                            editAs: 'oneCell' // Anchor the image to the cell
                        });
                    }
                }
            }
        }

        // Style the header
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

        // Center all cells vertically
        worksheet.eachRow((row) => {
            row.eachCell((cell) => {
                cell.alignment = { vertical: 'middle', wrapText: true };
            });
        });

        console.log(`Successfully generated rows for ${dataArray.length} students. Saving now...`);
        await workbook.xlsx.writeFile(outputPath);
        console.log(`Output EXCEL saved at: ${outputPath}`);
        return outputPath;
    } catch (err) {
        throw err;
    }
};
