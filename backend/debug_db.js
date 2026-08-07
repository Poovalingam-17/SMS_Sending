const sequelize = require('./config/db');
const StudentRecord = require('./models/StudentRecord');

async function debug() {
    try {
        console.log("Testing connection...");
        await sequelize.authenticate();
        console.log("Connection has been established successfully.");

        console.log("Syncing database schema...");
        await sequelize.sync();
        console.log("All models were synchronized successfully.");

        console.log("Querying failed records...");
        const records = await StudentRecord.findAll({
            where: { status: 'failed' }
        });
        
        console.log(`Found ${records.length} failed records:`);
        records.forEach(r => {
            console.log("-------");
            console.log("Name:", r.name);
            console.log("Error:", r.error_message);
        });
    } catch (e) {
        console.error("Debug DB Error:", e);
    } finally {
        await sequelize.close();
        process.exit(0);
    }
}

debug();
