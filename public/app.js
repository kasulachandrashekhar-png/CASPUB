// ============================================================
// GLOBAL VARIABLES (MULTI-YEAR SUPPORT)
// ============================================================
let currentUser = null;
let impersonating = false;
let originalAdmin = null;
let currentSubjectComps = [];
let currentSubGrade = '4';
let CURRENT_CURRICULUM_VERSION = 'v5.0';

let currentAcademicYear = '२०८३';
let availableYearsList = ['२०८३'];

// Encoded Developer Credit & Support (सुरक्षित राख्नका लागि)
const _dc = () => atob('Q2hhbmRyYSBTaGVraGFyIEthc3VsYQ=='); // Chandra Shekhar Kasula
const _sp = () => atob('OTc3OTcwNTA1ODg4NQ==');                 // 9779705058885

function injectCredits() {
    const devName = _dc();
    const loginCredit = document.getElementById('login-dev-credit');
    if (loginCredit) {
        loginCredit.innerHTML = `Developed by: <span>${devName}</span>`;
    }
    const appFooter = document.getElementById('app-dev-footer');
    if (appFooter) {
        appFooter.innerHTML = `Developed by: <b>${devName}</b> | विद्यार्थी मूल्याङ्कन प्रणाली (Open-Source)`;
    }
}

function genId() {
    return '_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 3000);
}

function matchYear(item) {
    const itemYear = item.year || '२०८३';
    return itemYear === currentAcademicYear;
}

// Support Button JavaScript
async function openSupport(e) {
    e.preventDefault();
    if (currentUser && currentUser.role === 'admin') {
        try {
            const settings = await dbOp('readonly', 'settings', 'getAll');
            const phoneSetting = settings.find(s => s.key === 'supportPhone');
            const phone = (phoneSetting && phoneSetting.value) ? phoneSetting.value : _sp();
            window.open("https://wa.me/" + phone + "?text=Hello,%20I%20need%20support%20for%20CAS%20System", "_blank");
        } catch (err) {
            window.open("https://wa.me/" + _sp() + "?text=Hello,%20I%20need%20support%20for%20CAS%20System", "_blank");
        }
    } else {
        alert("तपाईंलाई यो सुविधा प्रयोग गर्ने अनुमति छैन।");
    }
}


// ============================================================
// DATA OPERATIONS
// ============================================================
const dbOp = async (mode, store, op, data = null) => {
    while (!window.firebaseReady) await new Promise(r => setTimeout(r, 50));
    if (mode === 'readwrite') await new Promise(r => setTimeout(r, 25));

    const { collection, doc, getDocs, setDoc, deleteDoc, query, where, getDoc } = window.fs;
    const db = window.firestoreDB;

    try {
        if (mode === 'readonly' && op === 'getAll') {
            const snap = await getDocs(collection(db, store));
            return snap.docs.map(d => ({ id: d.id, ...d.data() }));
        }
        if (mode === 'readonly' && op === 'get') {
            const snap = await getDoc(doc(db, store, data));
            return snap.exists() ? { id: snap.id, ...snap.data() } : null;
        }
        if (mode === 'readonly' && op === 'indexGetAll') {
            const q = query(collection(db, store), where(data.indexName, '==', data.value));
            const snap = await getDocs(q);
            return snap.docs.map(d => ({ id: d.id, ...d.data() }));
        }
        if (mode === 'readwrite' && (op === 'add' || op === 'put')) {
            if (!data.id) data.id = genId();
            await setDoc(doc(db, store, data.id), data);
            return data;
        }
        if (mode === 'readwrite' && op === 'delete') {
            await deleteDoc(doc(db, store, data));
            return true;
        }
        if (mode === 'readwrite' && op === 'clear') {
            const snap = await getDocs(collection(db, store));
            for (const d of snap.docs) await deleteDoc(doc(db, store, d.id));
            return true;
        }
    } catch (err) {
        console.error('Firestore error:', err);
        showToast('डाटाबेस त्रुटि: ' + (err.message || 'Permission denied'), 'error');
        throw err;
    }
};

// ============================================================
// AD → BS DATE CONVERTER (Offline)
// ============================================================
const BS_CALENDAR = {
    2080: [31,32,31,32,31,30,30,30,29,30,29,31], 2081: [31,31,32,31,31,31,30,29,30,29,30,30],
    2082: [31,31,32,31,31,31,30,29,30,29,30,30], 2083: [31,31,32,31,31,31,30,29,30,29,30,30],
    2084: [31,32,31,32,31,30,30,30,29,30,29,31], 2085: [31,31,32,31,31,31,30,29,30,29,30,30],
    2086: [31,32,31,32,31,30,30,30,29,30,29,31], 2087: [31,32,31,32,31,30,30,30,29,30,29,31],
    2088: [31,31,32,31,31,31,30,29,30,29,30,30], 2089: [31,32,31,32,31,30,30,30,29,30,29,31],
    2090: [31,32,31,32,31,30,30,30,29,30,29,31]
};
const BS_EPOCH = new Date(2024, 3, 14);

function adToBS(adDate) {
    const ad = adDate ? new Date(adDate) : new Date();
    ad.setHours(0, 0, 0, 0);
    const daysDiff = Math.floor((ad - BS_EPOCH) / (1000 * 60 * 60 * 24));
    let year = 2081, month = 0, day = 1;
    let remaining = daysDiff;
    if (remaining >= 0) {
        while (true) {
            const monthDays = BS_CALENDAR[year]?.[month] || 30;
            if (remaining < monthDays) { day = remaining + 1; break; }
            remaining -= monthDays; month++;
            if (month > 11) { month = 0; year++; }
            if (year > 2090) break;
        }
    } else {
        remaining = -daysDiff;
        while (remaining > 0) {
            month--;
            if (month < 0) { month = 11; year--; }
            const monthDays = BS_CALENDAR[year]?.[month] || 30;
            if (remaining <= monthDays) { day = monthDays - remaining + 1; break; }
            remaining -= monthDays;
            if (year < 2080) break;
        }
    }
    return { year, month: month + 1, day, formatted: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
}

// ============================================================
// SEED CURRICULUM
// ============================================================
const makeSafeId = (text) => text.replace(/[()\/\s+]/g, '_');

async function seedCurriculum() {
    const settings = await dbOp('readonly', 'settings', 'getAll');
    const versionSetting = settings.find(s => s.key === 'curriculumVersion');
    if (versionSetting && versionSetting.value === CURRENT_CURRICULUM_VERSION) return;

    document.getElementById('seed-overlay').classList.add('active');
    const oldSubs = await dbOp('readonly', 'subjects', 'getAll');
    const oldComps = await dbOp('readonly', 'competencies', 'getAll');

    for (const s of oldSubs) await dbOp('readwrite', 'subjects', 'delete', s.id);
    for (const c of oldComps) await dbOp('readwrite', 'competencies', 'delete', c.id);

    if (settings.length === 0) {
        await dbOp('readwrite', 'settings', 'put', { id: 'setting_schoolName', key: 'schoolName', value: 'श्री नमूना विद्यालय' });
        await dbOp('readwrite', 'settings', 'put', { id: 'setting_availableYears', key: 'availableYears', value: '२०८३' });
        await dbOp('readwrite', 'settings', 'put', { id: 'setting_address', key: 'address', value: 'नेपाल' });
        await dbOp('readwrite', 'settings', 'put', { id: 'setting_supportPhone', key: 'supportPhone', value: _sp() });
    }

    for (const grade in FULL_CURRICULUM) {
        for (const subName in FULL_CURRICULUM[grade]) {
            const safeSubName = makeSafeId(subName);
            const subId = 'sub_g' + grade + '_' + safeSubName;
            await dbOp('readwrite', 'subjects', 'put', { id: subId, grade, name: subName });

            for (const theme in FULL_CURRICULUM[grade][subName]) {
                const compList = FULL_CURRICULUM[grade][subName][theme];
                let cIndex = 1;
                const safeTheme = makeSafeId(theme);
                for (const desc of compList) {
                    const compId = subId + '_t_' + safeTheme + '_c' + cIndex;
                    await dbOp('readwrite', 'competencies', 'put', { id: compId, subjectId: subId, theme, description: desc });
                    cIndex++;
                }
            }
        }
    }
    await dbOp('readwrite', 'settings', 'put', { id: 'setting_cv', key: 'curriculumVersion', value: CURRENT_CURRICULUM_VERSION });
    document.getElementById('seed-overlay').classList.remove('active');
}

// ============================================================
// GOOGLE AUTHENTICATION & WHITELIST (OPEN-SOURCE BOOTSTRAP)
// ============================================================
document.getElementById('google-login-btn').addEventListener('click', async () => {
    const errDiv = document.getElementById('login-error');
    errDiv.classList.remove('show');
    try {
        const result = await window.signInWithPopup(window.firebaseAuth, window.googleProvider);
        const userEmail = result.user.email;
        const users = await dbOp('readonly', 'users', 'getAll');

        // Bootstrap Logic: खाली डाटाबेसमा पहिलो लगइन गर्ने स्वतः Admin बन्ने
        if (users.length === 0) {
            const newAdmin = {
                id: genId(),
                fullname: result.user.displayName || 'School Admin',
                email: userEmail,
                role: 'admin',
                isPrimaryAdmin: true,
                subjects: [],
                access: {},
                createdAt: Date.now()
            };
            await dbOp('readwrite', 'users', 'put', newAdmin);
            currentUser = newAdmin;
            sessionStorage.setItem('currentUserId', newAdmin.id);
            await enterApp();
            return;
        }

        // Whitelist Check
        const existingUser = users.find(u => u.email === userEmail);
        if (existingUser) {
            currentUser = existingUser;
            sessionStorage.setItem('currentUserId', existingUser.id);
            await enterApp();
        } else {
            await window.signOut(window.firebaseAuth);
            errDiv.textContent = '❌ तपाईंको इमेल यो प्रणालीमा दर्ता छैन। कृपया विद्यालयको एडमिनलाई सम्पर्क गर्नुहोस्।';
            errDiv.classList.add('show');
        }
    } catch (err) {
        console.error(err);
        errDiv.textContent = '❌ लगइन असफल: ' + err.message;
        errDiv.classList.add('show');
    }
});

async function logout(e) {
    if (e) e.preventDefault();
    if (!confirm('लगआउट गर्न पक्का हो?')) return;
    await window.signOut(window.firebaseAuth);
    currentUser = null;
    sessionStorage.removeItem('currentUserId');
    document.getElementById('app-container').classList.remove('active');
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('login-error').classList.remove('show');
}

function hasAccessToSubject(subjectId, grade) {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') return true;
    if (!currentUser.subjects || currentUser.subjects.length === 0) return false;
    return currentUser.subjects.some(s => s.grade === grade && s.subjectId === subjectId);
}
function getAllowedGrades() {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return ['1','2','3','4','5'];
    const grades = new Set();
    (currentUser.subjects || []).forEach(s => grades.add(s.grade));
    return Array.from(grades).sort();
}
function getAllowedSubjectsForGrade(grade) {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return null;
    return (currentUser.subjects || []).filter(s => s.grade === grade).map(s => s.subjectId);
}
function hasAccessTo(section) {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') return true;
    const access = currentUser.access || {};
    if (section === 'dashboard' || section === 'assessment') return access[section] !== false;
    return access[section] === true;
}

async function enterApp() {
    if (!currentUser) return;
    impersonating = false; originalAdmin = null;
    document.getElementById('impersonate-banner').classList.remove('active');
    document.body.classList.remove('impersonating');
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-container').classList.add('active');
    document.getElementById('sb-user-name').textContent = currentUser.fullname;
    document.getElementById('sb-user-role').textContent = currentUser.role === 'admin' ? '👑 Admin' : '👨‍🏫 Teacher';

    document.getElementById('admin-whatsapp-btn').style.display = currentUser.role === 'admin' ? 'flex' : 'none';

    document.querySelectorAll('.nav-link').forEach(el => {
        const target = el.getAttribute('data-target');
        if (currentUser.role === 'admin') {
            el.style.display = 'block';
        } else {
            if (target === 'users' || target === 'settings' || target === 'data-sync' || target === 'teacher-view') {
                el.style.display = 'none';
            } else if (target === 'dashboard' || target === 'assessment' || target === 'profile' || target === 'messages') {
                el.style.display = 'block';
            } else {
                el.style.display = hasAccessTo(target) ? 'block' : 'none';
            }
        }
    });

    document.querySelectorAll('.admin-only').forEach(el => {
        el.style.display = currentUser.role === 'admin' ? 'block' : 'none';
    });

    document.getElementById('welcome-message').innerHTML = `स्वागत छ, <b>${currentUser.fullname}</b>!`;

    try {
        await seedCurriculum();
        await loadSettings();
        await renderDashboard();
    } catch (err) {
        console.error('❌ Error:', err);
    }

    const lastView = sessionStorage.getItem('lastView') || 'dashboard';
    try { await navigateTo(lastView); } catch (err) { await navigateTo('dashboard'); }
}

// ============================================================
// SETTINGS & SESSION MANAGEMENT
// ============================================================
async function loadSettings() {
    const settings = await dbOp('readonly', 'settings', 'getAll');
    const obj = {}; settings.forEach(s => obj[s.key] = s.value);

    if (obj.schoolName) {
        document.getElementById('set-school-name').value = obj.schoolName;
        document.getElementById('header-school-name').textContent = obj.schoolName;
    }
    if (obj.address) document.getElementById('set-address').value = obj.address;
    if (obj.hmName) document.getElementById('set-hm-name').value = obj.hmName;

    if (obj.availableYears) { availableYearsList = obj.availableYears.split(',').map(y => y.trim()); }
    else { availableYearsList = ['२०८३']; }

    renderAvailableYears();
    updateHeaderDropdown();

    const savedYear = sessionStorage.getItem('currentAcademicYear');
    if (savedYear && availableYearsList.includes(savedYear)) { currentAcademicYear = savedYear; }
    else { currentAcademicYear = availableYearsList[availableYearsList.length - 1]; }
    document.getElementById('header-year-select').value = currentAcademicYear;
}

function renderAvailableYears() {
    const container = document.getElementById('available-years-display');
    container.innerHTML = availableYearsList.map(y => `<span class="year-tag">${y}</span>`).join('');
}

function updateHeaderDropdown() {
    const yearSelect = document.getElementById('header-year-select');
    yearSelect.innerHTML = availableYearsList.map(y => `<option value="${y}">${y}</option>`).join('');
}

async function addNewYear() {
    const input = document.getElementById('new-year-input');
    const newYear = input.value.trim();
    if (!newYear) { showToast("कृपया नयाँ वर्ष टाइप गर्नुहोस्।", "warning"); return; }
    if (availableYearsList.includes(newYear)) { showToast("यो वर्ष पहिले नै थपिएको छ।", "warning"); return; }

    availableYearsList.push(newYear);
    const newYearsString = availableYearsList.join(',');

    const existing = await dbOp('readonly', 'settings', 'getAll');
    const matches = existing.filter(s => s.key === 'availableYears');
    if (matches.length > 0) {
        await dbOp('readwrite', 'settings', 'put', { id: matches[0].id, key: 'availableYears', value: newYearsString });
    } else {
        await dbOp('readwrite', 'settings', 'put', { id: 'setting_availableYears', key: 'availableYears', value: newYearsString });
    }

    input.value = '';
    renderAvailableYears();
    updateHeaderDropdown();
    showToast(`सत्र ${newYear} सफलतापूर्वक थपियो।`, "success");
}

document.getElementById('header-year-select').addEventListener('change', async (e) => {
    currentAcademicYear = e.target.value; sessionStorage.setItem('currentAcademicYear', currentAcademicYear);
    showToast(`शैक्षिक सत्र ${currentAcademicYear} लागू भयो`, 'info');
    const activeSection = document.querySelector('.view-section.active');
    if (activeSection) { await navigateTo(activeSection.id); }
});

document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const keys = ['schoolName', 'address', 'hmName'];
    const values = [
        document.getElementById('set-school-name').value,
        document.getElementById('set-address').value,
        document.getElementById('set-hm-name').value
    ];
    const existing = await dbOp('readonly', 'settings', 'getAll');
    for (let i = 0; i < keys.length; i++) {
        const key = keys[i]; const value = values[i]; const matches = existing.filter(s => s.key === key);
        if (matches.length > 0) {
            await dbOp('readwrite', 'settings', 'put', { id: matches[0].id, key: key, value: value });
            for (let j = 1; j < matches.length; j++) await dbOp('readwrite', 'settings', 'delete', matches[j].id);
        } else { await dbOp('readwrite', 'settings', 'put', { id: 'setting_' + key, key: key, value: value }); }
    }
    showToast('✅ सेटिङ सुरक्षित गरियो'); await loadSettings(); await navigateTo('dashboard');
});

