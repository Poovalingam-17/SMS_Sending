const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

exports.generatePDF = (records, history, fullOutputPath) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ margin: 50 });
            const stream = fs.createWriteStream(fullOutputPath);
            doc.pipe(stream);

            doc.fontSize(20).text(`SMS Delivery Report - ${history.class_name} (${history.section})`, { align: 'center' });
            doc.fontSize(12).text(`Department: ${history.department}`, { align: 'center' });
            doc.fontSize(12).text(`Advisor: ${history.advisor_name}`, { align: 'center' });
            doc.fontSize(12).text(`Date: ${new Date().toLocaleString()}`, { align: 'center' });
            doc.moveDown(2);

            records.forEach((record, index) => {
                if (index > 0) {
                    doc.addPage();
                }

                doc.fontSize(16).text(`Student: ${record.name} (${record.register_no})`);
                doc.fontSize(12).text(`Phone: ${record.parent_phone}`);
                doc.text(`Status: ${record.status.toUpperCase()}`);
                
                if (record.status === 'failed' && record.error_message) {
                    doc.fillColor('red').text(`Error: ${record.error_message}`).fillColor('black');
                }
                
                // Add subjects and marks
                doc.moveDown(0.5);
                doc.fontSize(14).text('Marks:');
                doc.fontSize(12);
                let marksObj = record.subject_marks_json;
                if (marksObj instanceof Map) {
                    for (let [subject, mark] of marksObj.entries()) {
                        doc.text(`- ${subject}: ${mark}`);
                    }
                } else if (typeof marksObj === 'object') {
                    for (let subject in marksObj) {
                        doc.text(`- ${subject}: ${marksObj[subject]}`);
                    }
                }
                
                doc.moveDown(1);
                
                // Embed screenshot if it exists and status is 'sent'
                if (record.status === 'sent' && record.screenshot_path) {
                    // screenshot_path typically starts with /screenshots/...
                    // We need to resolve it to absolute path on the backend
                    const absoluteScreenshotPath = path.join(__dirname, '..', record.screenshot_path);
                    if (fs.existsSync(absoluteScreenshotPath)) {
                        doc.fontSize(14).text('Screenshot:');
                        doc.moveDown(0.5);
                        // Make sure image fits within width bounds
                        doc.image(absoluteScreenshotPath, { width: 450, align: 'center' });
                    } else {
                        doc.fillColor('red').text('Screenshot file not found on disk.').fillColor('black');
                    }
                }
                
            });

            doc.end();

            stream.on('finish', () => resolve(fullOutputPath));
            stream.on('error', (err) => reject(err));
        } catch (error) {
            reject(error);
        }
    });
};
