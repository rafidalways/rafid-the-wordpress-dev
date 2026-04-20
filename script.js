import { db } from "./firebase-config.js";
import { 
    collection, addDoc, getDocs, doc, getDoc, query, orderBy 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Check for local file system (ES Modules block this)
if (window.location.protocol === 'file:') {
    alert("Warning: Firebase and ES Modules require a local server. Please use 'Live Server' in VS Code or similar to view this project properly.");
}

// Dynamic Content Loader
async function renderWebsite() {
    console.log("Initializing Firebase Render...");
    try {
        // Identity & About
        const idSnap = await getDoc(doc(db, "settings", "identity"));
        if(idSnap.exists()) {
            const s = idSnap.data();
            if(document.querySelector('.hero-badge')) document.querySelector('.hero-badge').innerText = s.heroBadge;
            if(document.querySelector('.hero-title')) document.querySelector('.hero-title').innerHTML = s.heroTitle;
            if(document.querySelector('.about-info p')) document.querySelector('.about-info p').innerText = s.aboutText;

            // Render Skills
            const skillsCloud = document.querySelector('.skills-cloud');
            if(skillsCloud && s.skills) {
                skillsCloud.innerHTML = s.skills.map(skill => 
                    `<span class="skill-tag" style="background:var(--glass); display:inline-block; margin-right:8px; margin-bottom:8px; padding:5px 15px; border-radius:20px; font-size:0.8rem; border:1px solid var(--glass-border); color:var(--primary);">${skill}</span>`
                ).join('');
            }

            // Render About Photo
            const aboutVisual = document.querySelector('.about-visual');
            if(aboutVisual && s.aboutPhoto) {
                aboutVisual.innerHTML = `<div class="image-glass" style="background: url(${s.aboutPhoto}) center/cover; border-radius:32px; width:300px; height:400px; border:1px solid var(--glass-border);"></div>`;
            }

            // Render Professional Stats
            const stats = document.querySelectorAll('.stat');
            if(stats.length >= 2) {
                stats[0].querySelector('h3').innerText = s.projectsCount || '50+';
                stats[1].querySelector('h3').innerText = s.successRate || '99%';
            }
            }
 else {
            console.warn("Identity settings not found in Firestore.");
        }

    // Services
    const servicesGrid = document.querySelector('.services-bento');
    if(servicesGrid) {
        const q = query(collection(db, "services"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        servicesGrid.innerHTML = snap.docs.map(d => {
            const s = d.data();
            return `
                <div class="glass-card bento-item reveal" style="--glow: #ffb400;">
                    <i class="${s.icon}"></i>
                    <h3>${s.title}</h3>
                    <p>${s.desc}</p>
                </div>
            `;
        }).join('');
    }

    // Work
    const workGrid = document.querySelector('.work-grid');
    if(workGrid) {
        const q = query(collection(db, "work"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        workGrid.innerHTML = snap.docs.map(d => {
            const w = d.data();
            const isUrl = w.bg && w.bg.startsWith('http');
            const bgStyle = isUrl ? `url(${w.bg})` : w.bg;
            return `
                <div class="glass-card work-item reveal">
                    <div class="work-img" style="background: ${isUrl ? 'center / cover' : ''}; background-image: ${isUrl ? bgStyle : ''}; background: ${!isUrl ? bgStyle : ''}">
                        <div class="work-overlay">
                            <a href="${w.link}" target="_blank" class="btn-live">View Live <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
                        </div>
                    </div>
                    <div class="work-details">
                        <div class="work-info-text">
                            <h3>${w.title}</h3>
                            <p>${w.cat}</p>
                        </div>
                        <a href="${w.link}" target="_blank" class="btn-live-mobile">Live Demo</a>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Socials
    const socSnap = await getDoc(doc(db, "settings", "socials"));
    if(socSnap.exists()) {
        const s = socSnap.data();
        
        // Target the social column in the multi-column footer
        const socialLinks = document.querySelectorAll('.footer-col h4');
        socialLinks.forEach(header => {
            if(header.innerText.toLowerCase() === 'social') {
                const list = header.nextElementSibling;
                if(list) {
                    list.innerHTML = `
                        <li><a href="${s.linkedin || '#'}" target="_blank">LinkedIn</a></li>
                        <li><a href="${s.github || '#'}" target="_blank">GitHub</a></li>
                        <li><a href="${s.twitter || '#'}" target="_blank">Twitter</a></li>
                    `;
                }
            }
        });
    }

    // Trigger reveal for new items
    document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));
    console.log("Website rendered successfully.");
    
    // Initialize GSAP after content is in the DOM
    setTimeout(initGSAP, 100); 

    } catch (error) {
        console.error("Firebase Render Error:", error);
        if (error.code === 'permission-denied' || error.message.includes('offline')) {
            document.body.innerHTML += `
                <div style="position:fixed; top:50%; left:50%; transform:translate(-50%,-50%); background:rgba(255,0,0,0.1); border:1px solid red; padding:40px; border-radius:20px; text-align:center; backdrop-filter:blur(10px); z-index:9999;">
                    <h2 style="color:#ffb400">Firebase Setup Required</h2>
                    <p>It looks like your Firestore database isn't fully enabled yet.</p>
                    <ol style="text-align:left; color:white; margin:20px 0;">
                        <li>Go to Firebase Console</li>
                        <li>Click <b>Cloud Firestore</b> > <b>Create Database</b></li>
                        <li>Choose <b>Start in Test Mode</b></li>
                    </ol>
                    <button onclick="location.reload()" style="background:#ffb400; border:none; padding:10px 20px; border-radius:10px; cursor:pointer; font-weight:bold;">I've done this, refresh!</button>
                </div>
            `;
        }
    }
}

// Global revealObserver
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("active");
        }
    });
}, { threshold: 0.1 });

// Mouse Glow
const mouseGlow = document.querySelector(".mouse-glow");
window.addEventListener("mousemove", (e) => {
    mouseGlow.animate({
        left: `${e.clientX}px`,
        top: `${e.clientY}px`
    }, { duration: 800, fill: "forwards" });
});

// Form Submission
const contactForm = document.querySelector(".contact-form");
if (contactForm) {
    contactForm.onsubmit = async (e) => {
        e.preventDefault();
        try {
            await addDoc(collection(db, "messages"), {
                name: contactForm.querySelector('input[type="text"]').value,
                email: contactForm.querySelector('input[type="email"]').value,
                message: contactForm.querySelector('textarea').value,
                createdAt: Date.now()
            });
            const btn = contactForm.querySelector("button");
            btn.innerText = "Sent Successfully!";
            contactForm.reset();
            setTimeout(() => btn.innerText = "Send Message", 3000);
        } catch (err) { console.error(err); }
    };
}

// Sticky Nav
const navPill = document.querySelector(".nav-pill");
window.addEventListener("scroll", () => {
    if (window.scrollY > 100) {
        navPill.style.background = "rgba(5, 5, 16, 0.8)";
        navPill.style.padding = "8px 25px";
    } else {
        navPill.style.background = "rgba(255, 255, 255, 0.03)";
        navPill.style.padding = "10px 30px";
    }
});

// Mobile Menu Interactivity
const mobileToggle = document.querySelector(".mobile-toggle");
const navLinksContainer = document.querySelector(".nav-links");
const navLinks = document.querySelectorAll(".nav-links a");

if(mobileToggle) {
    mobileToggle.addEventListener("click", () => {
        navLinksContainer.classList.toggle("active");
        const icon = mobileToggle.querySelector("i");
        icon.classList.toggle("fa-bars-staggered");
        icon.classList.toggle("fa-xmark");
    });
}

// Close menu when clicking a link
navLinks.forEach(link => {
    link.addEventListener("click", () => {
        navLinksContainer.classList.remove("active");
        if(mobileToggle) {
            const icon = mobileToggle.querySelector("i");
            icon.classList.add("fa-bars-staggered");
            icon.classList.remove("fa-xmark");
        }
    });
});

// GSAP Animations
function initGSAP() {
    console.log("GSAP: Initializing animations...");
    if (typeof gsap === 'undefined') {
        console.warn("GSAP not loaded. Skipping animations.");
        return;
    }
    
    gsap.registerPlugin(ScrollTrigger);

    const mainTl = gsap.timeline({ paused: true });
    
    // Preloader Dismissal
    mainTl.to(".preloader", { yPercent: -100, duration: 1.2, ease: "power4.inOut" })
          .set(".preloader", { display: "none" });

    // Hero Entrance
    const heroTl = gsap.timeline();
    heroTl.fromTo(".hero-badge", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" })
          .fromTo(".hero-title", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "power4.out" }, "-=0.4")
          .fromTo(".hero-subtitle", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" }, "-=0.6")
          .fromTo(".hero-actions", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" }, "-=0.6")
          .fromTo(".nav-pill", { y: -50, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "back.out(1.7)" }, "-=1");

    mainTl.add(heroTl, "-=0.5");

    const preloaderOverlay = document.getElementById("preloader-overlay");

    // Automatic start
    gsap.to(".preloader-progress", { 
        width: "100%", 
        duration: 2, 
        ease: "power1.inOut",
        onComplete: () => {
            mainTl.play();
        }
    });

    // Magnetic Button Effect
    const btnPrimary = document.querySelector(".btn-primary");
    if(btnPrimary) {
        btnPrimary.addEventListener("mousemove", (e) => {
            const rect = btnPrimary.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            gsap.to(btnPrimary, { x: x * 0.3, y: y * 0.3, duration: 0.3, ease: "power2.out" });
        });
        btnPrimary.addEventListener("mouseleave", () => {
            gsap.to(btnPrimary, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1, 0.3)" });
        });
    }

    // Scroll Reveal for Glass Cards
    const glassCards = document.querySelectorAll(".glass-card");
    glassCards.forEach(card => {
        gsap.fromTo(card, 
            { y: 50, opacity: 0 },
            {
                scrollTrigger: {
                    trigger: card,
                    start: "top 85%",
                    toggleActions: "play none none reverse"
                },
                y: 0,
                opacity: 1,
                duration: 1,
                ease: "power3.out"
            }
        );
    });

    console.log("GSAP: Animations initialized.");
}

// Init
window.onload = () => {
    renderWebsite();
};
