//routers/adminRoutes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { checkAdmin } = require('../middleware/auth'); 

router.use(checkAdmin);

// الإحصائيات
router.get('/dashboard', adminController.getDashboardStats);

// الشركات
router.get('/companies', adminController.getCompanies);
router.post('/companies/add', adminController.addCompany);
router.post('/companies/delete/:id', adminController.deleteCompany);

// المستخدمين
router.get('/users', adminController.getAllUsers);
router.post('/users/block/:id', adminController.toggleBlockUser);
router.post('/users/coupon', adminController.sendCouponToUser);
router.post('/users/promote/:id', adminController.promoteUser);
router.post('/users/demote/:id', adminController.demoteUser);

// العروض
router.get('/add-offer', adminController.getAddOfferPage); // صفحة الإضافة (تحتوي على الفورم والجدول)
router.get('/offers', adminController.getAllOffersSettings); // صفحة الإعدادات (فقط جدول)
router.post('/offers/delete/:id', adminController.deleteOffer);
// في ملف adminRoutes.js
router.post('/offers/add', adminController.postAddOffer);
router.get('/offers/edit/:id', adminController.getEditOfferPage);
router.post('/offers/update/:id', adminController.postUpdateOffer);
router.get('/offers_settings', adminController.getSettingOffers);

// المفاتيح
router.get('/inject-keys', (req, res) => res.render('admin/inject_keys', { user: req.session.user }));
router.post('/inject-keys', adminController.processInjectKeys);

module.exports = router;