function toggleSidebar() { document.getElementById('sidebar').classList.add('open'); document.getElementById('mobile-overlay').classList.add('active'); }
function closeSidebar() { document.getElementById('sidebar').classList.remove('open'); document.getElementById('mobile-overlay').classList.remove('active'); }

async function navigateTo(viewId) {
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
    const target = document.getElementById(viewId); if (!target) return;
    target.classList.add('active');
    const link = document.querySelector(`.nav-link[data-target="${viewId}"]`);
    if (link) { link.classList.add('active'); document.getElementById('page-title').textContent = link.textContent.trim(); }
    if (window.innerWidth <= 768) closeSidebar(); sessionStorage.setItem('lastView', viewId);

    if (viewId === 'dashboard') await renderDashboard();
    if (viewId === 'students') await renderStudents();
    if (viewId === 'assessment') resetAssessmentForm();
    if (viewId === 'remedial') await renderRemedial();
    if (viewId === 'reports') document.getElementById('rep-grade').dispatchEvent(new Event('change'));
    if (viewId === 'mark-ledger') await renderMarkLedger();
    if (viewId === 'users') await renderUsers();
    if (viewId === 'teacher-view') await renderTeacherView();
    if (viewId === 'subjects') await renderSubjects();
    if (viewId === 'profile') await renderProfile();
    if (viewId === 'messages') await renderMessages();
}

// ============================================================
// TEACHER VIEW & IMPERSONATION
// ============================================================
async function renderTeacherView() {
    const container = document.getElementById('teacher-view-grid'); if (!container) return; container.innerHTML = '<p class="text-center text-muted">लोड हुँदैछ...</p>';
    const users = await dbOp('readonly', 'users', 'getAll'); const teachers = users.filter(u => u.role === 'user');
    if (teachers.length === 0) { container.innerHTML = `<div class="card text-center" style="grid-column:1/-1;"><p style="color:var(--text-muted);margin:0.5rem 0;">कुनै शिक्षक छैन।</p><button class="btn btn-primary" onclick="navigateTo('users')">+ शिक्षक बनाउनुहोस्</button></div>`; return; }
    const searchTerm = document.getElementById('search-teacher')?.value.toLowerCase() || '';
    const filtered = teachers.filter(t => t.fullname.toLowerCase().includes(searchTerm) || t.email.toLowerCase().includes(searchTerm));
    if (filtered.length === 0) { container.innerHTML = `<div class="card text-center" style="grid-column:1/-1;"><p>कुनै शिक्षक भेटिएन।</p></div>`; return; }
    container.innerHTML = '';
    filtered.forEach(t => {
        const subCount = (t.subjects || []).length; const accessCount = Object.values(t.access || {}).filter(v => v === true).length;
        const grades = [...new Set((t.subjects || []).map(s => s.grade))].sort(); const gradeText = grades.length > 0 ? grades.join(', ') : 'कुनै छैन';
        container.innerHTML += `<div class="teacher-card"><div class="avatar">👨‍🏫</div><div class="teacher-name">${t.fullname}</div><div class="teacher-email">${t.email}</div><div class="teacher-meta"><span>📚</span><span>${subCount} विषय</span></div><div class="teacher-meta"><span>🏫</span><span>कक्षा: ${gradeText}</span></div><div class="teacher-meta"><span>🔐</span><span>${accessCount} पहुँच</span></div><button class="btn-impersonate" onclick="startImpersonate('${t.id}')">👁️ यो शिक्षकको view हेर्नुहोस्</button></div>`;
    });
}
async function startImpersonate(userId) {
    if (!currentUser || currentUser.role !== 'admin') return; originalAdmin = { ...currentUser };
    const users = await dbOp('readonly', 'users', 'getAll'); const teacher = users.find(u => u.id === userId); if (!teacher) return;
    currentUser = teacher; impersonating = true;
    document.getElementById('impersonate-banner').classList.add('active'); document.getElementById('imp-teacher-name-full').textContent = teacher.fullname; document.getElementById('imp-teacher-name-short').textContent = teacher.fullname; document.body.classList.add('impersonating'); document.getElementById('sb-user-name').textContent = teacher.fullname; document.getElementById('sb-user-role').textContent = '👨‍🏫 Teacher View';
    document.querySelectorAll('.admin-only').forEach(el => { el.style.display = 'none'; });
    document.querySelectorAll('.nav-link').forEach(el => {
        const target = el.getAttribute('data-target'); if (el.classList.contains('admin-only')) return;
        if (target === 'dashboard' || target === 'assessment' || target === 'profile' || target === 'messages') { el.style.display = 'block'; } else if (target === 'teacher-view') { el.style.display = 'none'; } else { el.style.display = hasAccessTo(target) ? 'block' : 'none'; }
    });
    await renderDashboard(); await navigateTo('dashboard'); showToast(`अब ${teacher.fullname} को view हेर्दै`, 'info');
}
function exitImpersonate() {
    if (!impersonating) return; if (!confirm('Teacher view बन्द गरी Admin मा फर्कनुहोस्?')) return;
    if (originalAdmin) currentUser = originalAdmin; impersonating = false; originalAdmin = null;
    document.getElementById('impersonate-banner').classList.remove('active'); document.body.classList.remove('impersonating'); document.getElementById('sb-user-name').textContent = currentUser.fullname; document.getElementById('sb-user-role').textContent = '👑 Admin';
    document.querySelectorAll('.admin-only').forEach(el => { el.style.display = 'block'; }); document.querySelectorAll('.nav-link').forEach(el => { el.style.display = 'block'; });
    renderDashboard(); navigateTo('dashboard'); showToast('✅ Admin मा फर्कियो', 'success');
}

