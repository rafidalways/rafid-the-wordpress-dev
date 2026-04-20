import { db, storage } from "./firebase-config.js";
import { 
    collection, addDoc, getDocs, deleteDoc, doc, setDoc, getDoc, onSnapshot, query, orderBy 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { 
    ref, uploadBytes, getDownloadURL 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// Global showSection for onclick
window.showSection = (sectionId) => {
    document.querySelectorAll('.section').forEach(s => s.classList.add('hidden'));
    const target = document.getElementById(sectionId);
    if(target) target.classList.remove('hidden');
    
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    const activeItem = [...document.querySelectorAll('.nav-item')].find(i => i.getAttribute('onclick') && i.getAttribute('onclick').includes(sectionId));
    if(activeItem) activeItem.classList.add('active');
    
    if(sectionId === 'dashboard') updateStats();
    if(sectionId === 'services') renderServices();
    if(sectionId === 'work') renderWork();
    if(sectionId === 'messages') renderMessages();
    if(sectionId === 'content') loadIdentity();
    if(sectionId === 'socials') loadSocials();
};

window.logout = () => {
    localStorage.removeItem('isAdmin');
    window.location.href = 'login.html';
};

// Image Previews
window.previewImage = (event) => {
    const previewContainer = document.getElementById('image-preview');
    const previewImg = previewContainer.querySelector('img');
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => { previewImg.src = e.target.result; previewContainer.style.display = 'block'; };
        reader.readAsDataURL(file);
    }
};

window.previewAboutImage = (event) => {
    const previewContainer = document.getElementById('about-preview');
    const previewImg = previewContainer.querySelector('img');
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => { previewImg.src = e.target.result; previewContainer.style.display = 'block'; };
        reader.readAsDataURL(file);
    }
};

// Identity & About Management
const identityForm = document.getElementById('identity-form');
if(identityForm) {
    identityForm.onsubmit = async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById('id-submit');
        submitBtn.innerText = "Saving...";
        submitBtn.disabled = true;

        try {
            const snap = await getDoc(doc(db, "settings", "identity"));
            const existingData = snap.exists() ? snap.data() : {};
            let aboutImageUrl = existingData.aboutPhoto || "";

            const file = document.getElementById('about-image').files[0];
            
            // Only attempt Cloudinary if a file is selected AND cloud name is set
            const cloudName = "da7zx7y1x"; // I'll use your detected cloud name or fallback
            const uploadPreset = "portfolio_presets"; 

            if(file && cloudName !== "YOUR_CLOUD_NAME") {
                const formData = new FormData();
                formData.append('file', file);
                formData.append('upload_preset', uploadPreset);

                const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: formData });
                const data = await res.json();
                if(data.secure_url) aboutImageUrl = data.secure_url;
            }

            await setDoc(doc(db, "settings", "identity"), {
                heroBadge: document.getElementById('hero-badge').value,
                heroTitle: document.getElementById('hero-title').value,
                aboutText: document.getElementById('about-text').value,
                skills: document.getElementById('skills-input').value.split(',').map(s => s.trim()).filter(s => s !== ""),
                aboutPhoto: aboutImageUrl,
                projectsCount: document.getElementById('stat-projects-count').value,
                successRate: document.getElementById('stat-success-rate').value
            });

            alert('Identity & About Section Updated Successfully!');
        } catch (err) { 
            console.error("Save Error:", err); 
            alert("Save failed: " + err.message);
        } finally { 
            submitBtn.innerText = "Save Changes"; 
            submitBtn.disabled = false; 
        }
    };
}

async function loadIdentity() {
    const snap = await getDoc(doc(db, "settings", "identity"));
    if(snap.exists()) {
        const data = snap.data();
        document.getElementById('hero-badge').value = data.heroBadge || '';
        document.getElementById('hero-title').value = data.heroTitle || '';
        document.getElementById('about-text').value = data.aboutText || '';
        document.getElementById('skills-input').value = data.skills ? data.skills.join(', ') : '';
        document.getElementById('stat-projects-count').value = data.projectsCount || '50+';
        document.getElementById('stat-success-rate').value = data.successRate || '99%';
        if(data.aboutPhoto) {
            const preview = document.getElementById('about-preview');
            preview.querySelector('img').src = data.aboutPhoto;
            preview.style.display = 'block';
        }
    }
}

