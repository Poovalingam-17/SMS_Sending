const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
    process.env.DB_NAME || 'educational_sms_messenger',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        dialect: 'mysql',
        logging: false, // Set to console.log if you want to see SQL queries
        define: {
            timestamps: false // Disable timestamps by default unless explicitly set
        }
    }
);

module.exports = sequelize;
