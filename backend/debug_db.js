const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI).then(async () => {
    try {
        const records = await mongoose.connection.useDb('test').collection('studentrecords').find({ status: 'failed' }).toArray();
        records.forEach(r => {
            console.log("-------");
            console.log("Name:", r.name);
            console.log("Error:", r.error_message);
        });
    } catch (e) { console.error(e) }
    process.exit(0);
});