// Services
const serviceForm = document.getElementById('service-form');
if(serviceForm) {
    serviceForm.onsubmit = async (e) => {
        e.preventDefault();
        
        const token = await auth.currentUser.getIdToken();
        
        try {
            const response = await fetch('http://localhost:3000/api/services', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    icon: document.getElementById('svc-icon').value,
                    title: document.getElementById('svc-title').value,
                    desc: document.getElementById('svc-desc').value
                })
            });

            if(response.ok) {
                alert("Service Added Successfully!");
                serviceForm.reset();
                renderServices();
            } else {
                throw new Error("Failed to add service");
            }
        } catch (err) {
            console.error(err);
            alert("Error: " + err.message);
        }
    };
}

async function renderServices() {
    const list = document.getElementById('services-list');
    const q = query(collection(db, "services"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    list.innerHTML = snap.docs.map(d => {
        const s = d.data();
        return `
            <div class="list-item">
                <div><strong>${s.title}</strong></div>
                <button class="btn-delete" data-id="${d.id}" data-type="services">Delete</button>
            </div>
        `;
    }).join('');
    attachDeleteListeners();
}

// Work with Image Upload (Cloudinary)
const workForm = document.getElementById('work-form');
if(workForm) {
    workForm.onsubmit = async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById('work-submit');
        const originalText = submitBtn.innerText;
        submitBtn.innerText = "Connecting to Cloudinary...";
        submitBtn.disabled = true;

        try {
            let imageUrl = "";
            const file = document.getElementById('work-image').files[0];
            
            if(file) {
                console.log("Starting Cloudinary upload...");
                submitBtn.innerText = "Uploading Image...";

                // CLOUDINARY CONFIG - Replace these with your own!
                const cloudName = "da7zx7y1x"; 
                const uploadPreset = "portfolio_presets"; 

                const formData = new FormData();
                formData.append('file', file);
                formData.append('upload_preset', uploadPreset);

                const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
                    method: 'POST',
                    body: formData
                });

                const data = await response.json();
                if(data.secure_url) {
                    imageUrl = data.secure_url;
                    console.log("Cloudinary Upload Success:", imageUrl);
                } else {
                    throw new Error(data.error.message || "Cloudinary upload failed");
                }
            }

            submitBtn.innerText = "Saving Data to Firestore...";
            await addDoc(collection(db, "work"), {
                title: document.getElementById('work-title').value,
                cat: document.getElementById('work-cat').value,
                link: document.getElementById('work-link').value,
                bg: imageUrl || document.getElementById('work-bg').value,
                createdAt: Date.now()
            });

            alert("Project added successfully via Cloudinary!");
            workForm.reset();
            document.getElementById('image-preview').style.display = 'none';
            renderWork();
        } catch (err) {
            console.error("Upload Error:", err);
            alert("Upload Failed: " + err.message + "\n\nMake sure your Cloud Name and Unsigned Upload Preset are correct in admin.js.");
        } finally {
            submitBtn.innerText = originalText;
            submitBtn.disabled = false;
        }
    };
}