// ============================================================
// DASHBOARD
// ============================================================
async function renderDashboard() {
    let students = await dbOp('readonly', 'students', 'getAll'); students = students.filter(matchYear);
    const subjects = await dbOp('readonly', 'subjects', 'getAll');
    let assessments = await dbOp('readonly', 'assessments', 'getAll'); assessments = assessments.filter(matchYear);
    let mySubjects = subjects; let myAssessments = assessments;
    if (currentUser.role !== 'admin') { const allowedGrades = getAllowedGrades(); mySubjects = subjects.filter(s => allowedGrades.includes(s.grade) && hasAccessToSubject(s.id, s.grade)); const ids = mySubjects.map(s => s.id); myAssessments = assessments.filter(a => ids.includes(a.subjectId)); }
    document.getElementById('stat-total-students').textContent = students.length; document.getElementById('stat-total-subjects').textContent = mySubjects.length; document.getElementById('stat-assessments').textContent = myAssessments.length; document.getElementById('stat-remedial').textContent = myAssessments.filter(a => a.level == '1' || a.level == '2').length;
    const cc = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }; students.forEach(s => { if (cc[s.grade] !== undefined) cc[s.grade]++; });
    const tbody = document.querySelector('#dash-class-table tbody'); tbody.innerHTML = '';
    for (let i = 1; i <= 5; i++) { tbody.innerHTML += `<tr><td>कक्षा ${i}</td><td>${cc[i]}</td></tr>`; }
}

// ============================================================
// STUDENTS
// ============================================================
function showStudentForm() { const card = document.getElementById('student-form-card'); card.classList.remove('hidden'); document.getElementById('student-form').reset(); document.getElementById('stu-id').value = ''; card.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
function hideStudentForm() { document.getElementById('student-form-card').classList.add('hidden'); }
document.getElementById('student-form').addEventListener('submit', async (e) => {
    e.preventDefault(); const stu = { id: document.getElementById('stu-id').value || genId(), name: document.getElementById('stu-name').value, roll: document.getElementById('stu-roll').value, grade: document.getElementById('stu-grade').value, dob: document.getElementById('stu-dob').value, guardian: document.getElementById('stu-guardian').value, year: currentAcademicYear };
    await dbOp('readwrite', 'students', 'put', stu); showToast('विद्यार्थी सुरक्षित'); hideStudentForm(); renderStudents(); renderDashboard();
});
async function renderStudents() {
    const fg = document.getElementById('filter-stu-grade').value; const search = document.getElementById('search-student').value.toLowerCase();
    let students = await dbOp('readonly', 'students', 'getAll'); students = students.filter(matchYear);
    const allowedGrades = getAllowedGrades(); students = students.filter(s => allowedGrades.includes(s.grade));
    if (fg) students = students.filter(s => s.grade === fg); if (search) students = students.filter(s => s.name.toLowerCase().includes(search));
    students.sort((a, b) => (a.grade - b.grade) || (parseInt(a.roll) - parseInt(b.roll)));
    const tb = document.querySelector('#students-table tbody'); tb.innerHTML = '';
    if (students.length === 0) { tb.innerHTML = '<tr><td colspan="4" class="text-center text-muted">कुनै विद्यार्थी छैन</td></tr>'; return; }
    students.forEach(s => { tb.innerHTML += `<tr><td>${s.roll}</td><td><b>${s.name}</b></td><td>क. ${s.grade}</td><td><button class="btn btn-danger btn-sm" onclick="delStu('${s.id}')">✕</button></td></tr>`; });
}
async function delStu(id) { if (!confirm('हटाउन पक्का हो?')) return; await dbOp('readwrite', 'students', 'delete', id); renderStudents(); renderDashboard(); }
document.getElementById('filter-stu-grade').addEventListener('change', renderStudents); document.getElementById('search-student').addEventListener('input', renderStudents);
function downloadStudentTemplate() { const data = [['Roll', 'Name', 'Grade', 'DOB', 'Guardian'], ['1', 'राम बहादुर थापा', '4', '2072-04-12', 'हरि थापा']]; const ws = XLSX.utils.aoa_to_sheet(data); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Students'); XLSX.writeFile(wb, 'student_template.xlsx'); }
async function exportStudentsToExcel() {
    let students = await dbOp('readonly', 'students', 'getAll'); students = students.filter(matchYear);
    const allowedGrades = getAllowedGrades(); const filtered = students.filter(s => allowedGrades.includes(s.grade));
    if (filtered.length === 0) { showToast('कुनै विद्यार्थी छैन', 'warning'); return; }
    filtered.sort((a, b) => (a.grade - b.grade) || (parseInt(a.roll) - parseInt(b.roll)));
    const data = [['Roll', 'Name', 'Grade', 'DOB', 'Guardian']]; filtered.forEach(s => data.push([s.roll, s.name, s.grade, s.dob || '', s.guardian || '']));
    const ws = XLSX.utils.aoa_to_sheet(data); ws['!cols'] = [{ wch: 8 }, { wch: 25 }, { wch: 8 }, { wch: 15 }, { wch: 20 }]; const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Students');
    XLSX.writeFile(wb, `students_${currentAcademicYear}_${new Date().toISOString().split('T')[0]}.xlsx`); showToast(`${filtered.length} विद्यार्थी निर्यात भयो`);
}
document.getElementById('student-import-file').addEventListener('change', async function (e) {
    const file = e.target.files[0]; if (!file) return;
    try {
        const buf = await file.arrayBuffer(); const wb = XLSX.read(buf); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
        if (rows.length < 2) throw new Error('डाटा भेटिएन');
        const headers = rows[0].map(h => String(h).toLowerCase().replace(/[\s._-]/g, '')); const find = (names) => headers.findIndex(h => names.some(n => h.includes(n)));
        const ri = find(['roll', 'रोल']); const ni = find(['name', 'नाम']); const gi = find(['grade', 'class', 'कक्षा']); const di = find(['dob', 'birth', 'जन्म']); const pai = find(['guardian', 'parent', 'अभिभावक']);
        if (ri < 0 || ni < 0 || gi < 0) throw new Error('Roll, Name, Grade अनिवार्य');
        let count = 0, skip = 0;
        for (let i = 1; i < rows.length; i++) {
            const r = rows[i]; const name = String(r[ni] || '').trim(); const roll = String(r[ri] || '').trim(); let grade = String(r[gi] || '').trim();
            if (!name || !roll || !grade) { skip++; continue; } grade = grade.replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)); if (!['1', '2', '3', '4', '5'].includes(grade)) { skip++; continue; }
            await dbOp('readwrite', 'students', 'put', { id: genId(), name, roll, grade, dob: di >= 0 ? String(r[di] || '').trim() : '', guardian: pai >= 0 ? String(r[pai] || '').trim() : '', year: currentAcademicYear }); count++;
        }
        await renderStudents(); await renderDashboard(); showToast(`${count} विद्यार्थी Import${skip ? `; ${skip} छुटे` : ''}`);
    } catch (err) { showToast('Import असफल: ' + err.message, 'error'); }
    this.value = '';
});

// ============================================================
// ASSESSMENT
// ============================================================
function resetAssessmentForm() {
    const gradeSelect = document.getElementById('ass-grade');
    gradeSelect.innerHTML = '<option value="">-- छान्नुहोस् --</option>';
    const allowedGrades = getAllowedGrades();
    const nepaliG = { '1': '१', '2': '२', '3': '३', '4': '४', '5': '५' };
    allowedGrades.forEach(g => { gradeSelect.innerHTML += `<option value="${g}">${nepaliG[g] || g}</option>`; });
    document.getElementById('ass-student').innerHTML = '<option value="">--</option>';
    document.getElementById('ass-student').disabled = true;
    document.getElementById('ass-subject').innerHTML = '<option value="">--</option>';
    document.getElementById('ass-subject').disabled = true;
    document.getElementById('assessment-entry-area').classList.add('hidden');
}
document.getElementById('ass-grade').addEventListener('change', async (e) => {
    const g = e.target.value; const stSel = document.getElementById('ass-student'); const suSel = document.getElementById('ass-subject');
    stSel.innerHTML = '<option value="">-- विद्यार्थी --</option>'; suSel.innerHTML = '<option value="">-- विषय --</option>';
    if (!g) { stSel.disabled = true; suSel.disabled = true; return; } stSel.disabled = false; suSel.disabled = false;
    const sts = await dbOp('readonly', 'students', 'indexGetAll', { indexName: 'grade', value: g });
    sts.filter(matchYear).sort((a, b) => parseInt(a.roll) - parseInt(b.roll)).forEach(s => stSel.innerHTML += `<option value="${s.id}">रोल ${s.roll}: ${s.name}</option>`);
    let sbs = await dbOp('readonly', 'subjects', 'indexGetAll', { indexName: 'grade', value: g });
    if (currentUser.role !== 'admin') { const allowed = getAllowedSubjectsForGrade(g); if (allowed) sbs = sbs.filter(s => allowed.includes(s.id)); }
    sbs.forEach(s => suSel.innerHTML += `<option value="${s.id}">${s.name}</option>`);
});
document.getElementById('ass-student').addEventListener('change', checkAssReady);
document.getElementById('ass-subject').addEventListener('change', async (e) => {
    checkAssReady(); const sId = e.target.value; const thSel = document.getElementById('ass-theme'); const cpSel = document.getElementById('ass-competency');
    thSel.innerHTML = '<option value="">-- विषयक्षेत्र --</option>'; cpSel.innerHTML = '<option value="">-- पहिला विषयक्षेत्र --</option>'; cpSel.disabled = true;
    if (sId) { currentSubjectComps = await dbOp('readonly', 'competencies', 'indexGetAll', { indexName: 'subjectId', value: sId }); const themes = [...new Set(currentSubjectComps.map(c => c.theme))]; themes.forEach(t => thSel.innerHTML += `<option value="${t}">${t}</option>`); }
});
document.getElementById('ass-theme').addEventListener('change', (e) => {
    const theme = e.target.value; const cpSel = document.getElementById('ass-competency'); cpSel.innerHTML = '<option value="">-- सिकाइ उपलब्धि --</option>';
    if (!theme) { cpSel.disabled = true; return; } cpSel.disabled = false; currentSubjectComps.filter(c => c.theme === theme).forEach(c => cpSel.innerHTML += `<option value="${c.id}">${c.description}</option>`);
});
function checkAssReady() {
    const stu = document.getElementById('ass-student').value; const sub = document.getElementById('ass-subject').value; const area = document.getElementById('assessment-entry-area');
    if (stu && sub) { area.classList.remove('hidden'); document.getElementById('ass-student-name-display').textContent = document.getElementById('ass-student').options[document.getElementById('ass-student').selectedIndex].text; document.getElementById('ass-date').value = adToBS(new Date()).formatted; renderAssHistory(stu, sub); } else { area.classList.add('hidden'); }
}
document.getElementById('assessment-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const rec = { id: genId(), studentId: document.getElementById('ass-student').value, subjectId: document.getElementById('ass-subject').value, competencyId: document.getElementById('ass-competency').value, date: document.getElementById('ass-date').value, period: document.getElementById('ass-period').value, level: document.getElementById('ass-level').value, remarks: document.getElementById('ass-remarks').value, assessedBy: currentUser.id, year: currentAcademicYear };
    await dbOp('readwrite', 'assessments', 'add', rec); showToast('मूल्याङ्कन सुरक्षित'); document.getElementById('ass-remarks').value = ''; renderAssHistory(rec.studentId, rec.subjectId);
});
async function renderAssHistory(stuId, subId) {
    const all = await dbOp('readonly', 'assessments', 'indexGetAll', { indexName: 'studentId', value: stuId });
    const filt = all.filter(a => a.subjectId === subId && matchYear(a)).sort((a, b) => new Date(b.date) - new Date(a.date));
    const tb = document.querySelector('#ass-history-table tbody'); tb.innerHTML = '';
    if (filt.length === 0) { tb.innerHTML = '<tr><td colspan="4" class="text-center text-muted">कुनै रेकर्ड छैन</td></tr>'; return; }
    filt.forEach(r => {
        const comp = currentSubjectComps.find(c => c.id === r.competencyId); let badge = '';
        if (r.level == '4') badge = '<span class="badge badge-success">४-उच्च</span>'; if (r.level == '3') badge = '<span class="badge badge-primary">३-दक्ष</span>'; if (r.level == '2') badge = '<span class="badge badge-warning">२-आधारभूत</span>'; if (r.level == '1') badge = '<span class="badge badge-danger">१-सुधार</span>';
        tb.innerHTML += `<tr><td style="font-size:0.75rem;">${r.date}</td><td style="font-size:0.75rem;"><b>${comp ? comp.theme : '-'}</b><br>${comp ? comp.description.substring(0, 50) + '...' : '-'}</td><td>${badge}</td><td><button class="btn btn-sm" style="color:red;background:none;padding:0.2rem;" onclick="delAss('${r.id}', '${stuId}', '${subId}')">✕</button></td></tr>`;
    });
}
async function delAss(id, stId, suId) { if (!confirm('हटाउन पक्का हो?')) return; await dbOp('readwrite', 'assessments', 'delete', id); renderAssHistory(stId, suId); }

