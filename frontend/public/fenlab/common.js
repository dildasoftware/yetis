/* === FENLAB DİJİTAL İKİZ - ORTAK NAVİGASYON, PUAN & QUIZ SİSTEMİ === */
const STORAGE_KEY = 'fenlab_dijital_ikiz_state_v3';

const EXPERIMENTS = [
    {
        id: 'heat',
        file: 'deney1-isi.html',
        icon: '🔥',
        title: 'Isı, Hal Değişimi & Asit-Baz',
        grade: '5. & 8. Sınıf',
        quiz: {
            question: "Beherdeki saf suya Limon Suyu (Asit) damlattığınızda çözeltinin rengi kırmızı/turuncuya döndü ve pH düştü. Bu asidik çözeltiyi tekrar nötr (pH 7, yeşil) yapmak için ne eklemelisiniz?",
            options: [
                "Daha fazla Limon Suyu (Asit) eklemeliyim",
                "Sabunlu Su (Baz) ekleyerek nötrleşme sağlamalıyım",
                "Ocağı açıp suyu 100°C'ye kadar kaynatmalıyım",
                "Hiçbir şey eklemeden soğumasını beklemeliyim"
            ],
            correct: 1,
            explanation: "Neden? Asitler (pH < 7) ile bazlar (pH > 7) uygun miktarda karıştırıldığında nötrleşme tepkimesi gerçekleşir ve çözeltinin pH değeri 7 (nötr) civarına yaklaşır."
        }
    },
    {
        id: 'circuit',
        file: 'deney2-elektrik.html',
        icon: '⚡',
        title: 'Basit Elektrik Devresi & Parlaklık',
        grade: '5., 6. & 7. Sınıf',
        quiz: {
            question: "Basit bir elektrik devresinde pil sayısını sabit tutup seri bağlı ampul sayısını artırdığınızda (veya Bakır yerine Nikel-Krom tel kullandığınızda) ampul parlaklığı nasıl değişti?",
            options: [
                "Toplam direnç arttığı için akım azaldı ve ampuller daha sönük yandı",
                "Toplam direnç azaldığı için ampuller daha parlak yandı",
                "Pil sayısı değişmediği için parlaklık hiç değişmedi",
                "Devredeki voltaj sıfıra düştü"
            ],
            correct: 0,
            explanation: "Neden? Ohm yasasına (I = V / R) göre devredeki toplam direnç (ampul sayısı veya telin direnci) arttıkça devreden geçen akım şiddeti (I) azalır, bu da ampullerin daha sönük yanmasına neden olur."
        }
    },
    {
        id: 'density',
        file: 'deney3-yogunluk.html',
        icon: '⚖️',
        title: 'Yoğunluk & Batma-Yüzme',
        grade: '6. Sınıf',
        quiz: {
            question: "Yoğunluğu 0.95 g/cm³ olan Plastik cisim, Zeytinyağı (d = 0.90 g/cm³) içine bırakıldığında batarken Saf Su (d = 1.00 g/cm³) içine bırakıldığında neden yüzer?",
            options: [
                "Plastiğin kütlesi suda daha hafif olduğu için",
                "Cisim, yoğunluğu kendisinden küçük sıvıda batar; büyük sıvıda yüzer",
                "Zeytinyağı sudan daha yoğun bir sıvı olduğu için",
                "Sıvıların hacmi batma-yüzme durumunu belirlediği için"
            ],
            correct: 1,
            explanation: "Neden? Bir cismin sıvıda yüzebilmesi için yoğunluğunun sıvının yoğunluğundan küçük olması gerekir (0.95 < 1.00 olduğu için suda yüzer; 0.95 > 0.90 olduğu için zeytinyağında batar)."
        }
    },
    {
        id: 'pressure',
        file: 'deney4-basinc.html',
        icon: '💧',
        title: 'Sıvı Basıncı & Derinlik',
        grade: '8. Sınıf',
        quiz: {
            question: "Su tankındaki 3 musluğu aynı anda açtığınızda en alttaki musluktan suyun en uzağa fışkırmasının ve sensörde daha yüksek Pascal (Pa) okunmasının bilimsel nedeni nedir?",
            options: [
                "En alttaki musluğun çapı daha geniştir",
                "Sıvı basıncı derinlik (h) ile doğru orantılıdır (P = h · d · g)",
                "Sıvı basıncı yalnızca kabın şekline bağlıdır",
                "Üstteki su daha sıcaktır"
            ],
            correct: 1,
            explanation: "Neden? Sıvı basıncı P = h · d · g formülüyle hesaplanır. Derinlik (h) ve sıvı yoğunluğu (d) arttıkça sıvının uyguladığı basınç artar, bu da suyun daha uzağa fışkırmasını sağlar."
        }
    },
    {
        id: 'force',
        file: 'deney5-kuvvet.html',
        icon: '🚀',
        title: 'Kuvvet, Sürtünme & Bileşke Kuvvet',
        grade: '5. & 6. Sınıf',
        quiz: {
            question: "Tahta zeminde (sürtünme kuvveti 5 N) duran bir kutuya sağa doğru 20 N, sola doğru 8 N kuvvet uygulanmaktadır. Sürtünme kuvveti de hesaba katıldığında bileşke (net) kuvvet nedir?",
            options: [
                "28 N Sağa (Dengelenmemiş Kuvvet)",
                "7 N Sağa (Dengelenmemiş Kuvvet)",
                "0 N (Dengelenmiş Kuvvet - Hareket Etmez)",
                "12 N Sola (Dengelenmemiş Kuvvet)"
            ],
            correct: 1,
            explanation: "Neden? Zıt yönlü kuvvetler çıkarılır: 20 N (sağa) - 8 N (sola) = 12 N sağa. Sürtünme hareketi zorlaştırarak sola doğru 5 N etki eder: 12 N - 5 N = 7 N sağa net kuvvet oluşur ve cisim hızlanır."
        }
    },
    {
        id: 'solar',
        file: 'deney6-gunes-sistemi.html',
        icon: '🪐',
        title: 'Güneş Sistemi & Tutulmalar',
        grade: '6. & 7. Sınıf',
        quiz: {
            question: "Güneş Sistemi ve Tutulmalar deneyindeki gözlemlerinize göre, Güneş tutulmasının gerçekleşebilmesi için gök cisimlerinin dizilişi ve Ay'ın evresi hangisi olmalıdır?",
            options: [
                "Güneş – Dünya – Ay dizilişi ve Dolunay evresi",
                "Güneş – Ay – Dünya dizilişi ve Yeni Ay evresi",
                "Dünya – Güneş – Ay dizilişi ve İlk Dördün evresi",
                "Ay – Güneş – Dünya dizilişi ve Son Dördün evresi"
            ],
            correct: 1,
            explanation: "Neden? Güneş tutulması, Ay'ın Güneş ile Dünya arasına girmesi (Güneş – Ay – Dünya) sonucu Ay'ın gölgesinin Dünya üzerine düşmesiyle oluşur. Gündüz ve Ay'ın Yeni Ay evresinde gerçekleşir."
        }
    }
];

