const MessageHistory = require('../models/MessageHistory');
const StudentRecord = require('../models/StudentRecord');
const path = require('path');
const fs = require('fs');

exports.getUserHistory = async (req, res) => {
    try {
        const history = await MessageHistory.findAll({
            where: { user_id: req.user.id },
            order: [['processed_date', 'DESC']]
        });
        res.json(history);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.getHistoryDetails = async (req, res) => {
    try {
        const history = await MessageHistory.findOne({
            where: { id: req.params.id, user_id: req.user.id }
        });
        if (!history) return res.status(404).json({ msg: 'History not found' });

        const records = await StudentRecord.findAll({
            where: { history_id: req.params.id }
        });
        res.json({ history, records });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.downloadExcel = async (req, res) => {
    try {
        const history = await MessageHistory.findOne({
            where: { id: req.params.id, user_id: req.user.id }
        });
        if (!history || !history.output_file_path) {
            return res.status(404).json({ msg: 'File not found' });
        }

        const filePath = path.resolve(history.output_file_path);
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ msg: 'File no longer exists on server' });
        }

        res.download(filePath);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.downloadPDF = async (req, res) => {
    try {
        const history = await MessageHistory.findOne({
            where: { id: req.params.id, user_id: req.user.id }
        });
        if (!history || !history.pdf_file_path) {
            return res.status(404).json({ msg: 'PDF file not found' });
        }

        const filePath = path.resolve(history.pdf_file_path);
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ msg: 'PDF file no longer exists on server' });
        }

        res.download(filePath);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.deleteHistory = async (req, res) => {
    try {
        const historyId = req.params.id;
        const history = await MessageHistory.findOne({
            where: { id: historyId, user_id: req.user.id }
        });
        
        if (!history) {
            return res.status(404).json({ msg: 'History not found or unauthorized' });
        }

        // 1. Get all student records to find screenshots
        const records = await StudentRecord.findAll({
            where: { history_id: historyId }
        });

        // 2. Delete screenshots
        for (const record of records) {
            if (record.screenshot_path) {
                // record.screenshot_path is "/screenshots/xyz.png"
                // need to map to physical disk: backend/screenshots/xyz.png
                const screenshotFile = path.join(__dirname, '..', record.screenshot_path);
                if (fs.existsSync(screenshotFile)) {
                    fs.unlinkSync(screenshotFile);
                    console.log(`Deleted screenshot: ${screenshotFile}`);
                }
            }
        }

        // 3. Delete Excel and PDF files
        if (history.output_file_path && fs.existsSync(history.output_file_path)) {
            fs.unlinkSync(history.output_file_path);
            console.log(`Deleted Excel: ${history.output_file_path}`);
        }
        if (history.pdf_file_path && fs.existsSync(history.pdf_file_path)) {
            fs.unlinkSync(history.pdf_file_path);
            console.log(`Deleted PDF: ${history.pdf_file_path}`);
        }

        // 4. Delete records from database
        await StudentRecord.destroy({ where: { history_id: historyId } });
        await MessageHistory.destroy({ where: { id: historyId } });

        res.json({ msg: 'Campaign and associated files deleted successfully' });
    } catch (err) {
        console.error("Delete campaign error:", err.message);
        res.status(500).send('Server Error');
    }
};
