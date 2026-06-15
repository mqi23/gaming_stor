//controllers/adminControllers.js
const db = require('../config/db');

/**
 * 📊 1. Get Platforms / Companies
 */
exports.getCompanies = async (req, res) => {
    try {
        const result = await db.query("SELECT * FROM companies ORDER BY id DESC");
        res.render('admin/companies', {
            companies: result.rows,
            errorMessage: req.flash('error') || [],
            successMessage: req.flash('success') || []
        });
    } catch (err) {
        console.error('❌ Error inside getCompanies:', err);
        res.status(500).send('Server Error while loading platforms');
    }
};

/**
 * ➕ 2. Add New Platform (Generates Slug Automatically)
 */
exports.addCompany = async (req, res) => {
    const { companyName, logoUrl } = req.body;
    const slug = companyName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    
    try {
        const check = await db.query("SELECT * FROM companies WHERE name = $1 OR slug = $2", [companyName.trim(), slug]);
        if (check.rows.length > 0) {
            req.flash('error', 'Platform name or slug already exists!');
            return req.session.save(() => {
                res.redirect('/admin/companies');
            });
        }

        await db.query(
            "INSERT INTO companies (name, slug, logo_url) VALUES ($1, $2, $3)", 
            [companyName.trim(), slug, logoUrl ? logoUrl.trim() : 'default.png']
        );

        req.flash('success', `Platform [${companyName}] created successfully.`);
        req.session.save(() => {
            res.redirect('/admin/companies');
        });

    } catch (err) {
        console.error('❌ Error inside addCompany:', err);
        req.flash('error', 'Server Error while adding platform.');
        req.session.save(() => {
            res.redirect('/admin/companies');
        });
    }
};

/**
 * 🗑️ 3. Delete Existing Platform
 */
exports.deleteCompany = async (req, res) => {
    try {
        await db.query("DELETE FROM companies WHERE id = $1", [req.params.id]);
        
        req.flash('success', 'Platform deleted successfully.');
        req.session.save(() => {
            res.redirect('/admin/companies');
        });
    } catch (err) {
        console.error('❌ Error inside deleteCompany:', err);
        
        if (err.code === '23503') {
            req.flash('error', 'Cannot delete! Active offers are linked to this platform.');
        } else {
            req.flash('error', 'Server Error while deleting platform.');
        }
        
        req.session.save(() => {
            res.redirect('/admin/companies');
        });
    }
};

/**
 * 🚫 4. Toggle Block/Unblock User Status
 * 💡 MATCHES ROUTER LINE 22 EXACTLY NOW
 */
exports.toggleBlockUser = async (req, res) => {
    const userIdToBlock = req.params.id;
    const OWNER_ID = 7; // ضع هنا الـ ID الخاص بك في قاعدة البيانات

    try {
        // حماية الأونر
        if (parseInt(userIdToBlock) === OWNER_ID) {
            req.flash('error', 'Nice try! You cannot block the System Owner.');
            return req.session.save(() => res.redirect('/admin/users'));
        }

        const userCheck = await db.query("SELECT is_blocked FROM users WHERE id = $1", [userIdToBlock]);
        
        // ... (باقي كود الحظر الطبيعي)
        const newStatus = !userCheck.rows[0].is_blocked;
        await db.query("UPDATE users SET is_blocked = $1 WHERE id = $2", [newStatus, userIdToBlock]);
        
        req.flash('success', 'User status updated.');
        res.redirect('/admin/users');

    } catch (err) {
        console.error('Error:', err);
        res.redirect('/admin/users');
    }
};

/**
 * 👥 5. Get All Users For Admin Panel
 * 💡 MATCHES ROUTER LINE 20 EXACTLY NOW
 */
exports.getAllUsers = async (req, res) => {
    try {
        const result = await db.query("SELECT id, username, role, is_blocked FROM users ORDER BY id DESC");
        res.render('admin/users', {
            users: result.rows,
            currentUser: req.session.user, // تمرير بيانات الأدمن الحالي
            errorMessage: req.flash('error') || [],
            successMessage: req.flash('success') || []
        });
    } catch (err) {
        console.error('❌ Error inside getAllUsers:', err);
        res.status(500).send('Server Error');
    }
};
/**
 * 🎁 6. Send Coupon / Message To Specific User
 */
