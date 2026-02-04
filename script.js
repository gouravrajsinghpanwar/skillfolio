
(function () {
    "use strict"


    /* --- SECURITY MODULE END --- */


    /* --- APP VARIABLES --- */
    let selectedTemplateId = "portfolio1";
    let activePortfolioId = null;
    let userProfilePic = null;

    /* --- INITIALIZATION --- */
    document.addEventListener("DOMContentLoaded", function () {
        // Initialize AOS
        if (typeof AOS !== 'undefined') {
            AOS.init({ duration: 800, once: true, offset: 80 });
        }

        // Create particles
        createParticles("particles1", 30);
        createParticles("particles2", 25);
        createParticles("particles3", 20);

        // Initialize components
        initAutoSave();
        initThemeSelector();
        initResumeSectionToggles();
        initTemplateSelector();
        bindButtons();

        // Load data
        loadSavedData();
        updatePreview();

        /* --- NEW FEATURE: SMART SKILL TAGS (ADDED HERE) --- */

        // 1. Pehle Elements Define Karo
        const skillInput = document.getElementById("skillInput");
        const skillsContainer = document.getElementById("skillsContainer");
        const hiddenSkills = document.getElementById("skills");

        // 2. Ab Logic Lagao
        if (skillInput && skillsContainer) {
            let tags = [];

            // Function to render tags
            function renderTags() {
                // Remove all current tag divs (keep the input)
                const existingTags = skillsContainer.querySelectorAll(".skill-tag");
                existingTags.forEach(tag => tag.remove());

                // Add tags before the input
                tags.slice().reverse().forEach(tag => {
                    const tagEl = document.createElement("span");
                    tagEl.className = "skill-tag";
                    tagEl.innerHTML = `${tag} <i class="fas fa-times" onclick="window.removeTag('${tag}')"></i>`;
                    skillsContainer.prepend(tagEl);
                });

                // Update hidden input for PDF/Preview logic
                if (hiddenSkills) hiddenSkills.value = tags.join(", ");
                updatePreview(); // Refresh preview
                saveFormData();  // Auto-save
            }

            // Add Tag on Enter
            skillInput.addEventListener("keydown", function (e) {
                // FIX: Enter key se form submit hone se rokein
                if (e.key === "Enter") {
                    e.preventDefault();
                    const val = this.value.trim();
                    if (val && !tags.includes(val)) {
                        tags.push(val);
                        this.value = "";
                        renderTags();
                    }
                }
                // Handle Backspace to delete last tag
                if (e.key === "Backspace" && this.value === "" && tags.length > 0) {
                    tags.pop();
                    renderTags();
                }
            });

            // Global function to remove tag
            window.removeTag = function (tag) {
                tags = tags.filter(t => t !== tag);
                renderTags();
            };

            // Load initial data if exists
            setTimeout(() => {
                if (hiddenSkills && hiddenSkills.value) {
                    tags = hiddenSkills.value.split(",").map(s => s.trim()).filter(Boolean);
                    renderTags();
                }
            }, 500);
        }

        /* --- NEW FEATURES LOGIC --- */

        // 1. QR CODE
        const qrInput = document.getElementById("qrInput");
        const qrDisplay = document.getElementById("resumeQrDisplay");

        if (qrInput && qrDisplay) {
            qrInput.addEventListener("keyup", function () {
                const text = this.value.trim();
                qrDisplay.innerHTML = "";
                if (text.length > 0) {
                    qrDisplay.classList.remove("hidden");
                    new QRCode(qrDisplay, {
                        text: text,
                        width: 80,
                        height: 80,
                        colorDark: "#000000",
                        colorLight: "#ffffff",
                        correctLevel: QRCode.CorrectLevel.M
                    });
                } else {
                    qrDisplay.classList.add("hidden");
                }
            });
        }

        // 2. FONT SWITCHER
        const fontSelector = document.getElementById("fontSelector");
        const previewArea = document.getElementById("resumePreview");
        const portfolioTemplates = document.querySelectorAll(".portfolio-template");

        if (fontSelector) {
            fontSelector.addEventListener("change", function (e) {
                const fontClass = e.target.value;
                const allFonts = ['font-inter', 'font-lora', 'font-merriweather', 'font-oswald', 'font-playfair', 'font-mono'];

                if (previewArea) {
                    previewArea.classList.remove(...allFonts);
                    previewArea.classList.add(fontClass);
                }
                portfolioTemplates.forEach(template => {
                    template.classList.remove(...allFonts);
                    template.classList.add(fontClass);
                });
            });
        }

        // 3. DRAG AND DROP
        const dragArea = document.getElementById("draggableArea");
        if (dragArea) {
            new Sortable(dragArea, {
                animation: 150,
                handle: '.resume-section-toggle',
                ghostClass: 'sortable-ghost',
                onEnd: function (evt) {
                    syncPreviewOrder();
                }
            });
        }
        function syncPreviewOrder() {
            // DOM move karne ke bajaye, CSS 'order' property use karein
            document.querySelectorAll("#draggableArea .resume-section-wrapper").forEach((wrapper, index) => {
                // Wrapper ke andar textarea ka ID dhundhe (e.g., 'experience')
                const textarea = wrapper.querySelector("textarea, input[type='hidden']");
                if (textarea) {
                    const sectionId = textarea.id + "Section";
                    const sectionEl = document.getElementById(sectionId);
                    if (sectionEl) {
                        // Style order update karein
                        sectionEl.style.order = index + 10; // +10 taaki header upar rahe
                    }
                }
            });
        }

        // 4. LAYOUT SWITCHER
        const layoutSelector = document.getElementById("layoutSelector");
        if (layoutSelector) {
            layoutSelector.addEventListener("change", function (e) {
                const selectedLayout = e.target.value;
                const preview = document.getElementById("resumePreview");
                preview.classList.remove("layout-classic", "layout-sidebar-left", "layout-sidebar-right", "layout-compact", "layout-creative");
                preview.classList.add(selectedLayout);
            });
        }
    });

    // Utility
    function v(id) {
        const el = document.getElementById(id);
        return el ? el.value.trim() : "";
    }

    /* PARTICLES */
    function createParticles(containerId, count) {
        const container = document.getElementById(containerId);
        if (!container) return;
        for (let i = 0; i < count; i++) {
            const p = document.createElement("div");
            p.classList.add("particle");
            const size = Math.random() * 5 + 2;
            p.style.width = size + "px";
            p.style.height = size + "px";
            p.style.left = Math.random() * 100 + "%";
            p.style.top = Math.random() * 100 + "%";
            p.style.animationDuration = Math.random() * 10 + 10 + "s";
            p.style.animationDelay = Math.random() * 5 + "s";
            container.appendChild(p);
        }
    }

    /* AUTO SAVE */
    function initAutoSave() {
        const form = document.getElementById("resumeForm");
        let timeout;
        if (form) {
            form.addEventListener("input", function () {
                clearTimeout(timeout);
                timeout = setTimeout(saveFormData, 800);
            });
        }
    }

    function saveFormData() {
        const data = {};
        document.querySelectorAll("#resumeForm input, #resumeForm textarea")
            .forEach((input) => (data[input.id] = input.value));
        localStorage.setItem("resumeData", JSON.stringify(data));
        const indicator = document.getElementById("autoSaveIndicator");
        if (indicator) {
            indicator.style.display = "block";
            setTimeout(() => (indicator.style.display = "none"), 1500);
        }
    }

    function loadSavedData() {
        const saved = localStorage.getItem("resumeData");
        if (!saved) return;
        try {
            const data = JSON.parse(saved);
            Object.keys(data).forEach((id) => {
                const el = document.getElementById(id);
                if (el) el.value = data[id];
            });
            showNotification("Previous data loaded successfully.");
        } catch (error) {
            console.error("Error loading saved data:", error);
        }
    }

    /* THEME & DARK MODE */
    function initThemeSelector() {
        const themeSelector = document.getElementById("themeSelector");
        const themePalette = document.getElementById("themePalette");
        const themeColors = document.querySelectorAll(".theme-color");
        const darkModeToggle = document.getElementById("darkModeToggle");

        if (themeSelector && themePalette) {
            themeSelector.addEventListener("click", () => {
                themePalette.style.display = themePalette.style.display === "block" ? "none" : "block";
            });
        }

        themeColors.forEach((color) => {
            color.addEventListener("click", function () {
                themeColors.forEach((c) => c.classList.remove("active"));
                this.classList.add("active");
                applyTheme(this.dataset.theme);
                if (themePalette) themePalette.style.display = "none";
            });
        });

        if (darkModeToggle) {
            darkModeToggle.addEventListener("click", toggleDarkMode);
        }
    }

    function applyTheme(theme) {
        const root = document.documentElement;
        let primary = "#3b82f6";
        let secondary = "#1d4ed8";
        switch (theme) {
            case "purple": primary = "#8b5cf6"; secondary = "#7c3aed"; break;
            case "green": primary = "#10b981"; secondary = "#047857"; break;
            case "red": primary = "#ef4444"; secondary = "#dc2626"; break;
            case "yellow": primary = "#f59e0b"; secondary = "#d97706"; break;
            case "pink": primary = "#ec4899"; secondary = "#db2777"; break;
        }
        root.style.setProperty("--primary-color", primary);
        root.style.setProperty("--secondary-color", secondary);
        document.querySelectorAll(".gradient-text").forEach((el) => {
            el.style.background = `linear-gradient(90deg, ${primary}, ${secondary})`;
            el.style.webkitBackgroundClip = "text";
            el.style.webkitTextFillColor = "transparent";
        });
    }

    function toggleDarkMode() {
        const darkModeToggle = document.getElementById("darkModeToggle");
        document.body.classList.toggle("bg-white");
        document.body.classList.toggle("text-gray-900");
        document.body.classList.toggle("bg-slate-950");
        document.body.classList.toggle("text-slate-50");
        if (darkModeToggle) {
            const icon = darkModeToggle.querySelector("i");
            if (document.body.classList.contains("bg-white")) {
                icon.classList.remove("fa-moon");
                icon.classList.add("fa-sun");
            } else {
                icon.classList.remove("fa-sun");
                icon.classList.add("fa-moon");
            }
        }
    }
    // Load Modal Open Button
    const openLoadBtn = document.getElementById("openLoadModalBtn");
    if (openLoadBtn) {
        openLoadBtn.addEventListener("click", function () {
            const modal = document.getElementById("loadTemplateModal");
            const list = document.getElementById("savedTemplatesList");
            modal.style.display = "flex";

            // Render List
            const templates = JSON.parse(localStorage.getItem("resumeTemplates") || "[]");
            list.innerHTML = "";

            if (templates.length === 0) {
                list.innerHTML = '<p class="text-slate-400 text-center text-sm">No saved templates found.</p>';
            } else {
                templates.forEach((t, index) => {
                    const div = document.createElement("div");
                    div.className = "saved-template-item";
                    div.innerHTML = `
                    <span class="font-semibold">${t.name} <span class="text-xs text-slate-400">(${new Date(t.savedAt).toLocaleDateString()})</span></span>
                    <div>
                        <button class="text-blue-400 hover:text-blue-300 text-xs mr-3" onclick="loadTemplate(${index})">Load</button>
                        <i class="fas fa-trash text-red-500 hover:text-red-400 cursor-pointer text-xs" onclick="deleteTemplate(${index})"></i>
                    </div>
                `;
                    list.appendChild(div);
                });
            }
        });
    }

    // Close Modal Button
    const closeLoadBtn = document.getElementById("closeLoadModalBtn");
    if (closeLoadBtn) {
        closeLoadBtn.addEventListener("click", function () {
            document.getElementById("loadTemplateModal").style.display = "none";
        });
    }

    // Global Load Function
    window.loadTemplate = function (index) {
        const templates = JSON.parse(localStorage.getItem("resumeTemplates") || "[]");
        if (templates[index]) {
            const data = templates[index].data;
            Object.keys(data).forEach((id) => {
                const el = document.getElementById(id);
                if (el) el.value = data[id];
            });
            updatePreview();
            document.getElementById("loadTemplateModal").style.display = "none";
            alert("Template Loaded!");
        }
    };

    // Global Delete Function
    window.deleteTemplate = function (index) {
        let templates = JSON.parse(localStorage.getItem("resumeTemplates") || "[]");
        templates.splice(index, 1);
        localStorage.setItem("resumeTemplates", JSON.stringify(templates));
        document.getElementById("openLoadModalBtn").click(); // Refresh list
    };
    /* COLLAPSIBLE SECTIONS */
    function initResumeSectionToggles() {
        const toggles = document.querySelectorAll(".resume-section-toggle");
        toggles.forEach((toggle) => {
            toggle.addEventListener("click", function () {
                const content = this.nextElementSibling;
                const icon = this.querySelector(".fa-chevron-down");
                this.classList.toggle("active");
                if (this.classList.contains("active")) {
                    content.style.maxHeight = content.scrollHeight + "px";
                    if (icon) icon.style.transform = "rotate(180deg)";
                } else {
                    content.style.maxHeight = "0";
                    if (icon) icon.style.transform = "rotate(0deg)";
                }
            });
        });
    }

    /* TEMPLATE SELECTION */
    function initTemplateSelector() {
        const cards = document.querySelectorAll(".template-preview");
        cards.forEach((card) => {
            card.addEventListener("click", function () {
                cards.forEach((c) => c.classList.remove("active"));
                this.classList.add("active");
                selectedTemplateId = this.dataset.template;
            });
        });
    }

    /* BUTTON BINDINGS */
    /* scripts.js mein bindButtons() function ko isse REPLACE karein */

    function bindButtons() {
        const updatePreviewBtn = document.getElementById("updatePreviewBtn");
        if (updatePreviewBtn) updatePreviewBtn.addEventListener("click", updatePreview);

        // Profile picture handling
        const profileInput = document.getElementById("profilePicInput"); // ID fix: HTML mein profilePicInput hai
        if (profileInput) {
            profileInput.addEventListener("change", function (e) {
                const file = e.target.files[0];
                if (file) {
                    // Compress & Preview Logic
                    const reader = new FileReader();
                    reader.readAsDataURL(file);
                    reader.onload = (event) => {
                        const img = new Image();
                        img.src = event.target.result;
                        img.onload = () => {
                            // Simple canvas compression logic here or direct assignment
                            document.getElementById("previewImageIcon").src = event.target.result;
                            document.getElementById("resumeImgPreview").src = event.target.result;
                            document.getElementById("resumePhotoContainer").classList.remove("hidden");
                            userProfilePic = event.target.result;
                            saveFormData();
                        };
                    };
                }
            });
        }

        // --- DIRECT PDF DOWNLOAD (No Payment) ---
        const downloadPdfBtn = document.getElementById("downloadPdfBtn");
        if (downloadPdfBtn) {
            downloadPdfBtn.addEventListener("click", () => {
                // Direct download function call
                downloadResumePDF();
            });
        }

        // --- BUTTONS FOR MODALS (Agar modal HTML mein abhi bhi hai to) ---
        // Agar user galti se modal wale buttons click kare, toh bhi direct download ho
        const freePdfBtn = document.getElementById("freePdfBtn");
        if (freePdfBtn) freePdfBtn.addEventListener("click", downloadResumePDF);

        const premiumPdfModalBtn = document.getElementById("premiumPdfModalBtn");
        if (premiumPdfModalBtn) premiumPdfModalBtn.addEventListener("click", downloadResumePDF);

        // WhatsApp Share
        const whatsappBtn = document.getElementById("whatsappBtn");
        if (whatsappBtn) whatsappBtn.addEventListener("click", shareOnWhatsApp);

        // Save Template
        const saveTemplateBtn = document.getElementById("saveTemplateBtn");
        if (saveTemplateBtn) saveTemplateBtn.addEventListener("click", saveTemplate);

        // Generate Portfolio
        const generatePortfolioBtn = document.getElementById("generatePortfolioBtn");
        if (generatePortfolioBtn) {
            generatePortfolioBtn.addEventListener("click", () => generatePortfolio(selectedTemplateId));
        }

        // Reset Data
        const resetBtn = document.getElementById("resetDataBtn");
        if (resetBtn) {
            resetBtn.addEventListener("click", function () {
                if (confirm("Are you sure you want to clear all data?")) {
                    localStorage.removeItem("resumeData");
                    location.reload();
                }
            });
        }

        // Back Buttons
        const backButtons = document.querySelectorAll(".back-button");
        backButtons.forEach(button => {
            button.addEventListener("click", showResumeGenerator);
        });
    }
    function showPortfolioDownloadModal() {
        // Payment Modal ki jagah seedha download
        if (activePortfolioId) {
            downloadPortfolioHTML(activePortfolioId);
        } else {
            alert("Please generate a portfolio first!");
        }
    }
    function showNotification(msg) {
        const notification = document.getElementById("notification");
        const notificationText = document.getElementById("notificationText");
        if (notification && notificationText) {
            notificationText.textContent = msg;
            notification.style.display = "block";
            setTimeout(() => (notification.style.display = "none"), 2500);
        }
    }

    /* UPDATE PREVIEW */
    function updatePreview() {
        const name = v("name") || "Your Name";
        const title = v("title") || "Your Role / Tagline";
        const email = v("email") || "email@example.com";
        const phone = v("phone") || "+91-XXXXXXXXXX";
        const location = v("location") || "City, Country";
        const linkedin = v("linkedin") || "LinkedIn";
        const github = v("github") || "GitHub / Portfolio";
        const skills = v("skills");
        const summary = v("summary") || "Short professional summary will appear here.";
        const education = v("education") || "Your education details will show here.";
        const experience = v("experience") || "Your projects and work experience will show here.";
        const extra = v("extra") || "Extra achievements, clubs, etc.";

        updateElementText("prevName", name);
        updateElementText("prevTitle", title);
        updateElementText("prevEmail", email);
        updateElementText("prevPhone", phone);
        updateElementText("prevLocation", location);
        updateElementText("prevLinkedin", linkedin);
        updateElementText("prevGithub", github);
        updateElementText("prevSummary", summary);
        updateElementText("prevEducation", education);
        updateElementText("prevExperience", experience);
        updateElementText("prevExtra", extra);

        const skillsContainer = document.getElementById("prevSkills");
        if (skillsContainer) {
            skillsContainer.innerHTML = "";
            if (skills) {
                skills.split(",").map(s => s.trim()).filter(Boolean).forEach(s => {
                    const li = document.createElement("li");
                    li.className = "px-2 py-1 bg-slate-100 rounded-md text-slate-900";
                    li.textContent = s;
                    skillsContainer.appendChild(li);
                });
            } else {
                const li = document.createElement("li");
                li.className = "px-2 py-1 bg-slate-100 rounded-md text-slate-900";
                li.textContent = "Add some skills";
                skillsContainer.appendChild(li);
            }
        }

        toggleSectionVisibility("summarySection", summary);
        toggleSectionVisibility("skillsSection", skills);
        toggleSectionVisibility("educationSection", education);
        toggleSectionVisibility("experienceSection", experience);
        toggleSectionVisibility("extraSection", extra);
        updateStepIndicator();

        if (userProfilePic) {
            const resumeContainer = document.getElementById("resumePhotoContainer");
            const resumeImg = document.getElementById("resumeImgPreview");
            if (resumeContainer) resumeContainer.classList.remove("hidden");
            if (resumeImg) resumeImg.src = userProfilePic;
        }
    }

    function updateElementText(id, text) {
        const element = document.getElementById(id);
        if (element) element.textContent = text;
    }

    function toggleSectionVisibility(id, value) {
        const section = document.getElementById(id);
        if (!section) return;
        if (!value || !value.trim()) section.style.display = "none";
        else section.style.display = "block";
    }

    /* UPDATED: RESUME STRENGTH METER */
    function updateStepIndicator() {
        const steps = document.querySelectorAll(".step");
        if (steps.length === 0) return;

        // Check fields
        const hasBasic = v("name") && v("email") && v("title");
        const hasSkills = v("skills") && v("skills").length > 5;
        const hasWork = v("experience") && v("experience").length > 20;
        const hasExtra = v("extra") || v("education");

        // Calculate Score (0-100)
        let score = 0;
        if (v("name")) score += 10;
        if (v("email")) score += 10;
        if (v("phone")) score += 5;
        if (v("linkedin")) score += 5;
        if (hasSkills) score += 20;
        if (hasWork) score += 30;
        if (hasExtra) score += 20;

        // Update Notification if score increases significantly
        const prevScore = parseInt(localStorage.getItem("resumeScore") || "0");
        if (score > prevScore && score % 20 === 0) {
            showNotification(`Resume Strength: ${score}% 🔥`);
            localStorage.setItem("resumeScore", score);
        }

        // Update Step Visuals
        steps.forEach(step => step.classList.remove("active", "completed", "bg-emerald-500", "bg-blue-500"));

        if (hasBasic) steps[0].classList.add("completed", "bg-emerald-500"); else steps[0].classList.add("active", "bg-blue-500");
        if (hasBasic && hasSkills) steps[1].classList.add("completed", "bg-emerald-500"); else if (hasBasic) steps[1].classList.add("active", "bg-blue-500");
        if (hasBasic && hasSkills && hasWork) steps[2].classList.add("completed", "bg-emerald-500"); else if (hasSkills) steps[2].classList.add("active", "bg-blue-500");
        if (score >= 90) steps[3].classList.add("completed", "bg-emerald-500"); else if (hasWork) steps[3].classList.add("active", "bg-blue-500");
    }
    function downloadResumePDF() {
        showNotification("Generating PDF...");

        // 1. Original preview element
        const originalElement = document.getElementById("resumePreview");

        // 2. Create a deep clone
        const clone = originalElement.cloneNode(true);
        clone.id = "pdfTempClone";

        // 3. Force white background and black text
        clone.style.backgroundColor = "#ffffff !important";
        clone.style.color = "#000000 !important";
        clone.style.width = "210mm";
        clone.style.minHeight = "297mm";
        clone.style.padding = "25px";
        clone.style.boxSizing = "border-box";

        // 4. Remove interactive elements
        const elementsToRemove = clone.querySelectorAll(
            ".hover-lift, .group-hover\\:scale-110, .float-animation, " +
            ".pulse-slow-animation, .gradient-text, #resumeQrDisplay, " +
            ".particles, [class*='hover:'], .shadow-\\["
        );
        elementsToRemove.forEach(el => el.remove());

        // 5. Force black text for all elements
        const allElements = clone.querySelectorAll('*');
        allElements.forEach(el => {
            el.style.color = "#000000 !important";
            el.style.textShadow = "none !important";
            el.style.animation = "none !important";
            el.style.transition = "none !important";
            el.style.transform = "none !important";
        });

        // 6. Force headings to be black
        const headings = clone.querySelectorAll('h1, h2, h3, h4, h5, h6');
        headings.forEach(h => {
            h.style.color = "#111827 !important";
            h.style.textShadow = "none !important";
        });

        // 7. Hide unnecessary elements
        clone.querySelectorAll('.absolute, .relative, .sticky').forEach(el => {
            if (!el.closest('#resumePhotoContainer')) {
                el.style.position = "static !important";
            }
        });

        // 8. Handle layout-specific fixes
        if (clone.classList.contains("layout-sidebar-left")) {
            clone.style.display = "grid !important";
            clone.style.gridTemplateColumns = "200px 1fr !important";
            clone.style.gap = "20px !important";
        }

        if (clone.classList.contains("layout-sidebar-right")) {
            clone.style.display = "grid !important";
            clone.style.gridTemplateColumns = "1fr 200px !important";
            clone.style.gap = "20px !important";
        }

        if (clone.classList.contains("layout-compact")) {
            clone.style.display = "grid !important";
            clone.style.gridTemplateColumns = "repeat(2, 1fr) !important";
            clone.style.gap = "15px !important";
        }

        // 9. Append to body temporarily
        document.body.appendChild(clone);

        // 10. PDF options
        const options = {
            margin: 0,
            filename: `${document.getElementById("name").value || 'resume'}_${Date.now()}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: {
                scale: 2,
                useCORS: true,
                backgroundColor: '#ffffff',
                logging: false,
                letterRendering: true
            },
            jsPDF: {
                unit: 'mm',
                format: 'a4',
                orientation: 'portrait',
                compress: true
            }
        };

        // 11. Generate PDF
        html2pdf()
            .set(options)
            .from(clone)
            .save()
            .then(() => {
                // Cleanup
                document.body.removeChild(clone);
                showNotification("✅ PDF Downloaded Successfully!");
            })
            .catch(error => {
                console.error("PDF Error:", error);
                document.body.removeChild(clone);
                showNotification("❌ PDF download failed. Try again.");
            });
    }
    /* HTML DOWNLOAD - FULLY INTEGRATED (HTML + CSS + JS) */
    function downloadPortfolioHTML(id) {
        const element = document.getElementById(id);
        if (!element) {
            alert("Portfolio element not found!");
            return;
        }

        // 1. Current Portfolio ka Clone banayein taaki original kharab na ho
        const clone = element.cloneNode(true);

        // 2. Clone mein se "Back" aur "Download" buttons hata dein (Clean View)
        const buttonsToRemove = clone.querySelectorAll("button, .back-button, .premium-download-btn, .html-download-btn");
        buttonsToRemove.forEach(btn => btn.remove());

        // 3. Clone ko visible karein (agar hidden tha)
        clone.style.display = "block";

        // --- INTEGRATED CSS (Jo styles.css mein tha, wo yahan string mein daal rahe hain) ---
        const embeddedCSS = `
        <style>
            /* BASE STYLES */
            body { margin: 0; font-family: 'Inter', sans-serif; overflow-x: hidden; }
            ::-webkit-scrollbar { width: 8px; }
            ::-webkit-scrollbar-track { background: #0f172a; }
            ::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
            
            /* ANIMATIONS */
            @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
            @keyframes pulse-slow { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
            @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
            
            .float-animation { animation: float 3s ease-in-out infinite; }
            .fade-in-up-animation { animation: fadeInUp 0.8s ease-out forwards; }
            .hover-lift:hover { transform: translateY(-5px); transition: transform 0.3s ease; }
            
            /* UTILITIES */
            .gradient-text {
                background: linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
            }
            .glass-effect {
                background: rgba(255, 255, 255, 0.05);
                backdrop-filter: blur(10px);
                border: 1px solid rgba(255, 255, 255, 0.1);
            }
            
            /* PARTICLES */
            .particles { position: absolute; inset: 0; pointer-events: none; z-index: 0; overflow: hidden; }
            .particle { position: absolute; background: rgba(255, 255, 255, 0.5); border-radius: 50%; animation: float 6s ease-in-out infinite; }

            /* TEMPLATE SPECIFIC BACKGROUNDS */
            #portfolio1 { background: linear-gradient(135deg, #0f172a, #1e293b); color: white; min-height: 100vh; }
            #portfolio2 { background: linear-gradient(135deg, #1a1a2e, #16213e); color: white; min-height: 100vh; }
            #portfolio3 { background: linear-gradient(135deg, #0f0c29, #302b63); color: white; min-height: 100vh; }
            #portfolio4 { background: black; color: #4ade80; min-height: 100vh; font-family: monospace; }
            #portfolio5 { background: #0f172a; color: white; min-height: 100vh; }
            #portfolio6 { background: white; color: black; min-height: 100vh; }
            #portfolio7 { background: #ffdf00; color: black; min-height: 100vh; }
            #portfolio8 { background: #f0e6d2; color: #2c2c2c; min-height: 100vh; }
            #portfolio9 { background: #020617; color: white; min-height: 100vh; }
            
            /* RESPONSIVE */
            @media (max-width: 768px) {
                h1 { font-size: 2.5rem !important; }
                .container { padding-left: 1rem; padding-right: 1rem; }
            }
        </style>
    `;

        // --- INTEGRATED JS (Particles aur basic interactions) ---
        const embeddedJS = `
        <script>
            document.addEventListener("DOMContentLoaded", function() {
                // Initialize Particles if container exists
                const particleContainers = document.querySelectorAll('.particles');
                particleContainers.forEach(container => {
                    createParticles(container, 30);
                });

                function createParticles(container, count) {
                    for (let i = 0; i < count; i++) {
                        const p = document.createElement("div");
                        p.classList.add("particle");
                        const size = Math.random() * 5 + 2;
                        p.style.width = size + "px";
                        p.style.height = size + "px";
                        p.style.left = Math.random() * 100 + "%";
                        p.style.top = Math.random() * 100 + "%";
                        p.style.animationDuration = Math.random() * 10 + 10 + "s";
                        p.style.animationDelay = Math.random() * 5 + "s";
                        container.appendChild(p);
                    }
                }
            });
        <\/script>
    `;

        // 4. HTML Template Construct Karna
        const finalHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${v("name") || "My"} - Portfolio</title>
    
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Lora:ital,wght@0,400;1,400&family=Oswald:wght@400;700&family=Playfair+Display:ital,wght@0,400;1,400&family=Roboto+Mono:wght@400&display=swap" rel="stylesheet">
    
    ${embeddedCSS}
</head>
<body>
    ${clone.outerHTML}
    ${embeddedJS}
</body>
</html>`;

        // 5. Download Trigger Karna
        const blob = new Blob([finalHtml], { type: "text/html" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Portfolio-${v("name") || "User"}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showNotification("Integrated Portfolio Downloaded!");
    }

    function sendReceiptEmail(name, email, paymentId, amount, product) {
        const templateParams = {
            to_name: name,
            email: email,
            order_id: paymentId,
            amount: amount,
            product_name: product,
            date: new Date().toLocaleDateString()
        };

        // Check if emailjs is available
        if (typeof emailjs !== 'undefined') {
            emailjs.send('service_w3mnwjw', 'template_diu5vlp', templateParams)
                .then(function (response) {
                    console.log('SUCCESS!', response.status, response.text);
                }, function (error) {
                    console.log('FAILED...', error);
                });
        } else {
            console.log('EmailJS not loaded, skipping email');
        }
    }
    function shareOnWhatsApp() {
        updatePreview();
        const name = v("name") || "Your Name";
        const title = v("title") || "Your Role / Tagline";
        const skills = v("skills") || "Not added yet";
        const text = `Check my resume:\nName: ${name}\nRole: ${title}\nSkills: ${skills}`;
        const url = "https://wa.me/?text=" + encodeURIComponent(text);
        window.open(url, "_blank");
    }

    function saveTemplate() {
        const template = {
            name: v("name") || "Untitled Template",
            savedAt: new Date().toISOString(),
            data: {}
        };
        document.querySelectorAll("#resumeForm input, #resumeForm textarea").forEach((input) => {
            template.data[input.id] = input.value;
        });
        const allTemplates = JSON.parse(localStorage.getItem("resumeTemplates") || "[]");
        allTemplates.push(template);
        localStorage.setItem("resumeTemplates", JSON.stringify(allTemplates));
        showNotification("Template saved successfully!");
    }

    /* --- PORTFOLIO GENERATION (ALL 1-9 FIXED) --- */
    function generatePortfolio(templateId) {
        updatePreview();
        const mainFooter = document.querySelector("footer");
        if (mainFooter) mainFooter.style.display = "none";
        // --------------------------------------------------------

        // Hide resume generator
        document.getElementById("resumeGenerator").style.display = "none";
        const name = v("name") || "Your Name";
        const title = v("title") || "Your Role / Tagline";
        const email = v("email") || "your.email@example.com";
        const phone = v("phone") || "+91-XXXXXXXXXX";
        const location = v("location") || "Your City, Country";
        const linkedin = v("linkedin") || "#";
        const github = v("github") || "#";
        const skills = (v("skills") || "").split(",").map((s) => s.trim()).filter(Boolean);
        const summary = v("summary") || "Your professional summary will appear here.";
        const education = v("education") || "Your education details will appear here.";
        const experience = v("experience") || "Your projects and experience details will appear here.";
        const extra = v("extra") || "Your achievements will appear here.";
        const userImg = userProfilePic;

        // Update template-specific data
        switch (templateId) {
            case "portfolio1":
                updateElementText("port1Name", name);
                updateElementText("port1Title", title);
                updateElementText("port1Summary", summary);
                updateElementText("port1Email", email);
                updateElementText("port1Phone", phone);
                updateElementText("port1Location", location);
                if (userImg) {
                    let img = document.getElementById("port1UserImg");
                    if (!img) {
                        const header = document.querySelector("#portfolio1 .fade-in-up-animation");
                        if (header) {
                            img = document.createElement("img");
                            img.id = "port1UserImg";
                            img.className = "w-32 h-32 rounded-full mx-auto mb-6 border-4 border-blue-500 object-cover shadow-lg";
                            header.prepend(img);
                        }
                    }
                    if (img) img.src = userImg;
                }
                setLink("port1Linkedin", linkedin);
                setLink("port1Github", github);
                updateElementText("port1Experience", experience);
                populateSkills("port1Skills", skills);
                break;

            case "portfolio2":
                updateElementText("port2Name", name);
                updateElementText("port2Title", title);
                updateElementText("port2Summary", summary);
                updateElementText("port2Email", email);
                updateElementText("port2Phone", phone);
                updateElementText("port2Location", location);
                if (userImg) {
                    const iconBox = document.querySelector("#portfolio2 .fa-code");
                    if (iconBox) {
                        iconBox.parentElement.innerHTML = `<img src="${userImg}" class="w-full h-full rounded-full object-cover border-2 border-white shadow-2xl">`;
                    }
                }
                setLink("port2Linkedin", linkedin);
                setLink("port2Github", github);
                updateElementText("port2Experience", experience);
                updateElementText("port2Education", education);
                populateSkillsGrid("port2Skills", skills);
                break;

            case "portfolio3":
                updateElementText("port3Name", name);
                updateElementText("port3NameHero", name);
                updateElementText("port3Title", title);
                updateElementText("port3Summary", summary);
                updateElementText("port3Email", email);
                updateElementText("port3Phone", phone);
                updateElementText("port3Location", location);
                updateElementText("port3Education", education);
                updateElementText("port3Experience", experience);
                updateElementText("port3Extra", extra);
                setLink("port3Linkedin", linkedin);
                setLink("port3Github", github);
                populateSkillBars("port3Skills", skills);
                break;

            case "portfolio4":
                updateElementText("port4Name", name);
                updateElementText("port4Title", title);
                updateElementText("port4Summary", summary);
                updateElementText("port4Experience", experience);
                updateElementText("port4Education", education);
                updateElementText("port4Email", email);
                setLink("port4Github", github);
                setLink("port4Linkedin", linkedin);
                break;

            case "portfolio5":
                updateElementText("port5Name", name);
                updateElementText("port5Title", title);
                updateElementText("port5Summary", summary);
                updateElementText("port5Experience", experience);
                updateElementText("port5Email", email);
                updateElementText("port5Phone", phone);
                break;

            case "portfolio6":
                updateElementText("port6Name", name);
                updateElementText("port6Title", title);
                updateElementText("port6Summary", summary);
                updateElementText("port6Experience", experience);
                updateElementText("port6Education", education);
                updateElementText("port6Email", email);
                updateElementText("port6Phone", phone);
                updateElementText("port6Location", location);
                break;

            case "portfolio7":
                updateElementText("port7Name", name);
                updateElementText("port7Title", title);
                updateElementText("port7Summary", summary);
                updateElementText("port7Experience", experience + "\n\n" + education);
                updateElementText("port7Email", email);
                setLink("port7Linkedin", linkedin);
                setLink("port7Github", github);
                break;

            case "portfolio8":
                updateElementText("port8Name", name);
                updateElementText("port8Title", title);
                updateElementText("port8Summary", summary);
                updateElementText("port8Experience", experience);
                updateElementText("port8Email", email);
                updateElementText("port8Phone", phone);
                updateElementText("port8Date", new Date().toDateString());
                const img8 = document.getElementById("port8UserImg");
                if (img8 && userImg) img8.src = userImg;
                populateSkillList("port8Skills", skills);
                break;

            case "portfolio9":
                updateElementText("port9Name", name);
                updateElementText("port9Title", title);
                updateElementText("port9Summary", summary);
                updateElementText("port9Experience", experience);
                const img9 = document.getElementById("port9UserImg");
                if (img9 && userImg) img9.src = userImg;
                populateSkillTags("port9Skills", skills);
                break;
        }

        // Set active portfolio
        activePortfolioId = templateId;

        // Hide resume generator
        document.getElementById("resumeGenerator").style.display = "none";

        // Show selected portfolio only
        const allTemplates = [
            "portfolio1", "portfolio2", "portfolio3",
            "portfolio4", "portfolio5", "portfolio6",
            "portfolio7", "portfolio8", "portfolio9"
        ];

        allTemplates.forEach((id) => {
            const portfolio = document.getElementById(id);
            if (portfolio) {
                portfolio.style.display = id === templateId ? "block" : "none";
            }
        });

        window.scrollTo(0, 0);
        showNotification("Portfolio generated successfully!");
    }

    // Helper functions for portfolio generation
    function setLink(elementId, url) {
        const element = document.getElementById(elementId);
        if (element && url) {
            element.setAttribute("href", url);
        }
    }

    function populateSkills(elementId, skills) {
        const element = document.getElementById(elementId);
        if (!element) return;

        element.innerHTML = "";
        const skillsToShow = skills.length ? skills : ["Skill 1", "Skill 2"];
        skillsToShow.forEach((skill) => {
            element.innerHTML += `<span class="px-3 py-1 rounded-full bg-slate-800 border border-slate-600 text-sm">${skill}</span>`;
        });
    }

    function populateSkillsGrid(elementId, skills) {
        const element = document.getElementById(elementId);
        if (!element) return;

        element.innerHTML = "";
        const skillsToShow = skills.length ? skills : ["Skill 1", "Skill 2"];
        skillsToShow.forEach((skill) => {
            element.innerHTML += `<div class="glass-effect rounded-xl p-4 text-left hover-lift"><h4 class='font-semibold mb-1'>${skill}</h4><p class='text-xs text-slate-300'>Experienced.</p></div>`;
        });
    }

    function populateSkillBars(elementId, skills) {
        const element = document.getElementById(elementId);
        if (!element) return;

        element.innerHTML = "";
        const skillsToShow = skills.length ? skills : ["Skill 1", "Skill 2"];
        skillsToShow.forEach((skill) => {
            const width = Math.floor(Math.random() * 30) + 70; // Random width between 70-100%
            element.innerHTML += `<div class="flex items-center justify-between"><span class='text-sm'>${skill}</span><div class='w-2/3 h-2 bg-slate-800 rounded-full overflow-hidden'><div class='h-full bg-cyan-500' style='width:${width}%'></div></div></div>`;
        });
    }

    function populateSkillList(elementId, skills) {
        const element = document.getElementById(elementId);
        if (!element) return;

        element.innerHTML = "";
        const skillsToShow = skills.length ? skills : ["Skill 1", "Skill 2"];
        skillsToShow.forEach(s => {
            element.innerHTML += `<li>${s}</li>`;
        });
    }

    function populateSkillTags(elementId, skills) {
        const element = document.getElementById(elementId);
        if (!element) return;

        element.innerHTML = "";
        const skillsToShow = skills.length ? skills : ["Gaming", "Coding"];
        skillsToShow.forEach(s => {
            element.innerHTML += `<span class="px-3 py-1 bg-slate-800 border border-slate-600 rounded text-xs text-cyan-300">${s}</span>`;
        });
    }

    function showResumeGenerator() {
        const mainFooter = document.querySelector("footer");
        if (mainFooter) mainFooter.style.display = "block";
        // -----------------------------------------------------------
        document.getElementById("resumeGenerator").style.display = "block";
        const allTemplates = [
            "portfolio1", "portfolio2", "portfolio3",
            "portfolio4", "portfolio5", "portfolio6",
            "portfolio7", "portfolio8", "portfolio9"
        ];
        allTemplates.forEach((id) => {
            const portfolio = document.getElementById(id);
            if (portfolio) portfolio.style.display = "none";
        });
        document.addEventListener('DOMContentLoaded', function () {
            const currentPage = window.location.pathname.split('/').pop() || 'index.html';
            const navLinks = document.querySelectorAll('.nav-link');

            navLinks.forEach(link => {
                const linkPage = link.getAttribute('href');
                if (linkPage === currentPage) {
                    link.classList.add('active');
                }

                // For index.html being the default
                if (currentPage === '' && linkPage === 'index.html') {
                    link.classList.add('active');
                }
            });
        });
        window.scrollTo(0, 0);
    }

    /* EXPOSE SAFE FUNCTIONS */
    window.showResumeGenerator = showResumeGenerator;
    window.generatePortfolio = generatePortfolio;
    window.showPortfolioDownloadModal = showPortfolioDownloadModal;
    window.downloadPortfolioHTML = downloadPortfolioHTML; // <--- YE LINE ADD KARO
    window.removeTag = window.removeTag || function (tag) { }; // Ensure removeTag exists

})();