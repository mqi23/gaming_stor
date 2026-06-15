document.addEventListener('DOMContentLoaded', () => {
    // تحديد العناصر
    const menuBtn = document.getElementById('menuBtn');
    const closeBtn = document.getElementById('closeBtn');
    const sidebar = document.getElementById('sidebar');
    const companiesBtn = document.getElementById('companiesBtn');
    const dropdown = document.getElementById('companiesDropdown');
    const arrowIcon = document.getElementById('arrowIcon');

    // فتح السايدبار
    if (menuBtn && sidebar) {
        menuBtn.addEventListener('click', () => {
            sidebar.classList.remove('translate-x-full'); // إزالة الإزاحة ليظهر
        });
    }

    // إغلاق السايدبار
    if (closeBtn && sidebar) {
        closeBtn.addEventListener('click', () => {
            sidebar.classList.add('translate-x-full'); // إضافة الإزاحة ليختفي
        });
    }

    // القائمة المنسدلة للشركات
    if (companiesBtn && dropdown) {
        companiesBtn.addEventListener('click', () => {
            dropdown.classList.toggle('hidden'); // إظهار/إخفاء القائمة
            arrowIcon.classList.toggle('rotate-180'); // تدوير السهم
        });
    }
});