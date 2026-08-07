require('dotenv').config();
const express = require('express');
const sequelize = require('./config/db');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const historyRoutes = require('./routes/history');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
// Serve static screenshots mapped to /screenshots
app.use('/screenshots', express.static(path.join(__dirname, 'screenshots')));

// Database Connection
sequelize.sync()
    .then(() => console.log('Connected to MySQL and synchronized tables'))
    .catch((err) => console.error('MySQL connection/sync error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/history', historyRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
