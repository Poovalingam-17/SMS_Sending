const express = require('express');
const router = express.Router();
const messagesController = require('../controllers/messagesController');
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Multer Setup for memory storage to quickly process the excel sheet
const storage = multer.memoryStorage();
const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        if (ext !== '.xlsx' && ext !== '.xls') {
            return cb(new Error('Only Excel files are allowed'));
        }
        cb(null, true);
    }
});

router.post('/send', authMiddleware, upload.single('file'), messagesController.processAndSendMessages);
router.post('/stop/:id', authMiddleware, messagesController.stopCampaign);

module.exports = router;