// ============================================================
// REMEDIAL
// ============================================================
async function renderRemedial() {
    const gf = document.getElementById('rem-grade-filter').value;
    let as = await dbOp('readonly', 'assessments', 'getAll'); let students = await dbOp('readonly', 'students', 'getAll');
    as = as.filter(matchYear); students = students.filter(matchYear);
    const subjects = await dbOp('readonly', 'subjects', 'getAll'); const comps = await dbOp('readonly', 'competencies', 'getAll');
    let needsHelp = as.filter(a => a.level === '1' || a.level === '2');
    if (currentUser.role !== 'admin') { const allowed = getAllowedGrades(); needsHelp = needsHelp.filter(a => { const stu = students.find(s => s.id === a.studentId); return stu && allowed.includes(stu.grade); }); }
    const tb = document.querySelector('#remedial-table tbody'); tb.innerHTML = '';
    const latest = {}; needsHelp.forEach(a => { const k = a.studentId + '_' + a.competencyId; if (!latest[k] || new Date(a.date) > new Date(latest[k].date)) latest[k] = a; });
    let count = 0;
    Object.values(latest).forEach(r => {
        const stu = students.find(s => s.id === r.studentId); if (gf && stu && stu.grade !== gf) return;
        const sub = subjects.find(s => s.id === r.subjectId); const comp = comps.find(c => c.id === r.competencyId);
        if (stu && sub && comp) { count++; tb.innerHTML += `<tr><td><b>${stu.name}</b><br><small>क. ${stu.grade}</small></td><td style="font-size:0.75rem;">${sub.name}<br><b>[${comp.theme}]</b></td><td><span class="badge ${r.level == '1' ? 'badge-danger' : 'badge-warning'}">स्तर ${r.level}</span></td></tr>`; }
    });
    if (count === 0) { tb.innerHTML = '<tr><td colspan="3" class="text-center text-muted">कुनै रेकर्ड छैन। 🎉</td></tr>'; }
}
document.getElementById('rem-grade-filter').addEventListener('change', renderRemedial);

// ============================================================
// REPORTS
// ============================================================
document.getElementById('rep-grade').addEventListener('change', async (e) => {
    const g = e.target.value; const sel = document.getElementById('rep-student'); sel.innerHTML = '<option value="">-- छान्नुहोस् --</option>';
    const sts = await dbOp('readonly', 'students', 'indexGetAll', { indexName: 'grade', value: g });
    sts.filter(matchYear).sort((a, b) => parseInt(a.roll) - parseInt(b.roll)).forEach(s => sel.innerHTML += `<option value="${s.id}">रोल ${s.roll}: ${s.name}</option>`);
});
function getGradeDesc(pct) {
    if (pct >= 90) return { grade: 'A+', desc: 'सर्वोत्तम' }; if (pct >= 80) return { grade: 'A', desc: 'अत्युत्तम' }; if (pct >= 70) return { grade: 'B+', desc: 'उत्कृष्ट' }; if (pct >= 60) return { grade: 'B', desc: 'उत्तम' }; if (pct >= 50) return { grade: 'C+', desc: 'सन्तोषजनक' }; if (pct >= 40) return { grade: 'C', desc: 'ग्राह्य' }; if (pct >= 35) return { grade: 'D', desc: 'आधारभूत' }; return { grade: 'NG', desc: 'अवर्गीकृत' };
}
async function generateReport() {
    const g = document.getElementById('rep-grade').value; const sId = document.getElementById('rep-student').value;
    const pa = document.getElementById('print-area'); pa.style.display = 'block';
    if (!sId) { pa.innerHTML = '<p style="color:red;text-align:center;padding:2rem;">कृपया विद्यार्थी छान्नुहोस्</p>'; return; }

    const set = await dbOp('readonly', 'settings', 'getAll'); const sObj = {}; set.forEach(s => sObj[s.key] = s.value);
    const stu = await dbOp('readonly', 'students', 'get', sId);
    let subs = await dbOp('readonly', 'subjects', 'indexGetAll', { indexName: 'grade', value: g });
    const comps = await dbOp('readonly', 'competencies', 'getAll');
    let as = await dbOp('readonly', 'assessments', 'indexGetAll', { indexName: 'studentId', value: sId }); as = as.filter(matchYear);

    if (currentUser.role !== 'admin') { const allowed = getAllowedSubjectsForGrade(g); if (allowed) subs = subs.filter(s => allowed.includes(s.id)); }

    let subHtml = ''; let totalOverallPct = 0, subCount = 0;
    subs.forEach(sub => {
        const sComps = comps.filter(c => c.subjectId === sub.id); if (sComps.length === 0) return;
        let rowHtml = '', totalScore = 0, assCount = 0; const themes = {};
        sComps.forEach(c => { if (!themes[c.theme]) themes[c.theme] = []; themes[c.theme].push(c); });
        let sl = 1;
        for (const th in themes) {
            rowHtml += `<tr><td colspan="3" style="background:#f3f4f6;font-weight:bold;font-size:0.75rem;padding:0.2rem;">विषयक्षेत्र: ${th}</td></tr>`;
            themes[th].forEach(c => {
                const cAss = as.filter(a => a.competencyId === c.id).sort((a, b) => new Date(b.date) - new Date(a.date));
                const lat = cAss[0]; let lvlTxt = '-';
                if (lat) { lvlTxt = lat.level; totalScore += parseInt(lat.level); assCount++; }
                rowHtml += `<tr><td class="text-center" style="font-size:0.7rem;">${sl++}</td><td style="font-size:0.75rem;">${c.description}</td><td class="text-center" style="font-size:0.75rem;"><b>${lvlTxt}</b></td></tr>`;
            });
        }
        let subPct = 0, gradeInfo = { grade: '-', desc: '-' };
        if (assCount > 0) { subPct = (totalScore / (assCount * 4)) * 100; gradeInfo = getGradeDesc(subPct); totalOverallPct += subPct; subCount++; }
        subHtml += `<div style="margin-top:1rem;page-break-inside:avoid;"><div style="display:flex;justify-content:space-between;margin-bottom:0.25rem;flex-wrap:wrap;gap:0.5rem;"><h4 style="margin:0;font-size:0.9rem;">विषय: ${sub.name}</h4><span style="font-size:0.8rem;font-weight:bold;">उपलब्धि: ${subPct.toFixed(2)}% (${gradeInfo.grade})</span></div><table style="width:100%;border-collapse:collapse;font-size:0.7rem;border:1px solid #000;"><thead><tr style="background:#f0f0f0;"><th style="border:1px solid #000;padding:0.25rem;">क्र.स.</th><th style="border:1px solid #000;padding:0.25rem;">सिकाइ उपलब्धि</th><th style="border:1px solid #000;padding:0.25rem;">स्तर</th></tr></thead><tbody>${rowHtml}</tbody></table></div>`;
    });
    let finalStr = '';
    if (subCount > 0) { const fp = totalOverallPct / subCount; const fg = getGradeDesc(fp); finalStr = `<div style="text-align:right;margin-top:1rem;font-size:1rem;"><b>समग्र: ${fp.toFixed(2)}% (${fg.grade} - ${fg.desc})</b></div>`; }
    pa.innerHTML = `<div class="report-header"><h1>${sObj.schoolName || 'विद्यालयको नाम'}</h1><p>${sObj.address || ''}</p><h3 style="margin-top:0.5rem;font-size:1rem;">विद्यार्थी प्रगति विवरण</h3><p>शैक्षिक सत्र: ${currentAcademicYear}</p></div><div style="display:flex;justify-content:space-between;margin-bottom:1rem;padding:0.5rem;border:1px solid #000;font-size:0.85rem;flex-wrap:wrap;gap:0.5rem;"><div><p style="margin:0.15rem 0;"><b>नाम:</b> ${stu.name}</p><p style="margin:0.15rem 0;"><b>कक्षा:</b> ${stu.grade}</p></div><div><p style="margin:0.15rem 0;"><b>रोल:</b> ${stu.roll}</p><p style="margin:0.15rem 0;"><b>जन्ममिति:</b> ${stu.dob || '-'}</p></div></div>${subHtml || '<p>मूल्याङ्कन रेकर्ड छैन।</p>'}${finalStr}<div style="margin-top:1.5rem;font-size:0.7rem;border-top:1px solid #ccc;padding-top:0.5rem;"><b>स्तर व्याख्या:</b> ४=उच्च, ३=दक्ष, २=आधारभूत, १=आधारभूतभन्दा कम</div><div class="signature-area"><div class="sig-line">कक्षा शिक्षक</div><div class="sig-line">प्रधानाध्यापक</div><div class="sig-line">अभिभावक</div></div>`;
}

