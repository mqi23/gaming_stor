// 🎮 Dynamic Slider Engine - Gamer Zone
document.addEventListener("DOMContentLoaded", () => {
    const slides = document.querySelectorAll(".slide");
    const nextBtn = document.getElementById("nextBtn");
    const prevBtn = document.getElementById("prevBtn");
    let currentIndex = 0;
    let slideInterval;

    // إذا ماكو سلايدات أصلاً أو اكو سلايد واحد ميثاق، نطلع
    if (slides.length <= 1) return;

    function showSlide(index) {
        slides.forEach((slide, i) => {
            if (i === index) {
                slide.classList.remove("hidden");
                slide.classList.add("block");
            } else {
                slide.classList.remove("block");
                slide.classList.add("hidden");
            }
        });
    }

    function nextSlide() {
        currentIndex = (currentIndex + 1) % slides.length;
        showSlide(currentIndex);
    }

    function prevSlide() {
        currentIndex = (currentIndex - 1 + slides.length) % slides.length;
        showSlide(currentIndex);
    }

    // تشغيل التبديل التلقائي كل 4 ثواني
    function startAutoSlide() {
        slideInterval = setInterval(nextSlide, 4000);
    }

    function resetInterval() {
        clearInterval(slideInterval);
        startAutoSlide();
    }

    // ربط الأزرار
    if (nextBtn && prevBtn) {
        nextBtn.addEventListener("click", () => {
            nextSlide();
            resetInterval();
        });

        prevBtn.addEventListener("click", () => {
            prevSlide();
            resetInterval();
        });
    }

    // انطلاق!
    startAutoSlide();
});