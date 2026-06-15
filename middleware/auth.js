const db = require('../config/db');

async function checkAdmin(req, res, next) {
    // 1. التأكد من وجود الجلسة
    if (!req.session || !req.session.user) {
        return res.redirect('/login');
    }

    try {
        // 2. التحقق من حالة المستخدم من قاعدة البيانات
        const resCheck = await db.query("SELECT is_blocked, role FROM users WHERE id = $1", [req.session.user.id]);
        const user = resCheck.rows[0];

        // 3. استثناء الأونر (ID = 1) من فحص البلوك
        const isOwner = req.session.user.id === 7;

        if (!user || (!isOwner && user.is_blocked)) {
            req.session.destroy();
            req.flash('error', '🔴 Your account has been blocked or does not exist!');
            return res.redirect('/login');
        }
        
        // 4. التحقق من الصلاحية (آدمن)
        if (user.role !== 'admin') {
            req.flash('error', '🚫 Access denied: Admins only.');
            return res.redirect('/');
        }
        
        return next(); 
    } catch (err) {
        console.error('❌ Middleware Error:', err);
        return res.redirect('/login');
    }
}

async function checkAuth(req, res, next) {
    if (req.session && req.session.user) {
        return next();
    }
    req.flash('error', 'Please log in first.');
    res.redirect('/login');
}

module.exports = { checkAdmin, checkAuth };