const express = require('express');
const router = express.Router();
const historyController = require('../controllers/historyController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, historyController.getUserHistory);
router.get('/:id', authMiddleware, historyController.getHistoryDetails);
router.get('/:id/download', authMiddleware, historyController.downloadExcel);
router.get('/:id/download-pdf', authMiddleware, historyController.downloadPDF);
router.delete('/:id', authMiddleware, historyController.deleteHistory);

module.exports = router;