// ============================================================
// MARK LEDGER
// ============================================================
document.getElementById('ledger-grade').addEventListener('change', renderMarkLedger);
async function renderMarkLedger() {
    const grade = document.getElementById('ledger-grade').value;
    let students = await dbOp('readonly', 'students', 'indexGetAll', { indexName: 'grade', value: grade }); students = students.filter(matchYear);
    const subjects = await dbOp('readonly', 'subjects', 'indexGetAll', { indexName: 'grade', value: grade }); const allComps = await dbOp('readonly', 'competencies', 'getAll');
    let assessments = await dbOp('readonly', 'assessments', 'getAll'); assessments = assessments.filter(matchYear);
    students.sort((a, b) => parseInt(a.roll) - parseInt(b.roll));
    const latest = {}; assessments.forEach(a => { const k = a.studentId + '_' + a.competencyId; if (!latest[k] || new Date(a.date) > new Date(latest[k].date)) latest[k] = a; });
    const subjectInfo = subjects.map(sub => {
        const subComps = allComps.filter(c => c.subjectId === sub.id); const assessedComps = new Set();
        subComps.forEach(c => { students.forEach(stu => { const k = stu.id + '_' + c.id; if (latest[k]) assessedComps.add(c.id); }); });
        return { subject: sub, totalComps: subComps.length, assessedCount: assessedComps.size, fullMarks: assessedComps.size * 4, assessedComps: Array.from(assessedComps) };
    });
    const thead = document.querySelector('#ledger-table thead'); thead.innerHTML = `<tr class="ledger-header"><th>रोल</th><th>विद्यार्थी</th>${subjectInfo.map(si => `<th>${si.subject.name}<br><small>(${si.fullMarks})</small></th>`).join('')}<th>जम्मा</th><th>%</th></tr>`;
    const tbody = document.querySelector('#ledger-table tbody'); tbody.innerHTML = '';
    const totals = subjectInfo.map(() => 0); const maxTotal = subjectInfo.reduce((s, si) => s + si.fullMarks, 0);
    students.forEach(stu => {
        let rowTotal = 0;
        const cells = subjectInfo.map((si, idx) => {
            let obtained = 0; si.assessedComps.forEach(cId => { const k = stu.id + '_' + cId; if (latest[k]) obtained += parseInt(latest[k].level) || 0; });
            rowTotal += obtained; totals[idx] += obtained;
            const pct = si.fullMarks > 0 ? ((obtained / si.fullMarks) * 100).toFixed(0) : 0; return `<td><b>${obtained}</b><br><small>/${si.fullMarks} (${pct}%)</small></td>`;
        }).join('');
        const pct = maxTotal > 0 ? ((rowTotal / maxTotal) * 100).toFixed(1) : 0; const pctClass = pct >= 80 ? 'badge-success' : pct >= 50 ? 'badge-primary' : pct >= 35 ? 'badge-warning' : 'badge-danger';
        tbody.innerHTML += `<tr><td>${stu.roll}</td><td><b>${stu.name}</b></td>${cells}<td class="ledger-total">${rowTotal} / ${maxTotal}</td><td><span class="badge ${pctClass}">${pct}%</span></td></tr>`;
    });
    const summary = document.getElementById('ledger-summary'); summary.classList.remove('hidden');
    summary.innerHTML = `<h3 class="card-title">📊 सारांश (Class ${grade})</h3><div class="table-container"><table><thead><tr><th>विषय</th><th>जम्मा सिकाइ</th><th>मूल्याङ्कित</th><th>पूर्णाङ्क</th><th>कक्षा औसत</th></tr></thead><tbody>${subjectInfo.map((si, idx) => {
        const avg = students.length > 0 ? (totals[idx] / students.length).toFixed(1) : 0; const avgPct = si.fullMarks > 0 ? ((avg / si.fullMarks) * 100).toFixed(1) : 0;
        return `<tr><td><b>${si.subject.name}</b></td><td>${si.totalComps}</td><td>${si.assessedCount}</td><td><b>${si.fullMarks}</b> <small>(${si.assessedCount}×4)</small></td><td>${avg} (${avgPct}%)</td></tr>`;
    }).join('')}</tbody></table></div>`;
}
async function exportLedgerToExcel() {
    const grade = document.getElementById('ledger-grade').value;
    let students = await dbOp('readonly', 'students', 'indexGetAll', { indexName: 'grade', value: grade }); students = students.filter(matchYear);
    const subjects = await dbOp('readonly', 'subjects', 'indexGetAll', { indexName: 'grade', value: grade }); const allComps = await dbOp('readonly', 'competencies', 'getAll');
    let assessments = await dbOp('readonly', 'assessments', 'getAll'); assessments = assessments.filter(matchYear);
    students.sort((a, b) => parseInt(a.roll) - parseInt(b.roll));
    const latest = {}; assessments.forEach(a => { const k = a.studentId + '_' + a.competencyId; if (!latest[k] || new Date(a.date) > new Date(latest[k].date)) latest[k] = a; });
    const subjectInfo = subjects.map(sub => {
        const subComps = allComps.filter(c => c.subjectId === sub.id); const assessedComps = new Set();
        subComps.forEach(c => { students.forEach(stu => { const k = stu.id + '_' + c.id; if (latest[k]) assessedComps.add(c.id); }); });
        return { subject: sub, fullMarks: assessedComps.size * 4, assessedComps: Array.from(assessedComps) };
    });
    const header = ['Roll', 'Name']; subjectInfo.forEach(si => header.push(`${si.subject.name} (${si.fullMarks})`)); header.push('Total', 'Percentage', 'Grade');
    const maxTotal = subjectInfo.reduce((s, si) => s + si.fullMarks, 0); const data = [header];
    students.forEach(stu => {
        const row = [stu.roll, stu.name]; let rowTotal = 0;
        subjectInfo.forEach(si => { let obtained = 0; si.assessedComps.forEach(cId => { const k = stu.id + '_' + cId; if (latest[k]) obtained += parseInt(latest[k].level) || 0; }); rowTotal += obtained; row.push(obtained); });
        const pct = maxTotal > 0 ? (rowTotal / maxTotal) * 100 : 0; row.push(rowTotal, pct.toFixed(1) + '%', getGradeDesc(pct).grade); data.push(row);
    });
    const ws = XLSX.utils.aoa_to_sheet(data); ws['!cols'] = [{ wch: 8 }, { wch: 25 }, ...subjectInfo.map(() => ({ wch: 14 })), { wch: 12 }, { wch: 12 }, { wch: 8 }];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, `Ledger_Grade${grade}`);
    XLSX.writeFile(wb, `mark_ledger_${currentAcademicYear}_grade${grade}_${new Date().toISOString().split('T')[0]}.xlsx`); showToast('📊 Mark Ledger निर्यात भयो');
}

