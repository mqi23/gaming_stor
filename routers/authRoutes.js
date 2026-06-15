const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { checkAuth } = require('../middleware/auth'); 

// ==========================================
// 🔐 مسارات تسجيل الدخول (Login Routes)
// ==========================================
router.get('/login', (req, res) => {
    res.render('login', { 
        errorMessage: req.flash('error') || [], 
        successMessage: req.flash('success') || [] 
    });
});
router.post('/login', authController.handleLogin);

// ==========================================
// 📝 مسارات إنشاء حساب جديد (Register Routes)
// ==========================================
// 💡 تم إضافة هذه المسارات لحل مشكلة قفل المنظومة وربط الـ Controller بالـ View
router.get('/register', (req, res) => {
    res.render('register', { 
        errorMessage: req.flash('error') || [], 
        successMessage: req.flash('success') || [] 
    });
});
router.post('/register', authController.handleRegister);

// ==========================================
// 🚪 مسار تسجيل الخروج (Logout Route)
// ==========================================
router.get('/logout', authController.handleLogout);



module.exports = router;