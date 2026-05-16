const xlsx = require('xlsx');

const data = [
    {
        "Register Number": "1001",
        "Student Name": "John Doe",
        "Subject 1 Mark": 85,
        "Subject 2 Mark": 90,
        "Subject 3 Mark": 78,
        "Parent Phone Number": "+15551234567"
    },
    {
        "Register Number": "1002",
        "Student Name": "Jane Smith",
        "Subject 1 Mark": 92,
        "Subject 2 Mark": 88,
        "Subject 3 Mark": 95,
        "Parent Phone Number": "+15559876543"
    }
];

const workbook = xlsx.utils.book_new();
const worksheet = xlsx.utils.json_to_sheet(data);

xlsx.utils.book_append_sheet(workbook, worksheet, 'Template');

xlsx.writeFile(workbook, '../Sample_Template.xlsx');
console.log('Sample Template created successfully at ../Sample_Template.xlsx');
