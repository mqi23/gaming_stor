const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const path = require('path');
require('dotenv').config();
const db = require('./config/db');

const app = express();
const PORT = process.env.PORT || 4000;

// ==========================================
// 🚀 استيراد الراوترات
// ==========================================
const authRoutes = require('./routers/authRoutes');
const adminRoutes = require('./routers/adminRoutes');
const usersRoutes = require('./routers/usersRoutes');

// ==========================================
// 🎨 إعداد محرك القوالب EJS
// ==========================================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ==========================================
// 📦 تفعيل قراءة البيانات (Body Parsers)
// ==========================================
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ==========================================
// 📂 مجلد الملفات الثابتة (Static Assets)
// ==========================================
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// 🔐 إعداد الـ Session والـ Flash Messages
// ==========================================
app.use(session({
    // 🧠 إضافة خط دفاع احتياطي (Fallback) لحماية السيرفر من الانهيار إذا لم يقرأ ملف .env
    secret: process.env.SESSION_SECRET || 'GamerZone_Default_Secure_Secret_2026',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        maxAge: 1000 * 60 * 60 * 24, // يوم كامل
        secure: false // اجعله true فقط عند الانتقال إلى HTTPS (Production)
    } 
}));
app.use(flash());

// ==========================================
// 🌍 تمرير المتغيرات المركزية لكل قوالب الـ EJS تلقائياً
// ==========================================
app.use((req, res, next) => {
    res.locals.successMessage = req.flash('success');
    res.locals.errorMessage = req.flash('error');
    // 🛠️ تم حقن تحذيرات الفلاش هنا لمنع الـ EJS من الانهيار في الواجهة الرئيسية
    res.locals.warningMessage = req.flash('warning'); 
    res.locals.user = req.session.user || null;
    next();
});

// ==========================================
// 🚦 توجيه المسارات (Routes)
// ==========================================
// في ملف app.js الرئيسي:
app.use('/', authRoutes);      // لصفحات Login/Register
app.use('/', usersRoutes);     // هذا المسار يحتوي على router.get('/', ...) للستور
app.use('/admin', adminRoutes); // لوحة التحكم

// ==========================================
// 🗄️ تشغيل الداتابيز وإطلاق السيرفر
// ==========================================
const startServer = async () => {
    try {
        // إطلاق وحقن الجداول بداخل PostgreSQL أولاً
        if (db && typeof db.initDatabase === 'function') {
            await db.initDatabase();
        } else {
            console.log('⚠️ Warning: db.initDatabase is not defined or initialized.');
        }

        app.listen(PORT, () => {
            console.log(`=================================================`);
            console.log(`🚀 Database initialized and server started`);
            console.log(`🌐 Server running at: http://localhost:${PORT}`);
            console.log(`=================================================`);
        });
    } catch (error) {
        console.error('❌ Failed to start Gamer Zone server:', error);
        process.exit(1);
    }
};

startServer();

