const mongoose = require('mongoose');

const messageHistorySchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    department: { type: String, required: true },
    class_name: { type: String, required: true },
    year: { type: String, required: true },
    section: { type: String, required: true },
    advisor_name: { type: String, required: true },
    test_name: { type: String, required: true },
    sender_number: { type: String, required: true },
    total_students: { type: Number, default: 0 },
    processed_date: { type: Date, default: Date.now },
    output_file_path: { type: String },
    pdf_file_path: { type: String },
    status: { type: String, default: 'processing' }
});

module.exports = mongoose.model('MessageHistory', messageHistorySchema);