const ICONS = {
    logo: '<path d="M9.2 3h5.6M10.4 3v5.1L6 17.3A2.6 2.6 0 0 0 8.4 21h7.2a2.6 2.6 0 0 0 2.4-3.7L13.6 8.1V3"/><path d="M8.4 14.4h7.2"/><circle cx="12" cy="17.4" r="1.1"/>',
    flame: '<path d="M12 3.2c3.1 3.3 4.8 5.9 4.8 8.4a4.8 4.8 0 0 1-9.6 0c0-2.5 1.7-5.1 4.8-8.4Z"/><path d="M12 20.4a2.3 2.3 0 0 1-2.3-2.3c0-1.3.9-2.2 2.3-3.8 1.4 1.6 2.3 2.5 2.3 3.8a2.3 2.3 0 0 1-2.3 2.3Z"/>',
    bolt: '<path d="M13.4 2.6 5.6 13.2h4.6l-1 8.2 8-10.8h-4.6l.8-8Z"/>',
    scale: '<path d="M12 3.4v16.8M8.2 20.6h7.6M4.2 7.2h15.6"/><path d="M4.2 7.2 2.4 12a2.9 2.9 0 0 0 5.7 0L6.3 7.2M19.8 7.2 21.6 12a2.9 2.9 0 0 1-5.7 0l1.8-4.8"/>',
    drop: '<path d="M12 3.2c3.4 3.9 5.4 6.6 5.4 9.1a5.4 5.4 0 0 1-10.8 0c0-2.5 2-5.2 5.4-9.1Z"/>',
    force: '<path d="M3.4 12h12.8M11.6 7.4 16.2 12l-4.6 4.6"/><path d="M3.4 8.4h4.2M3.4 15.6h4.2"/>',
    planet: '<circle cx="12" cy="12" r="5.1"/><ellipse cx="12" cy="12" rx="10.2" ry="4.1" transform="rotate(-24 12 12)"/>',
    trophy: '<path d="M8.2 4h7.6v3.8a3.8 3.8 0 0 1-7.6 0V4Z"/><path d="M8.2 5.2H5.6a2.6 2.6 0 0 0 2.6 4.6M15.8 5.2h2.6a2.6 2.6 0 0 1-2.6 4.6"/><path d="M12 11.6v4.2M9.2 20h5.6M10.4 15.8h3.2"/>',
    reset: '<path d="M3.6 9.6A8.4 8.4 0 1 1 5.2 15.4"/><path d="M3.6 4.4v5.2h5.2"/>',
    expand: '<path d="M9.4 4.2H4.2v5.2M14.6 4.2h5.2v5.2M14.6 19.8h5.2v-5.2M9.4 19.8H4.2v-5.2"/>',
    collapse: '<path d="M4.2 9.4h5.2V4.2M19.8 9.4h-5.2V4.2M19.8 14.6h-5.2v5.2M4.2 14.6h5.2v5.2"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.6v2.2M12 19.2v2.2M4.4 4.4l1.6 1.6M18 18l1.6 1.6M2.6 12h2.2M19.2 12h2.2M4.4 19.6 6 18M18 6l1.6-1.6"/>',
    target: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="1"/>',
    sensor: '<path d="M3.2 12h3.6l2.4-6 4 12 2.4-6h5.2"/>',
    log: '<path d="M8.4 6.4h11.4M8.4 12h11.4M8.4 17.6h11.4M4.4 6.4h.1M4.4 12h.1M4.4 17.6h.1"/>',
    trash: '<path d="M4.2 7h15.6M9.4 7V4.8h5.2V7M6.4 7l.9 12.4h9.4L17.6 7"/>',
    close: '<path d="M6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6"/>',
    check: '<path d="M5 12.6l4.6 4.6L19 6.8"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    lemon: '<circle cx="12" cy="12" r="8.4"/><path d="M12 3.6v16.8M3.6 12h16.8M6 6l12 12M18 6 6 18"/>',
    foam: '<circle cx="9" cy="14.6" r="4.4"/><circle cx="15.4" cy="10.4" r="3.2"/><circle cx="16.2" cy="16.6" r="2.2"/>',
    power: '<path d="M12 3.4v8.2"/><path d="M7.2 6.6a7 7 0 1 0 9.6 0"/>',
    battery: '<rect x="2.6" y="8" width="16" height="8" rx="2.4"/><path d="M21.4 10.6v2.8M6.4 10.4v3.2M9.6 10.4v3.2"/>',
    bulb: '<path d="M9.4 17.4h5.2M10.2 20.4h3.6"/><path d="M12 3.6a5.6 5.6 0 0 1 3.4 10.1c-.6.5-.9 1.1-.9 1.8H9.5c0-.7-.3-1.3-.9-1.8A5.6 5.6 0 0 1 12 3.6Z"/>',
    wire: '<path d="M3 15.4c3.2 0 3.2-6.8 6.4-6.8s3.2 6.8 6.4 6.8 3.2-3.4 4.8-3.4"/>',
    down: '<path d="M12 4.4v14.4M6.8 13.4 12 18.8l5.2-5.4"/>',
    up: '<path d="M12 19.6V5.2M6.8 10.6 12 5.2l5.2 5.4"/>',
    moon: '<path d="M20 14.4A8.4 8.4 0 0 1 9.6 4a8.6 8.6 0 1 0 10.4 10.4Z"/>',
    play: '<path d="M8 5.4 18.4 12 8 18.6V5.4Z"/>',
    pause: '<path d="M9 5.4v13.2M15 5.4v13.2"/>'
};