// ============================================================
// USERS
// ============================================================
function showUserForm() {
    const card = document.getElementById('user-form-card'); card.classList.remove('hidden'); document.getElementById('user-form').reset();
    document.getElementById('usr-id').value = ''; document.getElementById('user-form-title').textContent = 'नयाँ प्रयोगकर्ता';
    document.getElementById('usr-email').disabled = false;
    document.getElementById('usr-role').disabled = false;
    document.getElementById('acc-dashboard').checked = true; document.getElementById('acc-students').checked = false; document.getElementById('acc-assessment').checked = true; document.getElementById('acc-remedial').checked = false; document.getElementById('acc-reports').checked = false; document.getElementById('acc-mark-ledger').checked = false; document.getElementById('acc-subjects').checked = false;
    renderSubjectAssignment({}); card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function hideUserForm() { document.getElementById('user-form-card').classList.add('hidden'); }
async function renderSubjectAssignment(selected) {
    const container = document.getElementById('subject-assignment-container'); container.innerHTML = '';
    for (let grade = 1; grade <= 5; grade++) {
        const subs = await dbOp('readonly', 'subjects', 'indexGetAll', { indexName: 'grade', value: String(grade) }); if (subs.length === 0) continue;
        const gradeDiv = document.createElement('div'); gradeDiv.style.marginBottom = '0.75rem';
        gradeDiv.innerHTML = `<div style="font-weight:600;font-size:0.85rem;margin-bottom:0.35rem;padding:0.35rem 0.5rem;background:#eff6ff;border-radius:4px;">कक्षा ${grade}</div><div class="checkbox-group" data-grade="${grade}">${subs.map(sub => { const checked = (selected[grade] || []).includes(sub.id) ? 'checked' : ''; return `<label class="checkbox-item ${checked ? 'checked' : ''}"><input type="checkbox" value="${sub.id}" data-grade="${grade}" data-subname="${sub.name}" ${checked}><span>${sub.name}</span></label>`; }).join('')}</div>`;
        container.appendChild(gradeDiv);
    }
    container.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.addEventListener('change', function () { this.parentElement.classList.toggle('checked', this.checked); }); });
}
document.getElementById('user-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('usr-id').value || genId();
    let email = document.getElementById('usr-email').value.trim();
    let role = document.getElementById('usr-role').value;

    const allUsers = await dbOp('readonly', 'users', 'getAll');
    const existing = allUsers.find(u => u.id === id);

    // Primary Admin Lock
    if (existing && existing.isPrimaryAdmin) {
        email = existing.email;
        role = 'admin';
    }

    const dup = allUsers.find(u => u.email === email && u.id !== id);
    if (dup) { showToast('यो email पहिले नै प्रयोग भएको छ', 'error'); return; }

    const subjects = []; document.querySelectorAll('#subject-assignment-container input[type="checkbox"]:checked').forEach(cb => { subjects.push({ grade: cb.dataset.grade, subjectId: cb.value, subjectName: cb.dataset.subname }); });
    const access = { dashboard: document.getElementById('acc-dashboard').checked, students: document.getElementById('acc-students').checked, assessment: document.getElementById('acc-assessment').checked, remedial: document.getElementById('acc-remedial').checked, reports: document.getElementById('acc-reports').checked, 'mark-ledger': document.getElementById('acc-mark-ledger').checked, subjects: document.getElementById('acc-subjects').checked };
    const user = { id, fullname: document.getElementById('usr-fullname').value.trim(), email, role, isPrimaryAdmin: existing ? !!existing.isPrimaryAdmin : false, subjects, access, createdAt: existing ? existing.createdAt : Date.now() };

    await dbOp('readwrite', 'users', 'put', user); showToast('प्रयोगकर्ता सुरक्षित'); hideUserForm(); renderUsers();
});
async function renderUsers() {
    const users = await dbOp('readonly', 'users', 'getAll');
    const tb = document.querySelector('#users-table tbody'); tb.innerHTML = '';
    users.forEach(u => {
        const roleBadge = u.role === 'admin' ? '<span class="badge badge-warning">👑 Admin</span>' : '<span class="badge badge-success">👨‍🏫 User</span>';
        const subCount = (u.subjects || []).length; const subInfo = subCount === 0 ? '<span class="text-muted">सबै</span>' : `${subCount} विषय`;
        let accessInfo = '<span class="text-muted">सबै</span>';
        if (u.role !== 'admin') { const acc = u.access || {}; const items = []; if (acc.students) items.push('विद्यार्थी'); if (acc.remedial) items.push('थप सहयोग'); if (acc.reports) items.push('प्रतिवेदन'); if (acc['mark-ledger']) items.push('लेजर'); if (acc.subjects) items.push('विषय'); accessInfo = items.length > 0 ? `<span style="font-size:0.7rem;">${items.join(', ')}</span>` : '<span class="text-muted" style="font-size:0.75rem;">मूल्याङ्कन मात्र</span>'; }
        tb.innerHTML += `<tr><td><b>${u.fullname}</b></td><td style="font-size:0.8rem;">${u.email}</td><td>${roleBadge}</td><td style="font-size:0.75rem;">${subInfo}</td><td style="font-size:0.75rem;">${accessInfo}</td><td><button class="btn btn-outline btn-sm" onclick="editUser('${u.id}')">✏️</button> ${!u.isPrimaryAdmin ? `<button class="btn btn-danger btn-sm" onclick="delUser('${u.id}')">🗑️</button>` : ''}</td></tr>`;
    });
}
async function editUser(id) {
    const users = await dbOp('readonly', 'users', 'getAll'); const u = users.find(x => x.id === id); if (!u) return;
    document.getElementById('user-form-card').classList.remove('hidden'); document.getElementById('user-form-title').textContent = 'प्रयोगकर्ता सम्पादन';
    document.getElementById('usr-id').value = u.id; document.getElementById('usr-fullname').value = u.fullname; document.getElementById('usr-email').value = u.email; document.getElementById('usr-role').value = u.role;

    if (u.isPrimaryAdmin) {
        document.getElementById('usr-email').disabled = true;
        document.getElementById('usr-role').disabled = true;
    } else {
        document.getElementById('usr-email').disabled = false;
        document.getElementById('usr-role').disabled = false;
    }

    const acc = u.access || {}; document.getElementById('acc-dashboard').checked = acc.dashboard !== false; document.getElementById('acc-students').checked = acc.students === true; document.getElementById('acc-assessment').checked = acc.assessment !== false; document.getElementById('acc-remedial').checked = acc.remedial === true; document.getElementById('acc-reports').checked = acc.reports === true; document.getElementById('acc-mark-ledger').checked = acc['mark-ledger'] === true; document.getElementById('acc-subjects').checked = acc.subjects === true;
    const selected = {}; (u.subjects || []).forEach(s => { if (!selected[s.grade]) selected[s.grade] = []; selected[s.grade].push(s.subjectId); });
    await renderSubjectAssignment(selected); document.getElementById('user-form-card').scrollIntoView({ behavior: 'smooth' });
}
async function delUser(id) { if (!confirm('यो प्रयोगकर्ता हटाउन पक्का हो?')) return; await dbOp('readwrite', 'users', 'delete', id); showToast('प्रयोगकर्ता हटाइयो'); renderUsers(); }
function downloadUserTemplate() {
    const data = [['FullName', 'Email', 'Role', 'Access_Students', 'Access_Remedial', 'Access_Reports', 'Access_MarkLedger', 'Access_Subjects', 'Subjects'], ['राम श्रेष्ठ', 'ram@gmail.com', 'user', 'YES', 'NO', 'YES', 'NO', 'NO', 'Grade4:English|Grade4:नेपाली|Grade5:English']];
    const ws = XLSX.utils.aoa_to_sheet(data); ws['!cols'] = [{ wch: 20 }, { wch: 25 }, { wch: 10 }, { wch: 16 }, { wch: 16 }, { wch: 15 }, { wch: 18 }, { wch: 16 }, { wch: 50 }];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Users'); XLSX.writeFile(wb, 'user_template.xlsx');
}
async function exportUsersToExcel() {
    try {
        const users = await dbOp('readonly', 'users', 'getAll'); if (users.length === 0) { showToast('कुनै प्रयोगकर्ता छैन', 'warning'); return; }
        const data = [['FullName', 'Email', 'Role', 'Access_Students', 'Access_Remedial', 'Access_Reports', 'Access_MarkLedger', 'Access_Subjects', 'Subjects']];
        users.forEach(u => { const acc = u.access || {}; const subStr = (u.subjects || []).map(s => `Grade${s.grade}:${s.subjectName}`).join('|'); data.push([u.fullname, u.email, u.role, acc.students ? 'YES' : 'NO', acc.remedial ? 'YES' : 'NO', acc.reports ? 'YES' : 'NO', acc['mark-ledger'] ? 'YES' : 'NO', acc.subjects ? 'YES' : 'NO', subStr]); });
        const ws = XLSX.utils.aoa_to_sheet(data); ws['!cols'] = [{ wch: 20 }, { wch: 25 }, { wch: 10 }, { wch: 16 }, { wch: 16 }, { wch: 15 }, { wch: 18 }, { wch: 16 }, { wch: 50 }];
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Users'); XLSX.writeFile(wb, `users_${new Date().toISOString().split('T')[0]}.xlsx`); showToast(`${users.length} प्रयोगकर्ता निर्यात भयो`);
    } catch (e) { showToast('Export असफल: ' + e.message, 'error'); }
}
document.getElementById('user-import-file').addEventListener('change', async function (e) {
    const file = e.target.files[0]; if (!file) return;
    try {
        const buf = await file.arrayBuffer(); const wb = XLSX.read(buf); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
        if (rows.length < 2) throw new Error('डाटा भेटिएन');
        const headers = rows[0].map(h => String(h).toLowerCase().replace(/[\s._-]/g, '')); const find = (names) => headers.findIndex(h => names.some(n => h.includes(n)));
        const ni = find(['fullname', 'name', 'नाम']); const ui = find(['email', 'username']); const ri = find(['role', 'भूमिका']);
        const asi = find(['accessstudents']); const ari = find(['accessremedial']); const arpi = find(['accessreports']); const amli = find(['accessmarkledger']); const asubi = find(['accesssubjects']); const subi = find(['subjects']);
        if (ni < 0 || ui < 0) throw new Error('FullName र Email अनिवार्य');
        const allSubjects = await dbOp('readonly', 'subjects', 'getAll'); const existingUsers = await dbOp('readonly', 'users', 'getAll'); let count = 0, skip = 0, update = 0;
        for (let i = 1; i < rows.length; i++) {
            const r = rows[i]; const fullname = String(r[ni] || '').trim(); const email = String(r[ui] || '').trim(); const role = ri >= 0 ? String(r[ri] || '').trim().toLowerCase() : 'user';
            if (!fullname || !email) { skip++; continue; }
            const existing = existingUsers.find(u => u.email === email);
            const access = { dashboard: true, assessment: true, students: asi >= 0 ? String(r[asi] || '').toUpperCase() === 'YES' : false, remedial: ari >= 0 ? String(r[ari] || '').toUpperCase() === 'YES' : false, reports: arpi >= 0 ? String(r[arpi] || '').toUpperCase() === 'YES' : false, 'mark-ledger': amli >= 0 ? String(r[amli] || '').toUpperCase() === 'YES' : false, subjects: asubi >= 0 ? String(r[asubi] || '').toUpperCase() === 'YES' : false };
            const subjects = [];
            if (subi >= 0) {
                const subStr = String(r[subi] || '').trim();
                if (subStr) { subStr.split('|').forEach(part => { const match = part.trim().match(/^Grade(\d):(.+)$/i); if (match) { const grade = match[1]; const subName = match[2].trim(); const sub = allSubjects.find(s => s.grade === grade && s.name === subName); if (sub) subjects.push({ grade, subjectId: sub.id, subjectName: sub.name }); } }); }
            }
            const user = { id: existing ? existing.id : genId(), fullname, email, role: ['admin', 'user'].includes(role) ? role : 'user', isPrimaryAdmin: existing ? !!existing.isPrimaryAdmin : false, subjects, access, createdAt: existing ? existing.createdAt : Date.now() };
            if (existing) update++;
            await dbOp('readwrite', 'users', 'put', user); count++;
        }
        await renderUsers(); showToast(`✅ ${count} प्रयोगकर्ता Import (${update} update)`);
    } catch (err) { showToast('Import असफल: ' + err.message, 'error'); }
    this.value = '';
});

// ============================================================
// SUBJECTS & ADMIN EDIT MODE
// ============================================================
document.getElementById('filter-sub-grade').addEventListener('change', (e) => { currentSubGrade = e.target.value; renderSubjects(); });

let editMode = false;

async function toggleEditMode() {
    if (!currentUser || currentUser.role !== 'admin') {
        showToast("तपाईंलाई यो अनुमति छैन!", "error"); return;
    }
    editMode = !editMode;
    document.getElementById('dev-lock-btn').textContent = editMode ? "🔓 सम्पादन अनलक" : "🔒 सम्पादन लक";
    document.getElementById('dev-actions').style.display = editMode ? "flex" : "none";
    renderSubjects();
    showToast(editMode ? "सम्पादन मोड खुल्यो!" : "सम्पादन मोड बन्द भयो", "info");
}
async function renderSubjects() {
    const con = document.getElementById('subjects-container'); con.innerHTML = '<p class="text-center text-muted">लोड हुँदैछ...</p>';
    const subs = await dbOp('readonly', 'subjects', 'indexGetAll', { indexName: 'grade', value: currentSubGrade }); const allComps = await dbOp('readonly', 'competencies', 'getAll');
    con.innerHTML = '';
    if (subs.length === 0) { con.innerHTML = '<div class="card text-center text-muted">कुनै विषय छैन।</div>'; return; }

    subs.forEach(sub => {
        const sComps = allComps.filter(c => c.subjectId === sub.id);
        const isLocal = sub.name === 'स्थानीय विषय';
        const themes = {}; sComps.forEach(c => { if (!themes[c.theme]) themes[c.theme] = []; themes[c.theme].push(c); });

        let compHtml = '';
        for (const th in themes) {
            const items = themes[th].map(c => `<div style="display:flex;gap:.5rem;align-items:flex-start;justify-content:space-between;padding:.5rem;background:#fff;border:1px solid #eee;margin:.2rem 0;font-size:.85rem;border-radius:4px;"><span>${c.description}</span>${(isLocal || editMode) ? `<button class="btn btn-outline btn-sm" style="color:red;padding:0.2rem 0.4rem;" onclick="delComp('${c.id}')">✕</button>` : ''}</div>`).join('');
            compHtml += `<details style="margin:.35rem 0;border:1px solid #dbeafe;border-radius:6px;background:#eff6ff;padding:.5rem;"><summary style="cursor:pointer;font-weight:600;color:#1d4ed8;font-size:.9rem;">${th} <small>(${themes[th].length})</small></summary><div style="padding-top:.35rem;">${items}</div></details>`;
        }

        const localNotice = isLocal && sComps.length === 0 ? `<div style="padding:0.75rem;background:#fef3c7;border-radius:6px;margin-bottom:0.75rem;font-size:0.85rem;color:#92400e;"><b>📌 स्थानीय विषय</b><br>यो विषयको सिकाइ उपलब्धि तपाईंको विद्यालयले आफैं तयार गर्नुपर्छ।</div>` : '';
        const actionButtons = (isLocal || editMode) ? `<div class="flex gap-2"><button class="btn btn-danger btn-sm" onclick="deleteAllCompForSubject('${sub.id}','${sub.name}')">🗑️ सबै</button><button class="btn btn-outline btn-sm" style="color:var(--danger);" onclick="delSub('${sub.id}')">विषय हटाउनुहोस्</button></div>` : ``;
        const addForm = (isLocal || editMode) ? `<details style="padding:.65rem;border:1px dashed #9ca3af;border-radius:6px;background:white;"><summary style="cursor:pointer;font-weight:600;font-size:0.85rem;">+ नयाँ सिकाइ उपलब्धि</summary><form onsubmit="addComp(event,'${sub.id}')" style="padding-top:.65rem;"><input type="text" id="th-${sub.id}" class="form-control" placeholder="विषयक्षेत्र..." required style="margin-bottom:0.5rem;"><input type="text" id="desc-${sub.id}" class="form-control" placeholder="सिकाइ उपलब्धि..." required style="margin-bottom:0.5rem;"><button type="submit" class="btn btn-secondary btn-sm btn-block">थप्नुहोस्</button></form></details>` : ``;

        con.innerHTML += `<details class="card bg-gray-50" style="padding:0;overflow:hidden;${isLocal ? 'border-left:4px solid var(--warning);' : ''}"><summary style="cursor:pointer;padding:0.85rem;font-weight:700;color:${isLocal ? 'var(--warning)' : 'var(--primary)'};background:#f9fafb;font-size:0.95rem;">${isLocal ? '📌 ' : ''}${sub.name} <span class="badge ${isLocal ? 'badge-warning' : 'badge-primary'}">${sComps.length}</span></summary><div style="padding:0.85rem;">${localNotice}<div class="flex justify-between items-center mb-4"><h4 style="margin:0;font-size:0.9rem;">सिकाइ उपलब्धिहरू</h4>${actionButtons}</div><div class="mb-4">${compHtml || '<p class="text-muted" style="font-size:0.8rem;">कुनै सिकाइ उपलब्धि छैन।</p>'}</div>${addForm}</div></details>`;
    });
}

