const db = require('../config/db');
const bcrypt = require('bcrypt');


/**
 * 🔐 دالة تسجيل الدخول (Login) - الكود المحدث
 */
exports.handleLogin = async (req, res) => {
    const { username, password } = req.body;

    try {
        const result = await db.query('SELECT * FROM users WHERE username = $1', [username]);
        
        if (result.rows.length === 0) {
            req.flash('error', 'اسم المستخدم أو كلمة المرور غير صحيحة!');
            return req.session.save(() => res.redirect('/login'));
        }

        const user = result.rows[0];

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            // هنا كان الخطأ، هذا الجزء يخص فشل تسجيل الدخول فلا يحتاج توجيه للأدمن
            req.flash('error', 'اسم المستخدم أو كلمة المرور غير صحيحة!');
            return req.session.save(() => res.redirect('/login'));
        }

        // 4. في حال النجاح: تخزين بيانات المستخدم
        req.session.user = {
            id: user.id,
            username: user.username,
            role: user.role || 'user'
        };

        req.flash('success', `مرحباً بك مجدداً يا ${user.username}! ✨`);
        
        // التعديل الصحيح يتم هنا (بعد نجاح تسجيل الدخول)
        req.session.save(() => {
            if (req.session.user.role === 'admin') {
                res.redirect('/admin/dashboard'); // 👈 التوجيه الصحيح للأدمن
            } else {
                res.redirect('/'); // توجيه المستخدم العادي
            }
        });

    } catch (error) {
        console.error('❌ خطأ في دالة handleLogin:', error);
        req.flash('error', 'حدث خطأ داخلي، يرجى المحاولة لاحقاً.');
        req.session.save(() => res.redirect('/login'));
    }
};

/**
 * 📝 دالة إنشاء حساب جديد (Register)
 */
exports.handleRegister = async (req, res) => {
    const { username, password } = req.body;
    console.log("📥 البيانات المستلمة في السيرفر لإنشاء حساب جديد:", username);

    try {
        // 1. التحقق من أن اسم المستخدم غير محجوز مسبقاً
        const checkUser = await db.query('SELECT * FROM users WHERE username = $1', [username]);
        if (checkUser.rows.length > 0) {
            req.flash('error', 'اسم المستخدم هذا مسجل بالفعل، اختر اسماً آخر!');
            return req.session.save(() => {
                res.redirect('/register');
            });
        }

        // 2. تشفير كلمة المرور (Hashing) لحمايتها في الداتابيز
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // 3. إدراج المستخدم الجديد في قاعدة البيانات (الدور الافتراضي هو 'user')
        await db.query(
            'INSERT INTO users (username, password, role) VALUES ($1, $2, $3)',
            [username, hashedPassword, 'user']
        );

        // 4. النجاح: توجيه المستخدم لصفحة تسجيل الدخول ليدخل بحسابه الجديد
        req.flash('success', 'تم إنشاء الحساب بنجاح! يمكنك الآن تسجيل الدخول مأموناً. 🚀');
        req.session.save(() => {
            res.redirect('/login');
        });

    } catch (error) {
        console.error('❌ خطأ في دالة handleRegister:', error);
        req.flash('error', 'حدث خطأ أثناء إنشاء الحساب، يرجى المحاولة لاحقاً.');
        req.session.save(() => {
            res.redirect('/register');
        });
    }
};

/**
 * 🚪 دالة تسجيل الخروج (Logout)
 */
exports.handleLogout = (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('❌ خطأ أثناء تدمير الجلسة:', err);
        }
        res.redirect('/login');
    });
};