const EXP_COLORS = { heat: '#fbbf24', circuit: '#a78bfa', density: '#f472b6', pressure: '#60a5fa', force: '#fb7185', solar: '#818cf8' };
const EXP_ICONS = { heat: 'flame', circuit: 'bolt', density: 'scale', pressure: 'drop', force: 'force', solar: 'planet' };

function icon(name, size = 16, color = '') {
    const style = color ? ` style="color:${color}"` : '';
    return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${style}>${ICONS[name] || ''}</svg>`;
}

function hexToRgba(hex, alpha) {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

let CURRENT_EXP_ID = 'heat';
let pageInteracted = false;
let resetConfirmArmed = false;
let lastFocusedEl = null;

function getDefaultProgress() {
    return {
        completed: { heat: false, circuit: false, density: false, pressure: false, force: false, solar: false },
        score: 0
    };
}

function loadProgress() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.completed) return parsed;
        }
    } catch (e) {}
    return getDefaultProgress();
}

function saveProgress(state) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
}

function setResetLabel(btnEl, text) {
    if (!btnEl) return;
    const label = btnEl.querySelector('.reset-label');
    if (label) label.textContent = text;
    btnEl.style.color = text === 'İlerlemeyi Sıfırla' ? '' : '#fb7185';
}

function resetAllProgress(btnEl) {
    if (!resetConfirmArmed) {
        resetConfirmArmed = true;
        setResetLabel(btnEl, 'Emin misiniz? Tekrar tıklayın');
        setTimeout(() => {
            resetConfirmArmed = false;
            setResetLabel(btnEl, 'İlerlemeyi Sıfırla');
        }, 3500);
        return;
    }
    resetConfirmArmed = false;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    setResetLabel(btnEl, 'İlerlemeyi Sıfırla');
    renderSidebar(CURRENT_EXP_ID);
    addLog('Tüm laboratuvar ilerlemesi sıfırlandı.', 'warn');
}

function buildShell(exp) {
    const idx = EXPERIMENTS.findIndex(e => e.id === exp.id) + 1;
    const num = String(idx).padStart(2, '0');
    return `
        <aside class="sidebar" id="sidebar" aria-label="Deney menüsü">
            <div class="sidebar-top">
                <a class="brand" href="deney1-isi.html">
                    <span class="brand-mark">${icon('logo', 21)}</span>
                    <span class="brand-text">
                        <span class="brand-name">FenLab Dijital İkiz</span>
                        <span class="brand-sub">MEB 5-8. Sınıf Müfredatı</span>
                    </span>
                </a>
                <p class="nav-heading">Deneyler</p>
                <nav class="exp-list" id="expList" aria-label="Deney listesi"></nav>
            </div>
            <div class="progress-box">
                <div class="progress-top">
                    <span class="progress-title">${icon('trophy', 14)}<span>Toplam Başarı</span></span>
                    <span class="score-badge" id="totalScore">0 Puan</span>
                </div>
                <div class="progress-track"><div class="progress-fill" id="progressFill"></div></div>
                <div class="progress-sub">
                    <span id="completedCount">0 / 6 Deney Tamamlandı</span>
                    <span id="progressPct">0%</span>
                </div>
                <button class="reset-all-link" type="button" onclick="resetAllProgress(this)"><span class="reset-label">İlerlemeyi Sıfırla</span></button>
            </div>
        </aside>
        <div class="app-main">
            <header class="topbar">
                <button class="nav-toggle" id="navToggle" type="button" aria-label="Deney menüsünü aç" aria-expanded="false" aria-controls="sidebar" onclick="toggleNav()">${icon('menu', 18)}</button>
                <div class="topbar-text">
                    <div class="topbar-eyebrow">
                        <span class="exp-index">Deney ${num} / 06</span>
                        <span class="eyebrow-dot" aria-hidden="true"></span>
                        <span class="exp-grade-tag">${exp.grade}</span>
                    </div>
                    <h1 class="stage-title" id="stageTitle">${exp.title}</h1>
                </div>
                <button class="quiz-cta-btn" id="quizCtaBtn" type="button" onclick="openQuizModal()">${icon('target', 16)}<span>Deneyi Tamamla &amp; Soruyu Çöz</span></button>
            </header>
            <div class="workspace">
                <main class="bench-panel">
                    <div class="bench-stage${exp.id === 'solar' ? ' space-bg' : ''}">
                        <div class="stage-toolbar">
                            <div class="stage-live"><span class="live-dot" aria-hidden="true"></span><span>Canlı Simülasyon</span></div>
                            <div class="stage-actions">
                                <button class="stage-btn" type="button" onclick="resetExperiment()">${icon('reset', 14)}<span>Deneyi Sıfırla</span></button>
                                <button class="stage-btn stage-btn-icon" id="stageFocusBtn" type="button" aria-pressed="false" aria-label="Sahneyi genişlet" title="Sahneyi genişlet" onclick="toggleStageFocus()">${icon('expand', 15)}</button>
                            </div>
                        </div>
                        <div class="bench-svg-wrap" id="benchSvgWrap"></div>
                    </div>
                    <div class="bench-controls">
                        <div class="controls-head">${icon('gear', 13)}<span>Deney Kontrolleri</span></div>
                        <div class="controls-body" id="benchControls"></div>
                    </div>
                </main>
                <aside class="telemetry-panel" aria-label="Canlı ölçümler ve gözlem günlüğü">
                    <div class="panel-heading">
                        <span class="ph-left">${icon('sensor', 14)}<span>Canlı Sensör Telemetrisi</span></span>
                        <span class="panel-tag">Gerçek Zamanlı</span>
                    </div>
                    <div class="sensor-grid" id="sensorGrid"></div>
                    <div class="viz-box"><canvas id="telemetryCanvas"></canvas></div>
                    <div class="panel-heading">
                        <span class="ph-left">${icon('log', 14)}<span>Gözlem Günlüğü</span></span>
                        <button class="link-btn" type="button" onclick="clearLogs()">${icon('trash', 12)}<span>Temizle</span></button>
                    </div>
                    <div class="log-box" id="logBox"></div>
                </aside>
            </div>
        </div>
        <div class="nav-scrim" id="navScrim" onclick="toggleNav(false)"></div>
        <div class="modal-backdrop" id="quizModal" onclick="handleModalBackdrop(event)">
            <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalQuestion">
                <div class="modal-head">
                    <span class="modal-tag" id="modalTag">Değerlendirme Sorusu</span>
                    <button class="modal-close" type="button" aria-label="Soruyu kapat" onclick="closeQuizModal()">${icon('close', 15)}</button>
                </div>
                <h2 class="modal-question" id="modalQuestion">Soru metni...</h2>
                <div class="options-list" id="modalOptions"></div>
                <div class="feedback-box" id="modalFeedback"></div>
                <div class="modal-actions">
                    <button class="btn btn-ghost" type="button" onclick="closeQuizModal()">Tezgaha Dön</button>
                    <button class="btn btn-mint" id="nextExpBtn" type="button" style="display:none;" onclick="goToNextExperiment()">Sonraki Deneye Geç →</button>
                </div>
            </div>
        </div>`;
}

function initCommonLayout(expId) {
    CURRENT_EXP_ID = expId;
    const exp = EXPERIMENTS.find(e => e.id === expId);
    if (!exp) return;
    const mount = document.getElementById('appShell');
    if (mount && !mount.dataset.ready) {
        mount.innerHTML = buildShell(exp);
        mount.dataset.ready = '1';
    }
    const titleEl = document.getElementById('stageTitle');
    if (titleEl) titleEl.textContent = exp.title;
    renderSidebar(expId);
    showLogEmptyState();
    document.addEventListener('keydown', handleGlobalKeydown);
}

function renderSidebar(activeId) {
    const state = loadProgress();
    const list = document.getElementById('expList');
    if (!list) return;
    list.innerHTML = '';

    EXPERIMENTS.forEach(exp => {
        const isActive = activeId === exp.id;
        const isDone = !!state.completed[exp.id];
        const a = document.createElement('a');
        a.href = exp.file;
        a.className = `exp-card${isActive ? ' active' : ''}${isDone ? ' completed' : ''}`;
        if (isActive) a.setAttribute('aria-current', 'page');
        a.innerHTML = `
            <span class="exp-icon" style="color:${EXP_COLORS[exp.id]}; background:${hexToRgba(EXP_COLORS[exp.id], 0.12)}; border-color:${hexToRgba(EXP_COLORS[exp.id], 0.22)};">${icon(EXP_ICONS[exp.id], 17)}</span>
            <span class="exp-info">
                <span class="exp-title">${exp.title}</span>
                <span class="exp-grade">${exp.grade}</span>
            </span>
            ${isDone ? `<span class="exp-check" aria-label="Tamamlandı">${icon('check', 11)}</span>` : ''}
        `;
        list.appendChild(a);
    });

    const doneCount = EXPERIMENTS.filter(e => state.completed[e.id]).length;
    const pct = Math.round((doneCount / EXPERIMENTS.length) * 100);
    const scoreEl = document.getElementById('totalScore');
    const countEl = document.getElementById('completedCount');
    const pctEl = document.getElementById('progressPct');
    const fillEl = document.getElementById('progressFill');

    if (scoreEl) scoreEl.textContent = `${state.score} Puan`;
    if (countEl) countEl.textContent = `${doneCount} / ${EXPERIMENTS.length} Deney Tamamlandı`;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (fillEl) fillEl.style.width = `${pct}%`;

    const cta = document.getElementById('quizCtaBtn');
    if (cta) {
        if (pageInteracted && !state.completed[activeId]) {
            cta.classList.add('ready');
        } else {
            cta.classList.remove('ready');
        }
    }
}

function markInteracted() {
    if (!pageInteracted) {
        pageInteracted = true;
        renderSidebar(CURRENT_EXP_ID);
    }
}

function showLogEmptyState() {
    const box = document.getElementById('logBox');
    if (box && !box.children.length) {
        box.innerHTML = '<div class="log-empty">Henüz gözlem kaydı yok. Tezgahı kullanmaya başlayın.</div>';
    }
}

function addLog(msg, type = 'info') {
    const box = document.getElementById('logBox');
    if (!box) return;
    const empty = box.querySelector('.log-empty');
    if (empty) empty.remove();
    const now = new Date();
    const t = now.toLocaleTimeString('tr-TR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const div = document.createElement('div');
    div.className = `log-item ${type}`;
    div.innerHTML = `<span class="log-time">${t}</span><span class="log-msg">${msg}</span>`;
    box.prepend(div);
    while (box.children.length > 25) box.removeChild(box.lastChild);
}

function clearLogs() {
    const box = document.getElementById('logBox');
    if (!box) return;
    box.innerHTML = '';
    showLogEmptyState();
}

/* === DEĞERLENDİRME SORUSU MODALI === */
function openQuizModal() {
    const exp = EXPERIMENTS.find(e => e.id === CURRENT_EXP_ID);
    if (!exp) return;

    lastFocusedEl = document.activeElement;
    document.getElementById('modalTag').textContent = `${exp.title} • Değerlendirme`;
    document.getElementById('modalQuestion').textContent = exp.quiz.question;
    renderQuizOptions(exp);

    const fb = document.getElementById('modalFeedback');
    fb.className = 'feedback-box';
    fb.innerHTML = '';
    document.getElementById('nextExpBtn').style.display = 'none';
    document.getElementById('quizModal').classList.add('open');
    document.body.classList.add('modal-open');
    const first = document.querySelector('#modalOptions .option-btn');
    if (first) first.focus();
}

function renderQuizOptions(exp) {
    const optsWrap = document.getElementById('modalOptions');
    optsWrap.innerHTML = '';
    exp.quiz.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        btn.textContent = `${String.fromCharCode(65 + idx)}) ${optText}`;
        btn.onclick = () => checkAnswer(idx, btn);
        optsWrap.appendChild(btn);
    });
}

function checkAnswer(selectedIdx, btnEl) {
    const exp = EXPERIMENTS.find(e => e.id === CURRENT_EXP_ID);
    const allBtns = document.querySelectorAll('#modalOptions .option-btn');
    allBtns.forEach(b => b.disabled = true);

    const fb = document.getElementById('modalFeedback');
    const state = loadProgress();

    if (selectedIdx === exp.quiz.correct) {
        btnEl.classList.add('correct');
        const alreadyDone = !!state.completed[exp.id];
        fb.className = 'feedback-box show ok';
        fb.innerHTML = alreadyDone
            ? `<strong>Doğru Cevap</strong><br>${exp.quiz.explanation}<span class="feedback-note">Bu deney daha önce tamamlandı; puan tekrar eklenmedi.</span>`
            : `<strong>Doğru Cevap (+20 Puan)</strong><br>${exp.quiz.explanation}`;
        if (!alreadyDone) {
            state.completed[exp.id] = true;
            state.score += 20;
            saveProgress(state);
            renderSidebar(CURRENT_EXP_ID);
            addLog(`"${exp.title}" değerlendirme sorusu doğru yanıtlandı (+20 Puan).`, 'ok');
        }
    } else {
        btnEl.classList.add('wrong');
        allBtns[exp.quiz.correct].classList.add('correct');
        fb.className = 'feedback-box show err';
        fb.innerHTML = `<strong>Yanlış Cevap</strong><br>${exp.quiz.explanation}<button class="btn btn-ghost btn-retry" type="button" onclick="retryQuiz()">Tekrar Dene</button>`;
    }

    const nextBtn = document.getElementById('nextExpBtn');
    const curIdx = EXPERIMENTS.findIndex(e => e.id === CURRENT_EXP_ID);
    const nextExp = EXPERIMENTS[(curIdx + 1) % EXPERIMENTS.length];
    nextBtn.textContent = `Sonraki: ${nextExp.title.split('&')[0].trim()} →`;
    nextBtn.style.display = 'inline-flex';
}

function retryQuiz() {
    const exp = EXPERIMENTS.find(e => e.id === CURRENT_EXP_ID);
    if (!exp) return;
    renderQuizOptions(exp);
    const fb = document.getElementById('modalFeedback');
    fb.className = 'feedback-box';
    fb.innerHTML = '';
    document.getElementById('nextExpBtn').style.display = 'none';
    const first = document.querySelector('#modalOptions .option-btn');
    if (first) first.focus();
}

function closeQuizModal() {
    const modal = document.getElementById('quizModal');
    if (!modal) return;
    modal.classList.remove('open');
    document.body.classList.remove('modal-open');
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') lastFocusedEl.focus();
}

function handleModalBackdrop(e) {
    if (e.target === e.currentTarget) closeQuizModal();
}

function toggleStageFocus(force) {
    const on = typeof force === 'boolean' ? force : !document.body.classList.contains('stage-focus');
    document.body.classList.toggle('stage-focus', on);
    const btn = document.getElementById('stageFocusBtn');
    if (btn) {
        const label = on ? 'Sahneyi küçült' : 'Sahneyi genişlet';
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
        btn.innerHTML = icon(on ? 'collapse' : 'expand', 15);
    }
    window.dispatchEvent(new Event('resize'));
}

function toggleNav(force) {
    const on = typeof force === 'boolean' ? force : !document.body.classList.contains('nav-open');
    document.body.classList.toggle('nav-open', on);
    const btn = document.getElementById('navToggle');
    if (btn) btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) {
        const first = document.querySelector('#expList .exp-card');
        if (first) first.focus();
    } else if (btn) {
        btn.focus();
    }
}

function handleGlobalKeydown(e) {
    const modal = document.getElementById('quizModal');
    const modalOpen = !!modal && modal.classList.contains('open');
    const src = e.target && e.target.closest ? e.target : document.activeElement;
    const hit = src && src.closest ? src.closest('.svg-hit') : null;
    if (hit && (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar')) {
        e.preventDefault();
        hit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return;
    }
    if (e.key === 'Escape') {
        if (modalOpen) { closeQuizModal(); return; }
        if (document.body.classList.contains('nav-open')) { toggleNav(false); return; }
        if (document.body.classList.contains('stage-focus')) { toggleStageFocus(false); return; }
    }
    if (modalOpen && e.key === 'Tab') {
        const focusables = modal.querySelectorAll('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
}

function goToNextExperiment() {
    const curIdx = EXPERIMENTS.findIndex(e => e.id === CURRENT_EXP_ID);
    const nextExp = EXPERIMENTS[(curIdx + 1) % EXPERIMENTS.length];
    window.location.href = nextExp.file;
}

/* === CANVAS ROUNDRECT POLYFILL === */
function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(x, y, w, h, r);
    } else {
        ctx.rect(x, y, w, h);
    }
    ctx.fill();
}