/**
 * 🎁 6. Send Coupon / Message To Specific User
 */
exports.sendCouponToUser = async (req, res) => {
    const { targetUserId, couponCode } = req.body;
    try {
        // استخدام الاسم الصحيح للعمود: serial_code
        const keyCheck = await db.query(
            "SELECT * FROM serial_keys WHERE serial_code = $1 AND is_used = false", 
            [couponCode.trim().toUpperCase()]
        );
        
        if (keyCheck.rows.length === 0) {
            req.flash('error', 'Invalid or used coupon code!');
            return req.session.save(() => {
                res.redirect('/admin/users');
            });
        }
        
        // استخدام الاسم الصحيح عند الوصول للبيانات: serial_code
        await db.query(
            "INSERT INTO messages (user_id, title, content) VALUES ($1, $2, $3)",
            [
                targetUserId, 
                '🎁 Secret Coupon Received!', 
                `Exclusive code: [ ${keyCheck.rows[0].serial_code} ]`
            ]
        );
        
        req.flash('success', "Coupon injected into user's inbox successfully.");
        req.session.save(() => {
            res.redirect('/admin/users');
        });
    } catch (err) {
        console.error('❌ Error inside sendCouponToUser:', err);
        req.flash('error', 'Server Error while sending coupon.');
        req.session.save(() => {
            res.redirect('/admin/users');
        });
    }
};

exports.getDashboardStats = async (req, res) => {
    try {
        // 1. عدد المستخدمين
        const userResult = await db.query('SELECT COUNT(*) as count FROM users');
        
        // 2. عدد العروض (تأكد أن جدول العروض عندك اسمه offers)
        const offersResult = await db.query('SELECT COUNT(*) as count FROM offers');
        
        // 3. عدد الطلبات/المبيعات (تأكد أن جدول الطلبات عندك اسمه orders)
        const ordersResult = await db.query('SELECT COUNT(*) as count FROM orders');

        const stats = {
            users: userResult.rows[0].count || 0,
            offers: offersResult.rows[0].count || 0,
            orders: ordersResult.rows[0].count || 0
        };

        res.render('admin/dashboard', { 
            user: req.session.user, 
            stats: stats 
        });
    } catch (error) {
        console.error("خطأ في جلب الإحصائيات:", error);
        res.status(500).send("خطأ في الاتصال بقاعدة البيانات");
    }
};
exports.processInjectKeys = async (req, res) => {
    try {
        // البيانات القادمة من الـ Form
        // ملاحظة: الـ Form يرسل keyCode و amount، لكن جدولك يحتاج offer_id
        const { keyCode, offerId } = req.body; 

        // الإدخال الصحيح بناءً على هيكلية جدولك:
        await db.query(
            'INSERT INTO serial_keys (serial_code, offer_id, is_used) VALUES ($1, $2, $3)',
            [keyCode, offerId, false] // is_used افتراضياً false
        );

        req.flash('success', 'Serial key added successfully!');
        res.redirect('/admin/inject-keys');
    } catch (error) {
        console.error("Error injecting keys:", error);
        req.flash('error', 'Failed to inject key. Please check your inputs.');
        res.redirect('/admin/inject-keys');
    }
};

