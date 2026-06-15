const db = require('../config/db');

/**
 * 🎮 عرض صفحة الستور الرئيسية (Home Store Front)
 * مع معالجة روابط الصور وحماية المتغيرات من الانهيار
 */
exports.getHomeStore = async (req, res) => {
    try {
        // 1. جلب العروض النشطة من قاعدة البيانات بـ Postgres
        const result = await db.query("SELECT * FROM offers ORDER BY id DESC");
        
        // 💡 خطوة أمان: إذا كنت تعرض أقسام المنصات أو الفئات في الهيدر، يفضل جلبها أو تمريرها فارغة لمنع كراش EJS
        const companiesResult = await db.query("SELECT * FROM companies ORDER BY name ASC").catch(() => ({ rows: [] }));

        // 2. رندر الصفحة مع تمرير البيانات الهندسية المضمونة
        res.render('home', {
            offers: result.rows,
            companies: companiesResult.rows, // ممررة لدعم القوائم المنسدلة في الهيدر إن وجدت
            
            // 🧠 ملاحظة: رسائل الفلاش والـ user يتم قراءتهم تلقائياً من res.locals التي ضبطناها في app.js
            // ولكن نؤكد عليهم هنا كـ Fallback إضافي لقطع الشك باليقين ومنع أخطاء الـ undefined
            errorMessage: req.flash('error') || [],
            warningMessage: req.flash('warning') || [],
            successMessage: req.flash('success') || []
        });

    } catch (err) {
        console.error('❌ خطأ برمي في دالة getHomeStore:', err);
        
        // منعاً لظهور صفحة Cannot GET جامدة، نقوم بتوجيه المستخدم أو إظهار رسالة واضحة
        res.status(500).send('⚙️ حدث خطأ داخلي في السيرفر أثناء تحميل واجهة المتجر الرئيسية، يرجى مراجعة الـ Terminal.');
    }
};