async function addComp(e, sId) { e.preventDefault(); await dbOp('readwrite', 'competencies', 'add', { id: genId(), subjectId: sId, theme: document.getElementById(`th-${sId}`).value, description: document.getElementById(`desc-${sId}`).value }); renderSubjects(); }
async function delSub(id) { if (!confirm('विषय र सबै सिकाइ उपलब्धि हटाउन पक्का हो?')) return; const allComps = await dbOp('readonly', 'competencies', 'getAll'); for (const c of allComps.filter(c => c.subjectId === id)) { await dbOp('readwrite', 'competencies', 'delete', c.id); } await dbOp('readwrite', 'subjects', 'delete', id); renderSubjects(); showToast('विषय हटाइयो'); }
async function delComp(id) { if (!confirm('सिकाइ उपलब्धि हटाउन पक्का हो?')) return; await dbOp('readwrite', 'competencies', 'delete', id); renderSubjects(); }
async function deleteAllCompForSubject(subId, subName) { if (!confirm(`"${subName}" का सबै सिकाइ उपलब्धि मेटाउन पक्का हो?`)) return; const allComps = await dbOp('readonly', 'competencies', 'getAll'); const list = allComps.filter(c => c.subjectId === subId); for (const c of list) { await dbOp('readwrite', 'competencies', 'delete', c.id); } renderSubjects(); showToast(`${list.length} सिकाइ उपलब्धि मेटाइयो`); }
async function deleteAllSubjectsForGrade() { const grade = currentSubGrade; if (!confirm(`कक्षा ${grade} का सबै विषय मेटाउन पक्का हो?`)) return; const subs = await dbOp('readonly', 'subjects', 'indexGetAll', { indexName: 'grade', value: grade }); const allComps = await dbOp('readonly', 'competencies', 'getAll'); let delSubs = 0, delComps = 0; for (const sub of subs) { for (const c of allComps.filter(c => c.subjectId === sub.id)) { await dbOp('readwrite', 'competencies', 'delete', c.id); delComps++; } await dbOp('readwrite', 'subjects', 'delete', sub.id); delSubs++; } renderSubjects(); showToast(`कक्षा ${grade}: ${delSubs} विषय, ${delComps} सिकाइ उपलब्धि मेटाइयो`); }
async function exportCompetenciesToExcel() { const grade = currentSubGrade; const subs = await dbOp('readonly', 'subjects', 'indexGetAll', { indexName: 'grade', value: grade }); const allComps = await dbOp('readonly', 'competencies', 'getAll'); if (subs.length === 0) { showToast('कुनै विषय छैन', 'warning'); return; } const data = [['Subject', 'Theme', 'Competency']]; subs.forEach(sub => { allComps.filter(c => c.subjectId === sub.id).forEach(c => data.push([sub.name, c.theme, c.description])); }); const ws = XLSX.utils.aoa_to_sheet(data); ws['!cols'] = [{ wch: 20 }, { wch: 30 }, { wch: 60 }]; const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, `Grade${grade}`); XLSX.writeFile(wb, `competencies_grade${grade}.xlsx`); showToast(`${data.length - 1} सिकाइ उपलब्धि निर्यात भयो`); }
function downloadCompetencyTemplate() { const data = [['Subject', 'Theme', 'Competency'], ['नेपाली', 'म र मेरो परिवार', 'आफ्नो नाम, ठेगाना र परिचय दिन'], ['English', 'Me and my family', 'Introduce themselves using simple words'], ['स्थानीय विषय', 'स्थानीय भाषा', 'स्थानीय भाषामा सरल संवाद गर्न'], ['स्थानीय विषय', 'स्थानीय संस्कृति', 'स्थानीय चाडपर्वको नाम बताउन']]; const ws = XLSX.utils.aoa_to_sheet(data); ws['!cols'] = [{ wch: 20 }, { wch: 30 }, { wch: 60 }]; const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Template'); XLSX.writeFile(wb, 'competency_template.xlsx'); }
document.getElementById('competency-import-file').addEventListener('change', async function (e) { const file = e.target.files[0]; if (!file) return; try { const buf = await file.arrayBuffer(); const wb = XLSX.read(buf); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }); if (rows.length < 2) throw new Error('डाटा भेटिएन'); const headers = rows[0].map(h => String(h).toLowerCase().replace(/[\s._-]/g, '')); const si = headers.findIndex(h => h.includes('subject') || h.includes('विषय')); const ti = headers.findIndex(h => h.includes('theme') || h.includes('विषयक्षेत्र')); const ci = headers.findIndex(h => h.includes('compet') || h.includes('सिकाइ')); if (si < 0 || ci < 0) throw new Error('Subject र Competency अनिवार्य'); const grade = currentSubGrade; const existingSubs = await dbOp('readonly', 'subjects', 'indexGetAll', { indexName: 'grade', value: grade }); const subMap = {}; existingSubs.forEach(s => subMap[s.name] = s.id); const allComps = await dbOp('readonly', 'competencies', 'getAll'); let nSub = 0, nComp = 0, exist = 0; for (let i = 1; i < rows.length; i++) { const r = rows[i]; const subName = String(r[si] || '').trim(); const theme = ti >= 0 ? String(r[ti] || '').trim() : 'सामान्य'; const comp = String(r[ci] || '').trim(); if (!subName || !comp) continue; let subId = subMap[subName]; if (!subId) { subId = genId(); await dbOp('readwrite', 'subjects', 'put', { id: subId, grade, name: subName }); subMap[subName] = subId; nSub++; } const dup = allComps.find(c => c.subjectId === subId && c.description === comp); if (!dup) { await dbOp('readwrite', 'competencies', 'put', { id: genId(), subjectId: subId, theme: theme || 'सामान्य', description: comp }); nComp++; } else { exist++; } } await renderSubjects(); showToast(`✅ ${nComp} नयाँ${nSub ? `, ${nSub} नयाँ विषय` : ''}${exist ? `, ${exist} पहिले नै थिए` : ''}`); } catch (err) { showToast('Import असफल: ' + err.message, 'error'); } this.value = ''; });

// ============================================================
// PROFILE
// ============================================================
async function renderProfile() {
    if (!currentUser) return;
    const users = await dbOp('readonly', 'users', 'getAll'); const freshUser = users.find(u => u.id === currentUser.id); if (freshUser) currentUser = freshUser;
    document.getElementById('profile-avatar').textContent = currentUser.role === 'admin' ? '👑' : '👨‍🏫';
    document.getElementById('profile-display-name').textContent = currentUser.fullname;
    document.getElementById('profile-display-role').textContent = currentUser.role === 'admin' ? '👑 Admin' : '👨‍🏫 Teacher';
    document.getElementById('prof-fullname').textContent = currentUser.fullname;
    document.getElementById('prof-email').textContent = currentUser.email;
    document.getElementById('prof-role').textContent = currentUser.role === 'admin' ? 'Admin (पूर्ण पहुँच)' : 'User (शिक्षक)';
    const created = currentUser.createdAt ? new Date(currentUser.createdAt).toLocaleDateString('en-GB') : 'अज्ञात';
    document.getElementById('prof-created').textContent = created;
    document.getElementById('prof-edit-name').value = currentUser.fullname;
    await renderProfileStats(); renderProfileSubjects(); renderProfileAccess();
    if (currentUser.role === 'admin') { document.getElementById('profile-stats-card').style.display = 'block'; document.getElementById('profile-subjects-card').style.display = 'none'; document.getElementById('profile-access-card').style.display = 'none'; } else { document.getElementById('profile-stats-card').style.display = 'block'; document.getElementById('profile-subjects-card').style.display = 'block'; document.getElementById('profile-access-card').style.display = 'block'; }
}
async function renderProfileStats() {
    let assessments = await dbOp('readonly', 'assessments', 'getAll'); assessments = assessments.filter(matchYear);
    let students = await dbOp('readonly', 'students', 'getAll'); students = students.filter(matchYear);
    let myAssessments = assessments; let myStudents = students; let mySubjectCount = 0; let myGradeSet = new Set();
    if (currentUser.role === 'admin') { mySubjectCount = (await dbOp('readonly', 'subjects', 'getAll')).length; students.forEach(s => myGradeSet.add(s.grade)); } else { const mySubjects = currentUser.subjects || []; const mySubIds = mySubjects.map(s => s.subjectId); myAssessments = assessments.filter(a => mySubIds.includes(a.subjectId)); const grades = new Set(mySubjects.map(s => s.grade)); myStudents = students.filter(s => grades.has(s.grade)); mySubjectCount = mySubjects.length; mySubjects.forEach(s => myGradeSet.add(s.grade)); }
    document.getElementById('prof-stat-assessments').textContent = myAssessments.length; document.getElementById('prof-stat-students').textContent = myStudents.length; document.getElementById('prof-stat-subjects').textContent = mySubjectCount; document.getElementById('prof-stat-classes').textContent = myGradeSet.size;
}
function renderProfileSubjects() {
    const container = document.getElementById('profile-subjects-list'); container.innerHTML = '';
    if (currentUser.role === 'admin') { container.innerHTML = '<p style="color:var(--text-muted);font-size:0.9rem;">Admin लाई सबै विषयहरूमा पहुँच छ।</p>'; return; }
    const subjects = currentUser.subjects || []; if (subjects.length === 0) { container.innerHTML = '<p style="color:var(--text-muted);font-size:0.9rem;">कुनै विषय तोकिएको छैन।</p>'; return; }
    const byGrade = {}; subjects.forEach(s => { if (!byGrade[s.grade]) byGrade[s.grade] = []; byGrade[s.grade].push(s.subjectName); });
    let html = ''; Object.keys(byGrade).sort().forEach(grade => { html += `<div style="margin-bottom:0.75rem;"><div style="font-size:0.8rem;font-weight:600;color:var(--text-muted);margin-bottom:0.35rem;">कक्षा ${grade}:</div><div class="profile-subjects">${byGrade[grade].map(name => `<span class="profile-subject-badge">${name}</span>`).join('')}</div></div>`; }); container.innerHTML = html;
}
function renderProfileAccess() {
    const container = document.getElementById('profile-access-list');
    if (currentUser.role === 'admin') { container.innerHTML = '<p style="color:var(--text-muted);font-size:0.9rem;">Admin लाई सबै sections मा पहुँच छ।</p>'; return; }
    const access = currentUser.access || {};
    const items = [{ key: 'dashboard', icon: '📊', label: 'ड्यासबोर्ड' }, { key: 'students', icon: '👨‍🎓', label: 'विद्यार्थी' }, { key: 'assessment', icon: '✏️', label: 'मूल्याङ्कन' }, { key: 'remedial', icon: '🩺', label: 'थप सहयोग' }, { key: 'reports', icon: '📄', label: 'प्रतिवेदन' }, { key: 'mark-ledger', icon: '📋', label: 'मार्क लेजर' }, { key: 'subjects', icon: '📚', label: 'विषय' }];
    let html = '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:0.5rem;">';
    items.forEach(item => { const hasIt = item.key === 'dashboard' || item.key === 'assessment' ? access[item.key] !== false : access[item.key] === true; html += `<div style="padding:0.6rem;background:${hasIt ? '#d1fae5' : '#f3f4f6'};border-radius:6px;font-size:0.85rem;display:flex;align-items:center;gap:0.5rem;"><span>${item.icon}</span><span style="flex:1;">${item.label}</span><span style="font-weight:bold;color:${hasIt ? '#065f46' : '#9ca3af'};">${hasIt ? '✓' : '✗'}</span></div>`; });
    html += '</div>'; container.innerHTML = html;
}
document.getElementById('profile-edit-form').addEventListener('submit', async (e) => {
    e.preventDefault(); const newName = document.getElementById('prof-edit-name').value.trim(); if (!newName) { showToast('नाम खाली हुन सक्दैन', 'error'); return; }
    const users = await dbOp('readonly', 'users', 'getAll'); const user = users.find(u => u.id === currentUser.id); if (!user) { showToast('प्रयोगकर्ता भेटिएन', 'error'); return; }
    user.fullname = newName; await dbOp('readwrite', 'users', 'put', user); currentUser = user; showToast('✅ नाम अपडेट भयो'); await renderProfile(); document.getElementById('sb-user-name').textContent = newName;
});

