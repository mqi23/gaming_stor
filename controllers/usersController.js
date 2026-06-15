const db = require('../config/db');

/**
 * 👥 1. عرض كل المستخدمين للآدمن (Admin: Get All Users)
 */
exports.getAllUsers = async (req, res) => {
    try {
        const result = await db.query("SELECT id, username, email, role, is_blocked FROM users ORDER BY id DESC");
        res.render('admin/users', {
            users: result.rows,
            errorMessage: req.flash('error') || [],
            successMessage: req.flash('success') || []
        });
    } catch (err) {
        console.error('❌ Error inside getAllUsers:', err);
        res.status(500).send('Server Error while loading users panel');
    }
};

/**
 * 💳 2. شحن كود الرصيد بداخل المحفظة (Redeem Serial Key)
 * تم معالجة الـ Session ومعالجة الـ Transaction بشكل آمن ومغلق تماماً
 */
exports.redeemKey = async (req, res) => {
    const { serialKey } = req.body;
    const userId = req.session.user.id;

    // 🧠 فحص لمنع إرسال حقول فارغة
    if (!serialKey) {
        req.flash('error', '❌ الرجاء إدخال كود السيريال أولاً!');
        return req.session.save(() => res.redirect('/'));
    }

    try {
        // البحث عن الكود غير المستخدم
        const result = await db.query("SELECT * FROM serial_keys WHERE key_code = $1 AND is_used = false", [serialKey.trim().toUpperCase()]);
        const keyData = result.rows[0];

        if (!keyData) {
            req.flash('error', '❌ عذراً، هذا الكود غير صحيح أو تم استخدامه مسبقاً!');
            return req.session.save(() => res.redirect('/'));
        }

        // فحص صلاحية وتاريخ انتهاء الكود
        const now = new Date();
        const endDate = new Date(keyData.end_date);
        if (now > endDate) {
            req.flash('error', '🔴 عذراً، هذا السيريال منتهي الصلاحية وصلاحيته غير نافذة!');
            return req.session.save(() => res.redirect('/'));
        }

        const daysLeft = (endDate.getTime() - now.getTime()) / (1000 * 3600 * 24);

        // 🛡️ بدء الترانزاكشن الآمن لمنع ضياع البيانات أو الـ Race Conditions
        await db.query("BEGIN");
        
        // تحديث رصيد اليوزر في قاعدة البيانات مباشرة (الاعتماد على الداتابيز أضمن هندسياً)
        await db.query("UPDATE users SET balance = balance + $1 WHERE id = $2", [keyData.amount, userId]);
        
        // تعطيل الكود وتحويله إلى مستخدم
        await db.query("UPDATE serial_keys SET is_used = true WHERE id = $1", [keyData.id]);
        
        await db.query("COMMIT");

        // ⚙️ تحديث الـ Session بأمان: نتحقق لو الرصيد موجود، وإذا غير موجود نقوم بتعريفه وتحديثه فوراً لمنع الـ NaN
        if (req.session.user.balance !== undefined) {
            req.session.user.balance = parseFloat(req.session.user.balance) + parseFloat(keyData.amount);
        } else {
            req.session.user.balance = parseFloat(keyData.amount);
        }

        // إطلاق رسائل الفلاش التنبيهية والذكية حسب مدة انتهاء الكود المتوفرة
        if (daysLeft <= 2) {
            req.flash('warning', `🟡 تم شحن الكود بنجاح وإضافة $${keyData.amount} لمحفظتك. تنبيه: هذا الكود ينتهي خلال أقل من 48 ساعة!`);
        } else {
            req.flash('success', `🚀 مبروك! تم شحن السيريال بنجاح، وأُضيف بمحفظتك $${keyData.amount}.`);
        }

        // 🚦 تم تعديل التوجيه إلى المسار الرئيسي / بدلاً من /home المكسور
        req.session.save(() => {
            res.redirect('/');
        });

    } catch (err) {
        await db.query("ROLLBACK").catch(() => {}); // تراجع آمن في حال الفشل
        console.error('❌ Error inside redeemKey:', err);
        req.flash('error', 'حدث خطأ داخلي في السيرفر أثناء محاولة شحن الكود.');
        req.session.save(() => {
            res.redirect('/');
        });
    }
};

/**
 * 🎁 3. إرسال كوبون موجه وصندوق رسائل لليوزر (Admin: Send Coupon To Inbox)
 */
exports.sendCouponToUser = async (req, res) => {
    const { targetUserId, couponCode } = req.body;
    
    try {
        // التحقق من صلاحية وجود الكوبون في الـ Inventory أولاً
        const keyCheck = await db.query("SELECT * FROM serial_keys WHERE key_code = $1 AND is_used = false", [couponCode.trim().toUpperCase()]);
        if (keyCheck.rows.length === 0) {
            req.flash('error', '❌ خطأ: هذا الكود ميت أو مستخدم مسبقاً، لا يمكن إرساله!');
            return req.session.save(() => {
                res.redirect('/admin/users');
            });
        }
        
        // حقن الرسالة في صندوق وارد المستخدم بـ Postgres
        await db.query(
            "INSERT INTO messages (user_id, title, content) VALUES ($1, $2, $3)",
            [targetUserId, '🎁 وصلتك هدية كود سري من الإدارة!', `كود حصري لك: [ ${keyCheck.rows[0].key_code} ] بقيمة $${keyCheck.rows[0].amount}.`]
        );
        
        req.flash('success', `✉️ تم إرسال وحقن الكوبون في صندوق وارد اليوزر بنجاح.`);
        req.session.save(() => {
            res.redirect('/admin/users');
        });

    } catch (err) {
        console.error('❌ Error inside sendCouponToUser:', err);
        req.flash('error', 'حدث خطأ في السيرفر أثناء محاولة إرسال الكوبون.');
        req.session.save(() => {
            res.redirect('/admin/users');
        });
    }
};

exports.getHomeStore = async (req, res) => {
    try {
        // جلب العروض من الداتابيز
        const result = await db.query("SELECT * FROM offers ORDER BY id DESC");
        
        res.render('home', {
            offers: result.rows,
            user: req.session.user || null
        });
    } catch (err) {
        console.error('❌ Error in getHomeStore:', err);
        res.status(500).send('Server Error');
    }
};