const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const MessageHistory = require('./MessageHistory');

const StudentRecord = sequelize.define('StudentRecord', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    history_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: MessageHistory,
            key: 'id'
        }
    },
    register_no: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    parent_phone: { type: DataTypes.STRING, allowNull: false },
    subject_marks_json: { 
        type: DataTypes.JSON, 
        allowNull: true
    },
    screenshot_path: { type: DataTypes.STRING },
    status: {
        type: DataTypes.ENUM('pending', 'sent', 'failed'),
        defaultValue: 'pending'
    },
    error_message: { type: DataTypes.STRING },
    _id: {
        type: DataTypes.VIRTUAL,
        get() {
            return this.id;
        }
    }
}, {
    tableName: 'student_records',
    timestamps: false
});

StudentRecord.prototype.toJSON = function () {
    const values = Object.assign({}, this.get());
    values._id = values.id;
    return values;
};

// Define association
MessageHistory.hasMany(StudentRecord, { foreignKey: 'history_id', onDelete: 'CASCADE' });
StudentRecord.belongsTo(MessageHistory, { foreignKey: 'history_id' });

module.exports = StudentRecord;