async function renderWork() {
    const list = document.getElementById('work-list');
    const q = query(collection(db, "work"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    list.innerHTML = snap.docs.map(d => {
        const w = d.data();
        const isUrl = w.bg && w.bg.startsWith('http');
        const thumbStyle = isUrl ? `background: url(${w.bg}) center/cover;` : `background: ${w.bg};`;
        return `
            <div class="list-item">
                <div style="display: flex; align-items: center; gap: 15px;">
                    <div style="width: 50px; height: 50px; border-radius: 8px; ${thumbStyle}"></div>
                    <div><strong>${w.title}</strong></div>
                </div>
                <button class="btn-delete" data-id="${d.id}" data-type="work">Delete</button>
            </div>
        `;
    }).join('');
    attachDeleteListeners();
}

// Messages
// Premium Email Template
const getPremiumTemplate = (name, originalMsg) => {
    return `
        <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #111; border: 1px solid #eee; border-radius: 12px; overflow: hidden;">
            <div style="background-color: #050505; padding: 40px; text-align: center;">
                <h1 style="color: #ffb400; margin: 0; font-size: 24px; letter-spacing: 2px;">RAFID ALOM</h1>
                <p style="color: #888; font-size: 12px; margin-top: 10px; text-transform: uppercase;">WordPress Expert</p>
            </div>
            <div style="padding: 40px; line-height: 1.6;">
                <h2 style="font-size: 20px; color: #111;">Hello ${name},</h2>
                <p>Thank you for reaching out through my portfolio. I've received your message regarding:</p>
                <div style="background: #f9f9f9; border-left: 4px solid #ffb400; padding: 15px 20px; margin: 25px 0; font-style: italic; color: #555;">
                    "${originalMsg}"
                </div>
                <p>I'd love to discuss this project further. Your vision aligns perfectly with my expertise in high-performance WordPress architecture, and I'm confident we can build something exceptional together.</p>
                <p>Are you available for a brief discovery call later this week?</p>
                <div style="margin-top: 40px;">
                    <a href="https://rafidalom.com" style="background: #ffb400; color: #000; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">View My Latest Work</a>
                </div>
            </div>
            <div style="background: #f4f4f4; padding: 30px; text-align: center; color: #888; font-size: 12px;">
                <p>© 2024 Rafid Alom | Specialized WordPress Development</p>
                <p>Built for Speed. Designed for Impact.</p>
            </div>
        </div>
    `;
};

async function renderMessages() {
    const container = document.getElementById('messages-container');
    const q = query(collection(db, "messages"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    
    container.innerHTML = snap.docs.map(d => {
        const m = d.data();
        const safeMsg = m.message.replace(/"/g, '&quot;');
        return `
            <div class="msg-card">
                <div class="msg-header">
                    <strong>${m.name}</strong>
                    <div style="display: flex; gap: 10px;">
                        <span class="msg-email">${m.email}</span>
                        <button onclick="copyPremiumHTML('${m.name}', '${safeMsg}')" class="btn-reply" style="background:#ffb400; color:#000;"><i class="fa-solid fa-wand-magic-sparkles"></i> Copy Premium HTML</button>
                        <a href="https://mail.google.com/mail/?view=cm&fs=1&to=${m.email}&su=Project Inquiry - Rafid Alom&body=Hello ${m.name},%0D%0A%0D%0AThank you for reaching out. I would love to discuss your project further...%0D%0A%0D%0A" target="_blank" class="btn-reply"><i class="fa-solid fa-reply"></i> Gmail</a>
                    </div>
                </div>
                <p style="margin-top:10px;">${m.message}</p>
            </div>
        `;
    }).join('');
}

// Global Copy Function
window.copyPremiumHTML = (name, msg) => {
    const html = getPremiumTemplate(name, msg);
    const type = "text/html";
    const blob = new Blob([html], { type });
    const data = [new ClipboardItem({ [type]: blob })];

    navigator.clipboard.write(data).then(() => {
        alert("Premium HTML Template copied to clipboard! You can now paste it directly into your Gmail compose window.");
    }, (err) => {
        console.error("Could not copy HTML: ", err);
        // Fallback to text
        navigator.clipboard.writeText(html);
        alert("Copied as raw HTML (fallback).");
    });
};

// Socials
const socialsForm = document.getElementById('socials-form');
if(socialsForm) {
    socialsForm.onsubmit = async (e) => {
        e.preventDefault();
        await setDoc(doc(db, "settings", "socials"), {
            linkedin: document.getElementById('social-linkedin').value,
            github: document.getElementById('social-github').value,
            twitter: document.getElementById('social-twitter').value
        });
        alert('Socials Updated!');
    };
}

async function loadSocials() {
    const snap = await getDoc(doc(db, "settings", "socials"));
    if(snap.exists()) {
        const data = snap.data();
        document.getElementById('social-linkedin').value = data.linkedin || '';
        document.getElementById('social-github').value = data.github || '';
        document.getElementById('social-twitter').value = data.twitter || '';
    }
}

// Delete Logic
function attachDeleteListeners() {
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.onclick = async () => {
            const id = btn.getAttribute('data-id');
            const type = btn.getAttribute('data-type');
            if(confirm(`Delete this ${type} item?`)) {
                await deleteDoc(doc(db, type, id));
                if(type === 'services') renderServices();
                if(type === 'work') renderWork();
            }
        };
    });
}

// Stats
async function updateStats() {
    const msgSnap = await getDocs(collection(db, "messages"));
    const workSnap = await getDocs(collection(db, "work"));
    const svcSnap = await getDocs(collection(db, "services"));
    document.getElementById('stat-messages').innerText = msgSnap.size;
    document.getElementById('stat-projects').innerText = workSnap.size;
    document.getElementById('stat-services').innerText = svcSnap.size;
}

window.onload = () => updateStats();
