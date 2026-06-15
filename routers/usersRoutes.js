const express = require('express');
const router = express.Router();
// 🧠 تأكد من تطابق أسماء الملفات بداخل مجلد controllers لديك
const adminController = require('../controllers/adminController');
const usersController = require('../controllers/usersController'); 
const { checkAdmin, checkAuth } = require('../middleware/auth');

// ==========================================
// 📊 مسارات الإدارة المحمية (Admin Dashboard)
// ==========================================

// ✅ تم حذف كلمة /admin من الرابط لأنها تُحقن تلقائياً من ملف app.js لتصبح /admin/users
router.get('/users', checkAdmin, adminController.getAllUsers);
router.get('/',checkAuth, usersController.getHomeStore);

// مسار حظر وفك حظر المستخدمين
router.post('/users/block/:id', checkAdmin, adminController.toggleBlockUser);

// مسار إرسال الكوبونات الموجهة لصندوق وارد اليوزر
router.post('/users/send-coupon', checkAdmin, adminController.sendCouponToUser);

// ==========================================
// 💳 مسارات المستخدمين العامة (Public / User Actions)
// ==========================================

// 🔓 تم إخراج هذا المسار من حماية الأدمن وإتاحته لكل مستخدم مسجل عبر checkAuth لمنع الكراش
router.post('/redeem-key', checkAuth, usersController.redeemKey);
// أضف هذه المسارات للتعامل مع الروابط التي تضغط عليها في السايدبار

// في ملف routers/usersRoutes.js
router.get('/subscriptions', checkAuth, (req, res) => {
    res.render('subscriptions', { 
        user: req.session.user,      // تمرير بيانات المستخدم
        subscriptions: []           // 👈 هذا هو الحل: تمرير مصفوفة فارغة بدلاً من عدم التمرير
    }); 
});

router.get('/settings', checkAuth, (req, res) => {
    res.render('settings', { 
        user: req.session.user,      // تمرير بيانات المستخدم
        subscriptions: []           // 👈 هذا هو الحل: تمرير مصفوفة فارغة بدلاً من عدم التمرير
    }); 
});

// في ملف routers/usersRoutes.js
router.get('/company/:slug', checkAuth, (req, res) => {
    const slug = req.params.slug; // هنا سنحصل على "ps" أو "xbox" أو "pc"
    
    // يمكنك هنا جلب بيانات الشركة من الداتابيز بناءً على الـ slug
    // حالياً سنمرر الـ slug لصفحة الـ ejs
    res.render('company', { 
        user: req.session.user, 
        slug: slug ,
        offers: []
    });
});




module.exports = router;