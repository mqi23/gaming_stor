const express = require('express');
const router = express.Router();
// 🧠 تأكد من اسم الملف في مجلد controllers (هل هو usersController أم shopController؟)
// قمت بوضعه هنا كمطابق لملف الـ usersController الذي يحتوي على getHomeStore و redeemKey
const usersController = require('../controllers/usersController'); 
const { checkAdmin } = require('../middleware/auth'); // ميدل وير للتحقق من تسجيل الدخول العادي

// ==========================================
// 🎮 مسارات المتجر والستور الرئيسي (Store Front)
// ==========================================
// ✅ تم تعديل المسار من /home إلى / لحل مشكلة الـ Cannot GET بعد اللوِغن بالملي
router.get('/', usersController.getHomeStore);

// ==========================================
// 💳 مسارات شحن المحفظة والاشتراكات (Wallet & Subscriptions)
// ==========================================
// مسار استقبال كود الشحن من الفورم (Redeem Key)
router.post('/redeem', checkAdmin, usersController.redeemKey);

// 💡 تم إضافة مسار عرض الاشتراكات المشتراة ليربط واجهة subscriptions.ejs التي صممناها سابقاً
router.get('/subscriptions', checkAdmin, (req, res) => {
    // هنا يمكنك مستقبلاً جلب المشتريات من الداتابيز، حالياً نمرر مصفوفة فارغة كمثال آمن لمنع الكراش
    res.render('subscriptions', { subscriptions: [] }); 
});

module.exports = router;