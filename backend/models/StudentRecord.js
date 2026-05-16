const mongoose = require('mongoose');

const studentRecordSchema = new mongoose.Schema({
    history_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MessageHistory',
        required: true,
    },
    register_no: { type: String, required: true },
    name: { type: String, required: true },
    parent_phone: { type: String, required: true },
    subject_marks_json: { type: Map, of: String }, // Store { "Subject 1 Mark": "80", "Subject 2 Mark": "90" }
    screenshot_path: { type: String },
    status: {
        type: String,
        enum: ['pending', 'sent', 'failed'],
        default: 'pending'
    },
    error_message: { type: String }
});

module.exports = mongoose.model('StudentRecord', studentRecordSchema);