// ============================================================
// BACKUP/RESTORE
// ============================================================
async function exportData() {
    try {
        const data = {
            settings: await dbOp('readonly', 'settings', 'getAll'),
            users: await dbOp('readonly', 'users', 'getAll'),
            students: await dbOp('readonly', 'students', 'getAll'),
            subjects: await dbOp('readonly', 'subjects', 'getAll'),
            competencies: await dbOp('readonly', 'competencies', 'getAll'),
            assessments: await dbOp('readonly', 'assessments', 'getAll')
        };
        const b = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = `backup_${new Date().toISOString().split('T')[0]}.json`; a.click(); URL.revokeObjectURL(u); showToast('ब्याकअप डाउनलोड');
    } catch (e) { showToast('त्रुटि: ' + e.message, 'error'); }
}
function importData() {
    const fi = document.getElementById('import-file'); if (!fi.files.length) { showToast('JSON फाइल छान्नुहोस्', 'warning'); return; }
    const r = new FileReader();
    r.onload = async (e) => {
        try {
            const d = JSON.parse(e.target.result); if (!confirm('हालको सबै डाटा मेटिन्छ। पक्का हो?')) return;
            for (const store of ['settings', 'users', 'students', 'subjects', 'competencies', 'assessments']) { await dbOp('readwrite', store, 'clear'); }
            for (const store of ['settings', 'users', 'students', 'subjects', 'competencies', 'assessments']) { for (const x of (d[store] || [])) await dbOp('readwrite', store, 'put', x); }
            showToast('रिस्टोर सफल!'); setTimeout(() => location.reload(), 1500);
        } catch (err) { showToast('फाइल पढ्न सकिएन', 'error'); }
    };
    r.readAsText(fi.files[0]);
}

// ============================================================
// MESSAGES
// ============================================================
document.getElementById('message-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = document.getElementById('msg-content').value.trim();
    if (!content) return;
    const msg = {
        id: genId(),
        senderId: currentUser.id,
        senderName: currentUser.fullname,
        content: content,
        timestamp: Date.now(),
        replyTo: null
    };
    await dbOp('readwrite', 'messages', 'add', msg);
    document.getElementById('message-form').reset();
    showToast('सन्देश पठाइयो', 'success');
    renderMessages();
});

async function renderMessages() {
    let allMessages = await dbOp('readonly', 'messages', 'getAll');
    allMessages.sort((a, b) => b.timestamp - a.timestamp);
    const msgContainer = document.getElementById('message-list');
    msgContainer.innerHTML = '';
    if (allMessages.length === 0) {
        msgContainer.innerHTML = '<p class="text-muted text-center" style="font-size:0.85rem;">कुनै सन्देश छैन।</p>';
        return;
    }
    allMessages.forEach(msg => {
        if (currentUser.role !== 'admin' && msg.senderId !== currentUser.id) return;
        const date = new Date(msg.timestamp).toLocaleString('en-GB');
        const bg = msg.senderId === currentUser.id ? '#eff6ff' : '#f9fafb';
        const border = msg.senderId === currentUser.id ? 'var(--primary)' : 'var(--border)';
        msgContainer.innerHTML += `
            <div style="background:${bg}; border: 1px solid ${border}; padding: 0.75rem; border-radius: 8px;">
                <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;">
                    <strong style="font-size:0.85rem;">${msg.senderName}</strong>
                    <span style="font-size:0.7rem; color:var(--text-muted);">${date}</span>
                </div>
                <div style="font-size:0.9rem;">${msg.content}</div>
                ${currentUser.role === 'admin' ? `<button class="btn btn-outline btn-sm mt-4" style="padding: 0.15rem 0.4rem; font-size: 0.7rem;" onclick="deleteMessage('${msg.id}')">🗑️ मेटाउनुहोस्</button>` : ''}
            </div>
        `;
    });
}

async function deleteMessage(id) {
    if (!confirm('यो सन्देश मेटाउन पक्का हो?')) return;
    await dbOp('readwrite', 'messages', 'delete', id);
    renderMessages();
}

// ============================================================
// INIT
// ============================================================
window.addEventListener('DOMContentLoaded', async () => {
    injectCredits();

    const BS_MONTHS = ["वैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कार्तिक", "मङ्सिर", "पुष", "माघ", "फागुन", "चैत"];
    const nepaliDigits = ['०','१','२','३','४','५','६','७','८','९'];
    function toNepaliNum(num) { return num.toString().replace(/[0-9]/g, d => nepaliDigits[d]); }

    const todayBS = adToBS(new Date());
    const dateSpan = document.getElementById('header-current-date');
    if (dateSpan) {
        dateSpan.textContent = `${toNepaliNum(todayBS.year)} ${BS_MONTHS[todayBS.month - 1]} ${toNepaliNum(todayBS.day)} |`;
    }

    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const t = e.target.getAttribute('data-target');
            if (t) navigateTo(t);
        });
    });

    const overlay = document.getElementById('mobile-overlay');
    if (overlay) overlay.addEventListener('click', closeSidebar);
    const searchTeacher = document.getElementById('search-teacher');
    if (searchTeacher) searchTeacher.addEventListener('input', renderTeacherView);

    try {
        let waited = 0;
        while (!window.firebaseReady && waited < 10000) {
            await new Promise(r => setTimeout(r, 100));
            waited += 100;
        }
        if (!window.firebaseReady) {
            throw new Error('Firebase load हुन सकेन। Internet check गर्नुहोस्।');
        }

        const savedId = sessionStorage.getItem('currentUserId');
        const authUser = window.firebaseAuth?.currentUser;
        if (savedId && authUser) {
            const users = await dbOp('readonly', 'users', 'getAll');
            const u = users.find(x => x.id === savedId);
            if (u) {
                currentUser = u;
                await enterApp();
                return;
            }
        }

        document.getElementById('login-screen').style.display = 'flex';
        document.getElementById('app-container').classList.remove('active');
    } catch (e) {
        console.error('App init error:', e);
        document.getElementById('seed-overlay').classList.remove('active');
        document.body.innerHTML = `<div style="padding:2rem;text-align:center;"><h2 style="color:#ef4444;">प्रणाली सुरु गर्न समस्या भयो</h2><p style="color:#666;margin-top:1rem;">${e.message}</p><p style="color:#666;margin-top:1rem;">Internet connection check गरी page refresh गर्नुहोस्।</p></div>`;
    }
});

// ============================================================
// PWA — Service Worker Registration
// ============================================================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js').then((registration) => {
            console.log('✅ Service Worker registered:', registration.scope);
            registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing;
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        showToast('🔄 नयाँ version उपलब्ध छ — refresh गर्नुहोस्', 'info');
                    }
                });
            });
        }).catch((error) => { console.warn('⚠️ Service Worker registration failed:', error); });
    });
}

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); deferredPrompt = e;
    const installBtnHeader = document.getElementById('pwa-install-btn');
    const installBtnLogin = document.getElementById('pwa-login-install-btn');
    if (installBtnHeader) installBtnHeader.style.display = 'inline-flex';
    if (installBtnLogin) installBtnLogin.style.display = 'inline-flex';
});

window.addEventListener('appinstalled', () => {
    showToast('✅ App install भयो!', 'success'); deferredPrompt = null;
    const installBtnHeader = document.getElementById('pwa-install-btn');
    const installBtnLogin = document.getElementById('pwa-login-install-btn');
    if (installBtnHeader) installBtnHeader.style.display = 'none';
    if (installBtnLogin) installBtnLogin.style.display = 'none';
});

async function installPWA() {
    if (!deferredPrompt) {
        showToast('Install विकल्प उपलब्ध छैन — browser menu बाट install गर्नुहोस्', 'info');
        return;
    }
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    if (document.getElementById('pwa-install-btn')) document.getElementById('pwa-install-btn').style.display = 'none';
    if (document.getElementById('pwa-login-install-btn')) document.getElementById('pwa-login-install-btn').style.display = 'none';
}

window.addEventListener('online', () => showToast('🌐 Online', 'success'));
window.addEventListener('offline', () => showToast('📴 Offline mode — data sync हुनेछ', 'warning'));
