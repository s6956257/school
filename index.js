const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const path = require('path');
const moment = require('moment');
const ejs = require('ejs'); // FIX 1: Require EJS
require('dotenv').config();
const nodemailer = require('nodemailer');
const { Parser } = require('json2csv');

const app = express();

// --- SETUP ENGINE ---
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.set('views', path.join(__dirname, 'views'));
app.engine('html', ejs.renderFile); // FIX 2: Tell Express how to handle .html files
app.set('view engine', 'html');

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/schoolDB');

// --- MODELS ---
const Admission = require('./models/Admission');
const Visit = mongoose.model('Visit', new mongoose.Schema({ timestamp: { type: Date, default: Date.now }, page: String }));
const GlobalMessage = mongoose.model('Message', new mongoose.Schema({ content: String, target: String }));

// --- TRACK VISITS ---
app.use(async (req, res, next) => {
    if (!req.path.includes('/api') && !req.path.includes('.')) {
        await new Visit({ page: req.path }).save().catch(e => console.log("Visit log error"));
    }
    next();
});

// --- ROUTES ---

// Home Page (Rendered dynamically for Admin Messages)
// app.get('/', async (req, res) => {
//     try {
//         const activeMessage = await GlobalMessage.findOne({ target: 'visitors' }).sort({ _id: -1 });
//         res.render('index.html', { activeMessage: activeMessage ? activeMessage.content : "Welcome to Elite Academy!" });
//     } catch (err) {
//         res.render('index.html', { activeMessage: "Welcome to Elite Academy!" });
//     }
// });

// Other Pages (Static)
app.get('/about', (req, res) => res.render('about.html'));
app.get('/gallery', (req, res) => res.render('gallery.html'));
app.get('/portal', (req, res) => res.render('portal.html'));
app.get('/admissions', (req, res) => res.render('admissions.html'));
app.get('/academics', (req, res) => res.render('academics.html'));
app.get('/admin-dashboard', (req, res) => res.render('admin.html'));

// --- API ---
app.use(session({
    secret: 'school-management-system-2025',
    resave: false,
    saveUninitialized: true
}));

const isAuthenticated = (req, res, next) => {
    if (req.session.isLoggedIn) return next();
    res.redirect('/admin-login');
};
app.get('/', async (req, res) => {
    try {
        const latestNews = await Announcement.findOne().sort({ _id: -1 });
        res.render('index.html', {
            news: latestNews ? latestNews.text : "Welcome to Elite Academy! Admissions are now open."
        });
    } catch (err) {
        res.render('index.html', { news: "Welcome to our School!" });
    }
});
// Login Routes
app.get('/admin-login', (req, res) => res.render('login.html'));
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    // Set your own username and password here
    if (username === 'principal' && password === 'admin123') {
        req.session.isLoggedIn = true;
        res.redirect('/admin-dashboard');
    } else {
        res.send("<script>alert('Invalid Credentials'); window.location.href='/admin-login';</script>");
    }
});
app.get('/admin-dashboard', isAuthenticated, (req, res) => {
    res.render('admin.html');
});
app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});
// Add this at the top of your server.js
const ADMIN_PASSWORD = "school_admin_2024";

app.post('/api/admin/login', (req, res) => {
    const { password } = req.body;
    if (password === ADMIN_PASSWORD) {
        // In a real app, use sessions. For now, we redirect.
        res.redirect('/admin-dashboard');
    } else {
        res.send("<script>alert('Wrong Password!'); window.history.back();</script>");
    }
});
// app.delete('/api/admin/student/:id', checkAuth, async (req, res) => {
//     try {
//         await Student.findByIdAndDelete(req.params.id);
//         res.json({ success: true, message: "Record Deleted" });
//     } catch (err) {
//         res.status(500).json({ success: false });
//     }
// });

app.get('/api/admin/stats', async (req, res) => {
    const today = moment().startOf('day');
    const weekAgo = moment().subtract(7, 'days');

    const dailyVisits = await Visit.countDocuments({ timestamp: { $gte: today } });
    const weeklyVisits = await Visit.countDocuments({ timestamp: { $gte: weekAgo } });
    const totalAdmissions = await Admission.countDocuments();

    res.json({ dailyVisits, weeklyVisits, totalAdmissions });
});

app.post('/api/admin/message', async (req, res) => {
    await new GlobalMessage({ content: req.body.message, target: req.body.target }).save();
    res.send("<script>alert('Message Posted!'); window.location.href='/admin-dashboard';</script>");
});
app.post('/api/apply', async (req, res) => {
    const { studentName, parentEmail } = req.body;
    const newEntry = new Admission(req.body);
    await newEntry.save();
    let transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: 's6956257@gmail.com', pass: 'SanaMalik' }
    });
    await transporter.sendMail({
        from: '"The Espiritual School & College" <s6956257@gmail.com>',
        to: parentEmail,
        subject: "Admission Inquiry Received!",
        text: `Dear Parent, we have received the application for ${studentName}. Our team will contact you soon.`
    });
    res.send("<script>alert('Application Submitted!'); window.location.href='/';</script>");
});

app.get('/api/admin/export', async (req, res) => {
    const admissions = await Admission.find();
    const json2csvParser = new Parser();
    const csv = json2csvParser.parse(admissions);
    res.header('Content-Type', 'text/csv');
    res.attachment('admissions_2024.csv');
    res.send(csv);
});
// SCHEMAS
const Announcement = mongoose.model('Announcement', { text: String, date: { type: Date, default: Date.now } });
const Student = mongoose.model('Student', { 
    name: String, 
    className: String, 
    rollNo: String, 
    feeStatus: String,
    month: String // NEW: Month field
});

// 2. Add Delete Route


app.use(session({ secret: 'elite-key', resave: false, saveUninitialized: true }));

const checkAuth = (req, res, next) => { if (req.session.isLoggedIn) return next(); res.redirect('/admin-login'); };

app.post('/api/admin/announcement', checkAuth, async (req, res) => {
    await new Announcement({ text: req.body.announcement }).save();
    res.redirect('/admin-dashboard');
});

app.post('/api/admin/student', checkAuth, async (req, res) => {
    await new Student(req.body).save();
    res.redirect('/admin-dashboard');
});
app.get('/api/admin/students', checkAuth, async (req, res) => {
    const students = await Student.find().sort({ _id: -1 });
    res.json(students);
});
app.get('/admin-dashboard', checkAuth, (req, res) => res.render('admin.html'));
app.get('/logout', (req, res) => { req.session.destroy(); res.redirect('/'); });

app.listen(3000, () => console.log('🚀 Server fixed at: http://localhost:3000'));