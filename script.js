// script.js
// Configuration
const BACKEND_URL = "http://127.0.0.1:5000/convert"; // Will be updated with service type
const MAX_SIZE = 20 * 1024 * 1024; // 20MB

// Selected service
let selectedService = 'pdf_to_word';

// DOM Elements
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const fileInfo = document.getElementById('fileInfo');
const fileNameEl = document.getElementById('fileName');
const removeFileBtn = document.getElementById('removeFile');
const convertBtn = document.getElementById('convertBtn');
const clearBtn = document.getElementById('clearBtn');
const progressWrap = document.getElementById('progressWrap');
const progressBar = document.getElementById('progressBar');
const statusText = document.getElementById('statusText');
const subscribeBtn = document.getElementById('subscribeBtn');
const toastContainer = document.getElementById('toastContainer');
const themeToggle = document.getElementById('themeToggle');

// Theme Toggle
const savedTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
updateThemeIcon(savedTheme);

themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';

    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
});

function updateThemeIcon(theme) {
    themeToggle.textContent = theme === 'light' ? '🌙' : '☀️';
    themeToggle.setAttribute('aria-label', theme === 'light' ? 'تفعيل الوضع الليلي' : 'تفعيل الوضع النهاري');
}

// Service Selection
const serviceButtons = document.querySelectorAll('.service-btn');
const selectedServiceText = document.querySelector('.selected-service strong');

const serviceNames = {
    'pdf_to_word': 'PDF → Word',
    'pdf_to_excel': 'PDF → Excel',
    'pdf_to_powerpoint': 'PDF → PowerPoint',
    'pdf_to_jpg': 'PDF → JPG',
    'word_to_pdf': 'Word → PDF',
    'excel_to_pdf': 'Excel → PDF',
    'powerpoint_to_pdf': 'PowerPoint → PDF',
    'jpg_to_pdf': 'JPG → PDF',
    'compress_pdf': 'ضغط PDF',
    'merge_pdf': 'دمج PDF',
    'split_pdf': 'تقسيم PDF',
    'rotate_pdf': 'تدوير PDF'
};

serviceButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        // Remove active class from all buttons
        serviceButtons.forEach(b => b.classList.remove('active'));
        // Add active class to clicked button
        btn.classList.add('active');
        // Update selected service
        selectedService = btn.dataset.service;
        selectedServiceText.textContent = serviceNames[selectedService];
        // Clear current file if any
        clearFile();
    });
});

// Scroll Animations
const observerOptions = {
    threshold: 0.1
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

document.querySelectorAll('section, .card, .feature-item').forEach(el => {
    el.classList.add('fade-in-up');
    observer.observe(el);
});

let currentFile = null;

// Toast Notification System
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    if (type === 'error') icon = '❌';

    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;

    toastContainer.appendChild(toast);

    // Remove after 3 seconds
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// File Handling
function setFile(file) {
    currentFile = file;
    fileNameEl.textContent = `${file.name} (${Math.round(file.size / 1024)} KB)`;

    // Animate appearance
    fileInfo.hidden = false;
    uploadArea.classList.add('has-file');

    // Enable convert button
    convertBtn.disabled = false;
    showToast('تم اختيار الملف بنجاح', 'success');
}

function clearFile() {
    currentFile = null;
    fileInput.value = '';
    fileInfo.hidden = true;
    uploadArea.classList.remove('has-file');
    convertBtn.disabled = true;
    progressWrap.hidden = true;
    progressBar.style.width = '0%';
    statusText.textContent = '';
}

// Event Listeners
uploadArea.addEventListener('click', (e) => {
    // Prevent opening file dialog if clicking on buttons (Convert, Clear, Remove)
    if (e.target.closest('button')) {
        return;
    }
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length) {
        validateAndSetFile(e.target.files[0]);
    }
});

// Drag & Drop
['dragenter', 'dragover'].forEach(evt => {
    uploadArea.addEventListener(evt, (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag');
    });
});

['dragleave', 'drop'].forEach(evt => {
    uploadArea.addEventListener(evt, (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag');
    });
});

uploadArea.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    if (!dt || !dt.files || !dt.files.length) return;
    validateAndSetFile(dt.files[0]);
});

function validateAndSetFile(file) {
    // Define accepted file types for each service
    const acceptedTypes = {
        'pdf_to_word': ['application/pdf'],
        'pdf_to_excel': ['application/pdf'],
        'pdf_to_powerpoint': ['application/pdf'],
        'pdf_to_jpg': ['application/pdf'],
        'word_to_pdf': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword'],
        'excel_to_pdf': ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
        'powerpoint_to_pdf': ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/vnd.ms-powerpoint'],
        'jpg_to_pdf': ['image/jpeg', 'image/jpg'],
        'compress_pdf': ['application/pdf'],
        'merge_pdf': ['application/pdf'],
        'split_pdf': ['application/pdf'],
        'rotate_pdf': ['application/pdf']
    };

    const allowed = acceptedTypes[selectedService] || ['application/pdf'];

    if (!allowed.includes(file.type)) {
        showToast('نوع الملف غير مدعوم للخدمة المختارة', 'error');
        return;
    }

    if (file.size > MAX_SIZE) {
        showToast('حجم الملف كبير جداً (أكبر من 20 ميجابايت)', 'error');
        return;
    }
    setFile(file);
}

removeFileBtn.addEventListener('click', (e) => {
    e.stopPropagation(); // Prevent triggering uploadArea click
    clearFile();
});

clearBtn.addEventListener('click', clearFile);

// Conversion Logic
convertBtn.addEventListener('click', async () => {
    if (!currentFile) return;

    progressWrap.hidden = false;
    statusText.textContent = 'جارٍ رفع الملف...';
    progressBar.style.width = '10%';
    convertBtn.disabled = true;

    try {
        const fd = new FormData();
        fd.append('file', currentFile);

        // Simulate progress for better UX
        let progress = 10;
        const interval = setInterval(() => {
            if (progress < 90) {
                progress += 5;
                progressBar.style.width = `${progress}%`;
            }
        }, 200);

        statusText.textContent = 'جارٍ التحويل...';

        const resp = await fetch(`http://127.0.0.1:5000/convert/${selectedService}`, {
            method: 'POST',
            body: fd
        });

        clearInterval(interval);

        if (!resp.ok) {
            // Try to parse JSON error
            let errorMsg = 'فشل من السيرفر';
            try {
                const errorData = await resp.json();
                errorMsg = errorData.error || errorMsg;
            } catch {
                errorMsg = await resp.text();
            }
            throw new Error(errorMsg);
        }

        progressBar.style.width = '100%';
        statusText.textContent = 'تم التحويل! جارٍ التنزيل...';
        showToast('تم التحويل بنجاح! 🎉', 'success');

        // Download File
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = (currentFile.name.replace(/\.pdf$/i, '') || 'converted') + '.docx';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);

        // Clear file after successful conversion
        setTimeout(() => {
            clearFile();
        }, 2000);

    } catch (err) {
        console.error(err);
        progressBar.style.width = '0%';
        statusText.textContent = 'حدث خطأ أثناء التحويل';
        showToast('فشل التحويل: ' + (err.message || 'خطأ غير معروف'), 'error');
    } finally {
        convertBtn.disabled = false;
    }
});

subscribeBtn.addEventListener('click', () => {
    window.open('https://www.youtube.com/@hossamsoftware5868', '_blank');
});

// Smooth Scroll
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        document.querySelector(this.getAttribute('href')).scrollIntoView({
            behavior: 'smooth'
        });
    });
});