// لحفظ العرض في قاعدة البيانات
exports.postAddOffer = async (req, res) => {
    try {
        const { companyId, title, description, price, offerType, imageUrl, isFeatured } = req.body;
        
        // تحويل الـ checkbox (isFeatured) من 'on' إلى 1 أو 0
        const featuredValue = isFeatured === 'on' ? 1 : 0;

        await db.query(
            `INSERT INTO offers (company_id, title, description, price, image_url, offer_type, is_featured) 
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [companyId, title, description, price, imageUrl, offerType, featuredValue]
        );
        
        req.flash('success', 'Offer published successfully!');
        res.redirect('/admin/dashboard');
    } catch (error) {
        console.error("Error adding offer:", error);
        req.flash('error', 'Failed to add offer. Please check database connection.');
        res.redirect('/admin/add-offer');
    }
};

exports.promoteUser = async (req, res) => {
    try {
        const userId = req.params.id;
        // تحديث الرتبة إلى 'admin' (تأكد من اسم الجدول والأعمدة)
        await db.query("UPDATE users SET role = 'admin' WHERE id = $1", [userId]);

        req.flash('success', 'User promoted to admin successfully.');
        req.session.save(() => {
            res.redirect('/admin/users');
        });
    } catch (err) {
        console.error('❌ Error inside promoteUser:', err);
        req.flash('error', 'Server Error during promotion.');
        req.session.save(() => {
            res.redirect('/admin/users');
        });
    }
};

exports.demoteUser = async (req, res) => {
    const userId = req.params.id;
    // جلب بيانات المستخدم المراد تنزيله
    const user = await db.query("SELECT username FROM users WHERE id = $1", [userId]);
    
    // حماية المدير الأساسي
    if (user.rows[0].username === 'YOUR_MAIN_ADMIN_USERNAME') {
        req.flash('error', 'Cannot demote the system owner!');
        return res.redirect('/admin/users');
    }

    await db.query("UPDATE users SET role = 'user' WHERE id = $1", [userId]);
    req.flash('success', 'User demoted successfully.');
    res.redirect('/admin/users');
};
exports.getAllOffersSettings = async (req, res) => {
    try {
        const offers = await db.query("SELECT * FROM offers ORDER BY id DESC");
        res.render('admin/offers_settings', { 
            offers: offers.rows,
            user: req.session.user 
        });
    } catch (err) {
        res.status(500).send("Error loading offers settings");
    }
};
exports.getAddOfferPage = async (req, res) => {
    try {
        // جلب الشركات والعروض معاً
        const companiesResult = await db.query('SELECT * FROM companies');
        const offersResult = await db.query('SELECT * FROM offers ORDER BY id DESC');
        
        res.render('admin/add_offer', { 
            user: req.session.user,
            companies: companiesResult.rows,
            offers: offersResult.rows, // هذا هو المتغير الذي كان مفقوداً
            errorMessage: req.flash('error'),
            successMessage: req.flash('success')
        });
    } catch (error) {
        console.error("Error loading add-offer page:", error);
        res.status(500).send("Error loading page");
    }
};

exports.deleteOffer = async (req, res) => {
    try {
        const offerId = req.params.id;
        await db.query("DELETE FROM offers WHERE id = $1", [offerId]);
        
        req.flash('success', 'Offer deleted successfully.');
        req.session.save(() => {
            res.redirect('/admin/offers'); 
        });
    } catch (err) {
        console.error('❌ Error inside deleteOffer:', err);
        req.flash('error', 'Server Error while deleting offer.');
        req.session.save(() => {
            res.redirect('/admin/add-offer');
        });
    }
};

exports.getEditOfferPage = async (req, res) => {
    try {
        const offer = await db.query("SELECT * FROM offers WHERE id = $1", [req.params.id]);
        res.render('admin/edit_offer', { offer: offer.rows[0] });
    } catch (err) {
        res.status(500).send("Error loading edit page");
    }
};

exports.postUpdateOffer = async (req, res) => {
    try {
        const { title, price, description } = req.body; // تأكد من مطابقة أسماء الحقول في الفورم
        await db.query(
            "UPDATE offers SET title = $1, price = $2, description = $3 WHERE id = $4",
            [title, price, description, req.params.id]
        );
        req.flash('success', 'Offer updated successfully!');
        res.redirect('/admin/offers_settings'); // أو المسار الذي تعرض فيه العروض
    } catch (err) {
        console.error(err);
        req.flash('error', 'Update failed.');
        res.redirect('back');
    }
};
exports.getSettingOffers = async (req, res) => {
    try {
        const searchQuery = req.query.search || ''; 
        let query = "SELECT * FROM offers";
        let params = [];

        if (searchQuery) {
            query += " WHERE title ILIKE $1";
            params.push(`%${searchQuery}%`);
        }
        query += " ORDER BY id DESC";
        
        const offers = await db.query(query, params);
        
        res.render('admin/offers_settings', { 
            offers: offers.rows,
            searchQuery: searchQuery // هذا السطر هو الحل!
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Error loading offers");
    }
};