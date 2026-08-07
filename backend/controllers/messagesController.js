const MessageHistory = require('../models/MessageHistory');
const StudentRecord = require('../models/StudentRecord');
const excelService = require('../services/excelService');
const smsService = require('../services/smsService');
const pdfService = require('../services/pdfService');
const fs = require('fs');
const path = require('path');

// Keep track of campaigns that user requested to stop
const stoppedCampaigns = new Set();

exports.processAndSendMessages = async (req, res) => {
    try {
        const { department, class_name, year, section, advisor_name, test_name, sender_number } = req.body;
        const file = req.file;

        if (!file) return res.status(400).json({ msg: 'Please upload an Excel file' });

        // 1. Parse Excel array
        const studentsData = await excelService.parseExcel(file.buffer);

        // 2. Create MessageHistory
        const history = await MessageHistory.create({
            user_id: req.user.id,
            department,
            class_name,
            year,
            section,
            advisor_name,
            test_name,
            sender_number,
            total_students: studentsData.length
        });

        // Helper to find a key case-insensitively
        const findKey = (row, possibleKeys) => {
            const rowKeys = Object.keys(row);
            const foundKey = rowKeys.find(k => possibleKeys.includes(k.trim().toLowerCase()));
            return foundKey ? row[foundKey] : undefined;
        };

        // 3. Save initial StudentRecords as pending
        const records = studentsData.map(student => ({
            history_id: history.id,
            register_no: findKey(student, ['register number', 'reg no', 'register_no']),
            name: findKey(student, ['student name', 'name']),
            parent_phone: findKey(student, ['parent phone number', 'parent phone', 'phone']),
            subject_marks_json: extractMarks(student),
            status: 'pending'
        }));
        await StudentRecord.bulkCreate(records);

        // Send immediate response so frontend can poll status
        res.status(202).json({
            msg: 'Processing started',
            history_id: history.id,
            total: studentsData.length
        });

        // 4. Background Processing (SMS & Screenshot)
        processBatchAsync(history, advisor_name, req.user.id);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.stopCampaign = async (req, res) => {
    try {
        const historyId = req.params.id;
        if (!historyId) return res.status(400).json({ msg: 'History ID is required' });

        stoppedCampaigns.add(historyId.toString());
        
        // Update history status if it's not finished
        await MessageHistory.update(
            { status: 'stopped' },
            { where: { id: historyId } }
        );
        
        res.status(200).json({ msg: 'Campaign stop requested' });
    } catch (err) {
        console.error("Stop campaign error:", err.message);
        res.status(500).send('Server Error');
    }
};

function extractMarks(studentRow) {
    const marks = {};
    for (let key in studentRow) {
        const cleanKey = key.trim().toLowerCase();
        const skipKeys = [
            'register number', 'reg no', 'register_no', 
            'student name', 'name', 
            'parent phone number', 'parent phone', 'phone',
            's.no', 'sno', 'sl no', 'serial no'
        ];
        
        if (!skipKeys.includes(cleanKey)) {
            // Safe JSON key replacing '.' with '_'
            const safeKey = key.trim().replace(/\./g, '_').replace(/\$/g, '');
            marks[safeKey] = String(studentRow[key]);
        }
    }
    return marks;
}

async function processBatchAsync(history, advisorName, userId) {
    const records = await StudentRecord.findAll({
        where: { history_id: history.id, status: 'pending' }
    });
    const resultsData = [];

    // Initialize Google Messages
    let browserPage = null;
    try {
        console.log("Initializing Google Messages session...");
        const session = await smsService.initGoogleMessages();
        browserPage = session.page;
    } catch (e) {
        console.error("Failed to initialize Google Messages:", e);
        for (let record of records) {
            record.status = 'failed';
            record.error_message = "Initialization failed: " + e.message;
            await record.save();
        }
        return; // exit batch
    }

    for (let record of records) {
        let attempts = 0;
        const maxRetries = 3;
        let success = false;
        let finalError = null;

        // Check if stopped before processing the next record
        if (stoppedCampaigns.has(history.id.toString())) {
            console.log(`Campaign ${history.id} gracefully stopped.`);
            break;
        }

        while (attempts < maxRetries && !success) {
            attempts++;
            try {
                // Compose message
                let msgBody = `V.S.B ENGINEERING COLLEGE, KARUR\n`;
                msgBody += `${history.test_name}\n`;
                msgBody += `EXAM RESULT\n`;
                msgBody += `NAME : ${record.name}\n`;
                msgBody += `REGISTER NO. : ${record.register_no}\n`;

                const marksObj = record.subject_marks_json;
                if (marksObj instanceof Map) {
                    for (let [subject, mark] of marksObj.entries()) {
                        msgBody += `${subject.toUpperCase()} : ${mark}\n`;
                    }
                } else if (marksObj && typeof marksObj === 'object') {
                    for (let subject in marksObj) {
                        msgBody += `${subject.toUpperCase()} : ${marksObj[subject]}\n`;
                    }
                }

                msgBody += `CLASS ADVISOR NAME : ${advisorName}`;

                // Send SMS & Capture Screenshot via Google Messages
                const screenshotFilename = `${record.register_no}_${record.name.replace(/\s+/g, '')}_${Date.now()}.png`;
                const screenshotPath = path.join(__dirname, '../screenshots', screenshotFilename);

                // Ensure dir exists
                if (!fs.existsSync(path.dirname(screenshotPath))) {
                    fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
                }

                // Send via Google Messages
                console.log(`[Attempt ${attempts}/${maxRetries}] Processing student ${record.name}...`);
                await smsService.sendViaGoogleMessages(browserPage, record.parent_phone, record.name, msgBody, screenshotPath);

                // Update DB record
                record.status = 'sent';
                record.screenshot_path = `/screenshots/${screenshotFilename}`;
                await record.save();

                const marksForExcel = marksObj instanceof Map ? Object.fromEntries(marksObj) : (marksObj || {});
                resultsData.push({
                    'Register Number': record.register_no,
                    'Student Name': record.name,
                    ...marksForExcel,
                    'Parent Phone Number': record.parent_phone,
                    'Screenshot': record.screenshot_path
                });

                success = true; // Break the retry loop
            } catch (err) {
                console.error(`Attempt ${attempts} failed for ${record.register_no}:`, err);
                finalError = err;

                if (attempts < maxRetries) {
                    console.log(`Waiting before retrying for ${record.name}...`);
                    await new Promise(r => setTimeout(r, 3000)); // Wait 3 seconds before retry

                    try {
                        // Refresh the page to reset any broken state in Google Messages UI before the retry
                        console.log("Refreshing Google Messages UI before retry...");
                        await browserPage.goto('https://messages.google.com/web/', { waitUntil: 'networkidle2' });
                        await new Promise(r => setTimeout(r, 2000));
                    } catch (e) { }
                }
            }
        }

        if (!success) {
            console.error(`All ${maxRetries} attempts failed for ${record.register_no}. Marking as failed.`);
            record.status = 'failed';
            record.error_message = finalError ? finalError.message : 'Unknown error';
            await record.save();

            const marksForExcel = marksObj instanceof Map ? Object.fromEntries(marksObj) : (marksObj || {});
            resultsData.push({
                'Register Number': record.register_no,
                'Student Name': record.name,
                ...marksForExcel,
                'Parent Phone Number': record.parent_phone,
                'Screenshot': 'ERROR: ' + (finalError ? finalError.message : 'Unknown error')
            });
        }
    }

    // Cleanup browser session
    await smsService.closeGoogleMessages();

    // 5. Generate output Excel and PDF
    try {
        // Ensure all file streams are closed and wrote to disk by adding a small delay
        console.log("Waiting 2 seconds to ensure all screenshots are written to disk...");
        await new Promise(r => setTimeout(r, 2000));

        const baseFileName = `Output_${history.class_name}_${history.section}_${Date.now()}`;
        const outFileName = `${baseFileName}.xlsx`;
        const pdfFileName = `${baseFileName}.pdf`;
        const outDirPath = path.join(__dirname, '../outputs', String(userId));
        
        if (!fs.existsSync(outDirPath)) {
            fs.mkdirSync(outDirPath, { recursive: true });
        }
        
        const fullOutputPath = path.join(outDirPath, outFileName);
        const fullPdfOutputPath = path.join(outDirPath, pdfFileName);

        console.log("Generating Excel and PDF reports...");
        await excelService.generateExcel(resultsData, fullOutputPath);
        await pdfService.generatePDF(records, history, fullPdfOutputPath);

        // Update history
        history.output_file_path = fullOutputPath;
        history.pdf_file_path = fullPdfOutputPath;
        await history.save();
        console.log("Reports generated successfully.");
    } catch (e) {
        console.error('Failed to generate output files:', e);
    } finally {
        // Cleanup the set so it doesn't grow indefinitely
        stoppedCampaigns.delete(history.id.toString());
    }
}
