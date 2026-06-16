const mongoose = require('mongoose');
const AdmissionSchema = new mongoose.Schema({
    studentName: String,
    parentEmail: String,
    grade: String,
    phone: String,
    message: String,
    date: { type: Date, default: Date.now }
});
module.exports = mongoose.model('Admission', AdmissionSchema);