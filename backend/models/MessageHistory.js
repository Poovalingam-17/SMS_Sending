const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const User = require('./User');

const MessageHistory = sequelize.define('MessageHistory', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: User,
            key: 'id'
        }
    },
    department: { type: DataTypes.STRING, allowNull: false },
    class_name: { type: DataTypes.STRING, allowNull: false },
    year: { type: DataTypes.STRING, allowNull: false },
    section: { type: DataTypes.STRING, allowNull: false },
    advisor_name: { type: DataTypes.STRING, allowNull: false },
    test_name: { type: DataTypes.STRING, allowNull: false },
    sender_number: { type: DataTypes.STRING, allowNull: false },
    total_students: { type: DataTypes.INTEGER, defaultValue: 0 },
    processed_date: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    output_file_path: { type: DataTypes.STRING },
    pdf_file_path: { type: DataTypes.STRING },
    status: { type: DataTypes.STRING, defaultValue: 'processing' },
    _id: {
        type: DataTypes.VIRTUAL,
        get() {
            return this.id;
        }
    }
}, {
    tableName: 'message_histories',
    timestamps: false
});

MessageHistory.prototype.toJSON = function () {
    const values = Object.assign({}, this.get());
    values._id = values.id;
    return values;
};

// Define association
User.hasMany(MessageHistory, { foreignKey: 'user_id', onDelete: 'CASCADE' });
MessageHistory.belongsTo(User, { foreignKey: 'user_id' });

module.exports = MessageHistory;
