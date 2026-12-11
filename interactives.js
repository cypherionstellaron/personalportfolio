/** Portfolio behavior: theme, avatar, hero, navigation, cards, cursor. */

const THEME_STORAGE_KEY = 'portfolio-theme';
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const PIXEL_COLORS = ['#4d9de0', '#ff7a3d', '#f4f1e8'];
const ROLES = ['Student', 'Yearner', 'Yapper', 'Gamer', 'Builder', 'Designer', 'Noobie'];

const hasSource = (img) => (img.getAttribute('src') || '').trim() !== '';
const randomFrom = (list) => list[Math.floor(Math.random() * list.length)];

/* Theme */

/** Switches between dark and light themes and remembers the choice. */
function initThemeToggle() {
    const root = document.documentElement;
    const buttons = document.querySelectorAll('.theme-opt');

    const sync = () => {
        const current = root.dataset.theme === 'light' ? 'light' : 'dark';
        buttons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.theme === current)));
    };

    const apply = (theme) => {
        root.dataset.theme = theme;
        try { localStorage.setItem(THEME_STORAGE_KEY, theme); } catch (e) { /* storage unavailable */ }
        sync();
    };

    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            const next = btn.dataset.theme;
            const current = root.dataset.theme === 'light' ? 'light' : 'dark';
            if (next === current || root.classList.contains('theme-wiping')) return;
            wipeTheme(next, () => apply(next));
        });
    });

    sync();
}

/** Sweeps a divider across the screen: new theme behind it, old theme ahead of it. */
function wipeTheme(next, apply) {
    const root = document.documentElement;
    if (prefersReducedMotion || !document.startViewTransition) {
        apply();
        return;
    }

    root.classList.add('theme-wiping');
    const transition = document.startViewTransition(apply);

    transition.ready.then(() => {
        const toLight = next === 'light';
        const width = window.innerWidth;
        const timing = { duration: 900, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'both' };

        root.animate(
            { clipPath: [toLight ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)', 'inset(0 0 0 0)'] },
            { ...timing, pseudoElement: '::view-transition-new(root)' }
        );
        root.animate(
            { transform: toLight ? ['translateX(0)', `translateX(${width}px)`] : [`translateX(${width}px)`, 'translateX(0)'] },
            { ...timing, pseudoElement: '::view-transition-group(theme-divider)' }
        );
    }).catch(() => { /* transition skipped; the theme is already applied */ });

    transition.finished.finally(() => root.classList.remove('theme-wiping'));
}

/* Image fallbacks */

/* Pixel avatar */

const AVATAR_PALETTE = {
    O: '#1b1f4a',
    H: '#4a3226', h: '#6b4a38',
    S: '#f0b48a', s: '#d99a72', C: '#e98f7a',
    E: '#1b1f4a',
    T: '#15151c', t: '#2e2e3a', W: '#d9d9e2',
    P: '#384a8f',
    B: '#f4f1e8',
};

const AVATAR_MAP = [
    '.....OOOOOOOO.....',
    '...OOHHHHHHHHOO...',
    '..OHHHHhhHHHHHHO..',
    '..OHHHHHHHHHHHHO..',
    '..OHHSSSSSSSSHHO..',
    '..OHSSSSSSSSSsHO..',
    '..OSSSSSSSSSSSsO..',
    '..OSSSESSSSESSsO..',
    '..OSSSESSSSESSsO..',
    '..OSCSSSSSSSSCsO..',
    '..OSSSSSSSSSSSsO..',
    '...OOSSSSSSSSOO...',
    '....OOOOOOOOOO....',
    '...OTTTWTTWTTTO...',
    '...OTTtWTTWtTTO...',
    '...OTttttttttTO...',
    '...OSSTTTTTTSSO...',
    '...OOOOTTTTOOOO...',
    '....OPPPPPPPPO....',
    '....OPPPOOPPPO....',
    '....OBBBOOBBBO....',
    '....OOOO..OOOO....',
];

/** Shows a skeleton over a box until its image loads. */
function trackImage(img, box) {
    if (!img || !box || !hasSource(img)) return;
    if (img.complete) {
        box.classList.remove('is-loading');
        return;
    }
    box.classList.add('is-loading');
    const done = () => box.classList.remove('is-loading');
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
}

/** Adds loading skeletons to project and dialog images. */
function initImageSkeletons() {
    ['.project-thumb'].forEach(selector => {
        document.querySelectorAll(selector).forEach(box => trackImage(box.querySelector('img'), box));
    });
}

/** Builds the 3D pixel avatar from AVATAR_MAP and turns it toward the pointer. */
function initPixelAvatar() {
    const host = document.getElementById('pixel-avatar');
    if (!host) return;

    const LAYERS = 20, GAP = 2;
    const NS = 'http://www.w3.org/2000/svg';
    const W = AVATAR_MAP[0].length, H = AVATAR_MAP.length;

    const shade = (hex, k) => '#' + [1, 3, 5]
        .map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

    let eyes = [];
    const makeLayer = (k, isFront) => {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('class', 'avatar-layer');
        svg.setAttribute('aria-hidden', 'true');
        const add = (x, y, w, ch) => {
            const r = document.createElementNS(NS, 'rect');
            r.setAttribute('x', x); r.setAttribute('y', y);
            r.setAttribute('width', w + 0.02); r.setAttribute('height', 1.02);
            r.setAttribute('fill', k === 1 ? AVATAR_PALETTE[ch] : shade(AVATAR_PALETTE[ch], k));
            svg.appendChild(r);
            return r;
        };
        AVATAR_MAP.forEach((row, y) => {
            let x = 0;
            while (x < W) {
                const ch = row[x];
                if (ch === '.') { x++; continue; }
                let end = x + 1;
                if (ch !== 'E') while (end < W && row[end] === ch) end++;
                const r = add(x, y, end - x, ch);
                if (isFront && ch === 'E') eyes.push(r);
                x = end;
            }
        });
        return svg;
    };

    const stack = document.createElement('div');
    stack.className = 'avatar-stack';
    for (let i = 0; i < LAYERS; i++) {
        const front = i === LAYERS - 1;
        const layer = makeLayer(front ? 1 : 0.55, front);
        layer.style.transform = `translateZ(${(i - (LAYERS - 1) / 2) * GAP}px)`;
        stack.appendChild(layer);
    }
    host.appendChild(stack);

    if (!prefersReducedMotion) {
        setInterval(() => {
            eyes.forEach(e => e.setAttribute('height', 0.2));
            setTimeout(() => eyes.forEach(e => e.setAttribute('height', 1.02)), 120);
        }, 4000);
    }

    const clamp = (v, max) => Math.max(-max, Math.min(max, v));
    let goalY = null, goalX = null, ry = 0, rx = -6;

    document.addEventListener('pointermove', (e) => {
        const box = stack.getBoundingClientRect();
        const dx = (e.clientX - (box.left + box.width / 2)) / (window.innerWidth / 2);
        const dy = (e.clientY - (box.top + box.height / 2)) / (window.innerHeight / 2);
        goalY = clamp(dx, 1) * 32;
        goalX = -6 - clamp(dy, 1) * 14;
    });
    document.documentElement.addEventListener('pointerleave', () => { goalY = goalX = null; });

    const frame = (t) => {
        const idle = prefersReducedMotion ? 0 : Math.sin(t / 1000) * 22;
        const away = window.scrollY > 40;
        ry += ((away ? 0 : (goalY ?? idle)) - ry) * 0.1;
        rx += ((away ? 0 : (goalX ?? -6)) - rx) * 0.1;
        stack.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}

/** Sets the hero greeting from the visitor's local time. */
function initGreeting() {
    const el = document.getElementById('greeting');
    if (!el) return;

    const hour = new Date().getHours();
    el.textContent =
        hour < 5 ? 'Hello, night owl!' :
        hour < 12 ? 'Good morning!' :
        hour < 18 ? 'Good afternoon!' :
        'Good evening!';
}

/** Shows the pixel-curtain intro until the page has loaded, then fills the status meters. */
function initIntro() {
    const intro = document.getElementById('intro');
    const grid = document.getElementById('intro-grid');
    const root = document.documentElement;
    const fillMeters = () => document.querySelectorAll('.meter').forEach(el => el.classList.add('animate'));

    if (!intro || !grid || prefersReducedMotion) {
        if (intro) intro.remove();
        fillMeters();
        return;
    }

    const SIZE = 56;
    const cols = Math.ceil(window.innerWidth / SIZE);
    const rows = Math.ceil(window.innerHeight / SIZE);
    grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    grid.style.gridTemplateRows = `repeat(${rows}, 1fr)`;

    const frag = document.createDocumentFragment();
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            const cell = document.createElement('span');
            cell.className = 'intro-cell';
            cell.style.setProperty('--d', `${(((x + y) / (cols + rows)) * 0.5 + Math.random() * 0.1).toFixed(2)}s`);
            frag.appendChild(cell);
        }
    }
    grid.appendChild(frag);

    root.classList.add('intro-lock');

    const HOLD_MS = 1100;
    const MAX_WAIT_MS = 6000;
    const DISSOLVE_MS = 1100;
    const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    const pageReady = Promise.all([
        document.readyState === 'complete'
            ? Promise.resolve()
            : new Promise(resolve => window.addEventListener('load', resolve, { once: true })),
        document.fonts ? document.fonts.ready : Promise.resolve(),
    ]);

    Promise.all([wait(HOLD_MS), Promise.race([pageReady, wait(MAX_WAIT_MS)])]).then(() => {
        intro.classList.add('is-leaving');
        fillMeters();
        setTimeout(() => {
            intro.classList.add('is-done');
            root.classList.remove('intro-lock');
        }, DISSOLVE_MS);
    });
}

/** Cycles through the role words in the hero. */
function initRoleCycler() {
    const word = document.getElementById('role-word');
    if (!word) return;

    if (prefersReducedMotion) {
        word.textContent = ROLES.join(', ');
        return;
    }

    let index = 0;
    setInterval(() => {
        word.classList.add('is-fading');
        setTimeout(() => {
            index = (index + 1) % ROLES.length;
            word.textContent = ROLES[index];
            word.classList.remove('is-fading');
        }, 300);
    }, 2600);
}

/** Controls the favorite-song player. */
function initMusicPlayer() {
    const button = document.getElementById('music-toggle');
    const audio = document.getElementById('favorite-song');
    if (!button || !audio) return;

    const row = button.closest('.music-row');
    const setPlaying = (isPlaying) => {
        button.classList.toggle('is-playing', isPlaying);
        if (row) row.classList.toggle('is-playing', isPlaying);
        document.documentElement.classList.toggle('is-dancing', isPlaying);
        document.dispatchEvent(new CustomEvent('dance', { detail: isPlaying }));
        button.setAttribute('aria-label', isPlaying ? 'Pause favorite song' : 'Play favorite song');
    };

    button.addEventListener('click', () => {
        if (audio.paused) audio.play().catch(() => setPlaying(false));
        else audio.pause();
    });

    audio.addEventListener('play', () => setPlaying(true));
    audio.addEventListener('pause', () => setPlaying(false));
    audio.addEventListener('ended', () => setPlaying(false));
    audio.addEventListener('error', () => {
        console.error('Audio failed to load. Check that audio/celestial.mp3 exists and the filename matches exactly.');
        setPlaying(false);
    });
}

/* Navigation */

/** Handles the nav menu, its mobile popover and the active section. */
function initTopMenu() {
    const menu = document.getElementById('site-menu');
    if (!menu) return;

    const toggle = menu.querySelector('.menu-toggle');
    const navButtons = menu.querySelectorAll('.nav-btn');

    const setOpen = (isOpen) => {
        menu.classList.toggle('is-open', isOpen);
        toggle.setAttribute('aria-expanded', String(isOpen));
        toggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    };

    toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
    document.addEventListener('pointerdown', (e) => { if (!menu.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && menu.classList.contains('is-open')) {
            setOpen(false);
            toggle.focus();
        }
    });

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = document.getElementById(btn.dataset.target);
            if (target) target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            setOpen(false);
        });
    });

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            navButtons.forEach(btn => {
                const isActive = btn.dataset.target === entry.target.id;
                btn.classList.toggle('active', isActive);
                if (isActive) btn.setAttribute('aria-current', 'true');
                else btn.removeAttribute('aria-current');
            });
        });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    navButtons.forEach(btn => {
        const section = document.getElementById(btn.dataset.target);
        if (section) observer.observe(section);
    });
}

/** Scrolls to the top when the logo is used. */
function initBrandScrollTop() {
    const brand = document.getElementById('brand-mark');
    if (!brand) return;

    const toTop = () => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    brand.addEventListener('click', toTop);
    brand.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toTop();
        }
    });
}

/* Links */

const MAINTENANCE_MESSAGE = 'The project is currently on maintenance';

/** Shows a short message at the bottom of the screen. */
function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('is-visible'), 2800);
}

/** Opens project links in a new tab, or shows a maintenance notice when a project has no link. */
function initExternalLinks() {
    document.querySelectorAll('[data-url], .project-link').forEach(btn => {
        btn.addEventListener('click', () => {
            const url = (btn.dataset.url || '').trim();
            if (url && url !== '#') window.open(url, '_blank', 'noopener');
            else showToast(MAINTENANCE_MESSAGE);
        });
    });

    const emailBtn = document.getElementById('email-btn');
    if (emailBtn) {
        emailBtn.addEventListener('click', () => {
            window.location.href = `mailto:${emailBtn.dataset.mailto}`;
        });
    }
}

/* Project sheet */

/** Opens the project details dialog. */
function initProjectSheet() {
    const sheet = document.getElementById('project-sheet');
    if (!sheet) return;

    const imgEl = document.getElementById('sheet-img');
    const titleEl = document.getElementById('sheet-title');
    const descEl = document.getElementById('sheet-desc');
    const featuresEl = document.getElementById('sheet-features');
    const storyEl = document.getElementById('sheet-story');

    function openFor(card) {
        const thumbImg = card.querySelector('.project-thumb img');
        const title = card.querySelector('.project-title');
        const desc = card.querySelector('.project-desc');

        titleEl.textContent = title ? title.textContent.trim() : '';
        descEl.textContent = desc ? desc.textContent.replace(/\s+/g, ' ').trim() : '';
        storyEl.textContent = card.dataset.story || '';

        if (thumbImg) {
            imgEl.src = thumbImg.getAttribute('src') || '';
            trackImage(imgEl, imgEl.parentElement);
            imgEl.alt = thumbImg.getAttribute('alt') || '';
            imgEl.parentElement.style.display = '';
        } else {
            imgEl.parentElement.style.display = 'none';
        }

        featuresEl.replaceChildren(
            ...(card.dataset.features || '')
                .split('|')
                .map(f => f.trim())
                .filter(Boolean)
                .map(f => {
                    const li = document.createElement('li');
                    li.textContent = f;
                    return li;
                })
        );

        sheet.showModal();
    }

    document.querySelectorAll('.project-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (!e.target.closest('button')) openFor(card);
        });
        card.querySelector('.project-details').addEventListener('click', () => openFor(card));
    });

    document.getElementById('sheet-close').addEventListener('click', () => sheet.close());
    sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
}

/* Hero extras */

/** Places small floating pixels around the avatar. */
function spawnPixels() {
    const field = document.getElementById('pixel-field');
    if (!field) return;

    const spots = [[8, 22], [88, 14], [94, 58], [4, 66], [76, 90], [20, 92], [50, 2]];
    spots.forEach(([left, top], i) => {
        const bit = document.createElement('span');
        const size = i % 3 === 0 ? 12 : 8;
        bit.className = 'pixel-bit';
        Object.assign(bit.style, {
            left: `${left}%`,
            top: `${top}%`,
            width: `${size}px`,
            height: `${size}px`,
            background: PIXEL_COLORS[i % 2],
            animationDelay: `${(i * 0.7).toFixed(1)}s`,
            animationDuration: `${5 + (i % 3)}s`,
        });
        field.appendChild(bit);
    });
}

/** Moves the hero light with the pointer. */
function initHeroGlow() {
    const hero = document.getElementById('hero');
    const glow = hero && hero.querySelector('.hero-glow');
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!glow || !canHover || prefersReducedMotion) return;

    hero.addEventListener('pointermove', (e) => {
        const box = hero.getBoundingClientRect();
        glow.style.setProperty('--gx', `${(((e.clientX - box.left) / box.width) * 100).toFixed(1)}%`);
        glow.style.setProperty('--gy', `${(((e.clientY - box.top) / box.height) * 100).toFixed(1)}%`);
    });
}

/* Scroll reveal */

/** Eases blocks in the first time they scroll into view. */
function initScrollReveal() {
    const targets = Array.from(document.querySelectorAll(
        '.sec-head, .about-text, .info-card, .skills-list, .edu-card, .ach-list, .project-card, .tl-item, .contact-list, .status'
    ));
    if (prefersReducedMotion) return;

    targets.forEach((el, i) => {
        el.classList.add('reveal');
        el.style.transitionDelay = `${(i % 3) * 0.07}s`;
    });

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            el.classList.add('in');
            observer.unobserve(el);
            const done = () => {
                el.classList.remove('reveal', 'in');
                el.style.removeProperty('transition-delay');
            };
            el.addEventListener('transitionend', (e) => { if (e.propertyName === 'translate') done(); }, { once: true });
            setTimeout(done, 1400);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    targets.forEach(el => observer.observe(el));
}

/* Buttons that scroll to a section */

/** Scrolls to the section named in data-scroll. */
function initScrollButtons() {
    document.querySelectorAll('[data-scroll]').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = document.getElementById(btn.dataset.scroll);
            if (target) target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        });
    });
}

/* Info card: photo and tilt */

/** Draws the flat head-and-shoulders photo on the student card. */
function initIdPhoto() {
    const svg = document.getElementById('id-photo-svg');
    if (!svg) return;

    const NS = 'http://www.w3.org/2000/svg';
    const rect = (parent, x, y, w, h, fill, cls) => {
        const r = document.createElementNS(NS, 'rect');
        r.setAttribute('x', x);
        r.setAttribute('y', y);
        r.setAttribute('width', w + 0.02);
        r.setAttribute('height', h + 0.02);
        r.setAttribute('fill', fill);
        if (cls) r.setAttribute('class', cls);
        parent.appendChild(r);
        return r;
    };

    const figure = document.createElementNS(NS, 'g');
    figure.setAttribute('class', 'id-figure');
    svg.appendChild(figure);

    const rows = AVATAR_MAP.slice(0, 17);
    const eyes = [];

    rows.forEach((row, y) => {
        let x = 0;
        while (x < row.length) {
            const ch = row[x];
            if (ch === '.') { x++; continue; }

            if (ch === 'E') {
                rect(figure, x, y, 1, 1, AVATAR_PALETTE.S);
                if (rows[y - 1] && rows[y - 1][x] === 'E') { x++; continue; }
                eyes.push([x, y]);
                x++;
                continue;
            }

            let end = x + 1;
            while (end < row.length && row[end] === ch) end++;
            rect(figure, x, y, end - x, 1, AVATAR_PALETTE[ch]);
            x = end;
        }
    });

    eyes.forEach(([x, y]) => rect(figure, x, y, 1, 2, AVATAR_PALETTE.E, 'id-eye'));
}

/** Tilts the student card toward the pointer. */
function initInfoCardTilt() {
    const card = document.querySelector('.info-card');
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!card || !canHover || prefersReducedMotion) return;

    const MAX_X = 6, MAX_Y = 8;
    const reset = () => {
        card.classList.remove('is-tilting');
        ['--rx', '--ry', '--mx', '--my'].forEach(v => card.style.removeProperty(v));
    };

    card.addEventListener('pointermove', (e) => {
        const box = card.getBoundingClientRect();
        const px = (e.clientX - box.left) / box.width;
        const py = (e.clientY - box.top) / box.height;
        card.style.setProperty('--rx', `${((0.5 - py) * 2 * MAX_X).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${((px - 0.5) * 2 * MAX_Y).toFixed(2)}deg`);
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        card.classList.add('is-tilting');
    });
    card.addEventListener('pointerleave', reset);
}

/* ID card flip */

/** Flips the student card on tap or click. Links on the card still work normally. */
function initInfoCardFlip() {
    const card = document.querySelector('.info-card');
    if (!card) return;

    const front = card.querySelector('.id-front');
    const back = card.querySelector('.id-back');
    const button = card.querySelector('.id-flip-btn');

    card.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        if (String(window.getSelection())) return;
        const flipped = card.classList.toggle('is-flipped');
        front.inert = flipped;
        back.inert = !flipped;
        button.setAttribute('aria-pressed', String(flipped));
    });
}

/* ID card QR */

/** Draws a decorative QR-style pattern on the back of the student card. */
function initIdQr() {
    const svg = document.getElementById('id-qr');
    if (!svg) return;

    const N = 21;
    let seed = 2504821;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const inFinder = (x, y, fx, fy) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7;
    const finders = [[0, 0], [N - 7, 0], [0, N - 7]];

    let d = '';
    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
            const f = finders.find(([fx, fy]) => inFinder(x, y, fx, fy));
            let on;
            if (f) {
                const lx = x - f[0], ly = y - f[1];
                const ring = Math.min(lx, ly, 6 - lx, 6 - ly);
                on = ring !== 1;
            } else {
                const nearFinder = finders.some(([fx, fy]) => inFinder(x, y, fx - 1, fy - 1) || inFinder(x, y, fx + 1, fy + 1));
                on = !nearFinder && rand() > 0.52;
            }
            if (on) d += `M${x} ${y}h1v1h-1z`;
        }
    }
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
}

/* Exploded view */

/**
 * A copy of the hero avatar lifts off from its place in the hero as you scroll, then drifts
 * across the page behind the content. It splits into its parts (hair, face, body, legs) and
 * spreads its depth layers apart mid-section, then reassembles at each section boundary.
 */
function initExplodedAvatar() {
    if (prefersReducedMotion) return;

    const host = document.getElementById('pixel-avatar');
    const hero = document.getElementById('hero');
    if (!host || !hero) return;

    const NS = 'http://www.w3.org/2000/svg';
    const W = AVATAR_MAP[0].length, H = AVATAR_MAP.length;
    const LAYERS = 6, GAP = 5;
    const PARTS = [[0, 4], [4, 9], [13, 5], [18, 4]];
    const SPREAD = [-1.35, -0.45, 0.45, 1.35];
    const SECTIONS = 6;      // assemble/explode cycles across the whole page
    const SWAY = 38;         // degrees the avatar turns either side of facing forward
    const SWAYS = 2.5;       // sway cycles from top to bottom of the page
    const LAPS = 3;          // times it crosses the screen sideways
    const MARGIN = 12;
    const LIFT = 0.8;        // fraction of the hero height over which it lifts off
    const IDLE_MS = 7000;    // pause between idle reactions

    // Mini icons above the head: pixel grids, colors and the body reaction that goes with each.
    const EMOTE_COLORS = { r: '#ff6b8b', w: '#fff4f6', y: '#ffd23f', o: '#ff7a3d', b: '#4d9de0', g: '#c9c9d6', z: '#8fb8ff' };
    const EMOTES = {
        heart: { react: 'hop', grid: ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'] },
        star: { react: 'squish', grid: ['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'] },
        bulb: { react: 'hop', grid: ['..yyy..', '.yyyyy.', '.ywyyy.', '.yyyyy.', '..yyy..', '..ggg..', '...g...'] },
        bolt: { react: 'wiggle', grid: ['....oo.', '...oo..', '..oooo.', '....oo.', '...oo..', '..o....'] },
        note: { react: 'wiggle', grid: ['..bbbb.', '..b..b.', '..b..b.', '..b..b.', 'bbb.bbb', 'bbb.bbb'] },
        sparkle: { react: 'squish', grid: ['...y...', '..yyy..', 'yyywyyy', '..yyy..', '...y...'] },
        zzz: { react: 'sleepy', grid: ['zzzzz', '...z.', '..z..', '.z...', 'zzzzz'] },
    };
    const SECTION_EMOTES = { about: 'sparkle', skills: 'bolt', academic: 'star', projects: 'bulb', journey: 'note', contact: 'heart' };
    const IDLE_EMOTES = ['heart', 'note', 'zzz', 'sparkle'];
    const DANCE_EMOTES = ['note', 'heart', 'note', 'sparkle'];
    const DANCE_EMOTE_MS = 2800;

    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    const ease = (t) => t * t * (3 - 2 * t);
    const lerp = (a, b, t) => a + (b - a) * t;
    const pingPong = (t) => 1 - Math.abs((t % 2) - 1);

    const shade = (hex, k) => '#' + [1, 3, 5]
        .map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

    const makeLayer = (top, rows, k) => {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', `0 ${top} ${W} ${rows}`);
        svg.setAttribute('class', 'xv-layer');
        for (let y = top; y < top + rows; y++) {
            const row = AVATAR_MAP[y];
            let x = 0;
            while (x < W) {
                const ch = row[x];
                if (ch === '.') { x++; continue; }
                let end = x + 1;
                if (ch !== 'E') while (end < W && row[end] === ch) end++;
                const r = document.createElementNS(NS, 'rect');
                r.setAttribute('x', x); r.setAttribute('y', y);
                r.setAttribute('width', end - x + 0.02); r.setAttribute('height', 1.02);
                r.setAttribute('fill', k === 1 ? AVATAR_PALETTE[ch] : shade(AVATAR_PALETTE[ch], k));
                svg.appendChild(r);
                x = end;
            }
        }
        return svg;
    };

    const root = document.createElement('div');
    root.className = 'xv';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '<div class="xv-dance"><div class="xv-react"><span class="xv-axis"></span><div class="xv-rig"></div></div></div>';
    const react = root.querySelector('.xv-react');
    const rig = root.querySelector('.xv-rig');
    const axis = root.querySelector('.xv-axis');

    const emote = document.createElement('div');
    emote.className = 'xv-emote';
    emote.setAttribute('aria-hidden', 'true');
    emote.innerHTML = '<div class="xv-emote-slot"><div class="xv-emote-icon"></div></div>';
    const emoteIcon = emote.querySelector('.xv-emote-icon');

    const parts = PARTS.map(([top, rows]) => {
        const part = document.createElement('div');
        part.className = 'xv-part';
        part.style.top = `${(top / H) * 100}%`;
        part.style.height = `${(rows / H) * 100}%`;
        const layers = [];
        for (let i = 0; i < LAYERS; i++) {
            const layer = makeLayer(top, rows, i === LAYERS - 1 ? 1 : 0.55);
            part.appendChild(layer);
            layers.push(layer);
        }
        rig.appendChild(part);
        return { part, layers };
    });
    document.body.prepend(root, emote);

    // Smoothed values that follow the scroll position.
    const state = { x: 0, e: 0, ry: 0 };
    let running = false;

    const pageProgress = () => {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        return clamp01(window.scrollY / max);
    };

    const goals = () => {
        const p = pageProgress();
        const w = root.offsetWidth;
        const room = Math.max(0, window.innerWidth - w - MARGIN * 2);
        return {
            x: MARGIN + w / 2 + pingPong(p * LAPS) * room,
            e: Math.pow(Math.sin(p * SECTIONS * Math.PI), 2),
            ry: Math.sin(p * SWAYS * Math.PI * 2) * SWAY,
        };
    };

    const liftAmount = () => ease(clamp01(window.scrollY / Math.max(1, hero.offsetHeight * LIFT)));

    const sections = Object.keys(SECTION_EMOTES)
        .map(id => ({ el: document.getElementById(id), emote: SECTION_EMOTES[id] }))
        .filter(s => s.el);
    let emoteTimer, danceTimer, currentSection = -1, dancing = false;

    /** Pops an icon above the head and plays its matching body reaction. */
    const showEmote = (name) => {
        const item = EMOTES[name];
        if (!item) return;
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', `0 0 ${item.grid[0].length} ${item.grid.length}`);
        svg.setAttribute('class', 'xv-emote-art');
        item.grid.forEach((row, y) => [...row].forEach((ch, x) => {
            if (ch === '.') return;
            const r = document.createElementNS(NS, 'rect');
            r.setAttribute('x', x); r.setAttribute('y', y);
            r.setAttribute('width', 1.02); r.setAttribute('height', 1.02);
            r.setAttribute('fill', EMOTE_COLORS[ch]);
            svg.appendChild(r);
        }));
        emoteIcon.replaceChildren(svg);
        emote.classList.remove('is-up'); void emote.offsetWidth; emote.classList.add('is-up');

        react.className = 'xv-react';
        void react.offsetWidth;
        react.classList.add(`react-${item.react}`);
        clearTimeout(emoteTimer);
        emoteTimer = setTimeout(() => { if (!dancing) emote.classList.remove('is-up'); }, 2600);
    };

    /** Reacts when a new section reaches the middle of the screen. */
    const watchSection = (lift) => {
        if (lift < 0.3) {
            currentSection = -1;
            emote.classList.remove('is-up');
            return;
        }
        if (lift < 0.6) return;
        const middle = window.innerHeight / 2;
        let idx = -1;
        sections.forEach((s, i) => { if (s.el.getBoundingClientRect().top <= middle) idx = i; });
        if (idx === currentSection) return;
        currentSection = idx;
        if (idx >= 0) showEmote(sections[idx].emote);
    };

    setInterval(() => {
        if (dancing || document.hidden || liftAmount() < 0.8 || emote.classList.contains('is-up')) return;
        showEmote(randomFrom(IDLE_EMOTES));
    }, IDLE_MS);

    const paint = () => {
        const w = root.offsetWidth, h = root.offsetHeight;
        const lift = liftAmount();
        const fade = clamp01(lift * 3.5);

        // Where the hero avatar currently is on screen: the point it lifts off from.
        const box = host.getBoundingClientRect();
        const scale = lerp((host.clientWidth * 0.74 * H / W) / h, 1, lift);
        const cx = lerp(box.left + box.width / 2, state.x, lift);
        const cy = lerp(box.top + box.height / 2, window.innerHeight / 2, lift);

        const e = state.e * lift;
        root.style.transform = `translate3d(${(cx - w / 2).toFixed(1)}px, ${(cy - h / 2).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        rig.style.transform = `rotateX(${(-8 * lift).toFixed(1)}deg) rotateY(${(state.ry * lift).toFixed(1)}deg)`;
        axis.style.opacity = (e * 0.9).toFixed(2);

        const resting = document.documentElement.dataset.theme === 'light' ? 0.28 : 0.2;
        root.style.opacity = (fade * lerp(1, resting, lift)).toFixed(3);
        host.style.opacity = (1 - fade).toFixed(3);

        parts.forEach(({ part, layers }, i) => {
            part.style.transform = `translate3d(0, ${(SPREAD[i] * e * h * 0.16).toFixed(1)}px, 0)`;
            layers.forEach((layer, j) => {
                const z = (j - (LAYERS - 1) / 2) * GAP * (1 + e * 2.4);
                layer.style.transform = `translateZ(${z.toFixed(1)}px)`;
            });
        });

        const headY = cy - (h * scale) / 2 + SPREAD[0] * e * h * 0.16 * scale;
        emote.style.transform = `translate3d(${cx.toFixed(1)}px, ${headY.toFixed(1)}px, 0)`;
        emote.style.opacity = (dancing ? 1 : clamp01((lift - 0.4) * 4)).toFixed(2);
        watchSection(lift);
    };

    const frame = () => {
        const goal = goals();
        let settling = false;
        ['x', 'e', 'ry'].forEach(key => {
            const d = goal[key] - state[key];
            state[key] += d * 0.1;
            if (Math.abs(d) > (key === 'e' ? 0.002 : 0.3)) settling = true;
        });
        paint();
        if (settling) requestAnimationFrame(frame);
        else running = false;
    };

    const wake = () => {
        if (!running) { running = true; requestAnimationFrame(frame); }
    };

    /** Keeps dancing, with music notes floating up, for as long as the song plays. */
    document.addEventListener('dance', (e) => {
        dancing = Boolean(e.detail);
        clearInterval(danceTimer);
        if (dancing) {
            showEmote('note');
            danceTimer = setInterval(() => showEmote(randomFrom(DANCE_EMOTES)), DANCE_EMOTE_MS);
        } else {
            clearTimeout(emoteTimer);
            emote.classList.remove('is-up');
        }
        wake();
    });

    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    Object.assign(state, goals());
    paint();
    wake();
}

/* Custom cursor */

/** Swaps in the custom pointer and target cursors. */
function initCustomCursor() {
    const cursor = document.getElementById('cursor');
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!cursor || !canHover) return;

    const root = document.documentElement;
    const INTERACTIVE = 'a[href], button, summary, .info-card, [role="button"], [data-url], [data-scroll], .project-card, input, select, textarea, label';
    const supportsPopover = typeof cursor.showPopover === 'function';

    const probe = (src) => new Promise(resolve => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = src;
    });
    const sources = Array.from(cursor.querySelectorAll('img')).map(img => img.getAttribute('src'));

    Promise.all(sources.map(probe)).then(results => {
        if (results.every(Boolean)) start();
        else console.warn('Custom cursor skipped. Check that cursors/pointer.svg and cursors/target.svg exist.');
    });

    function start() {
        let x = -100, y = -100;
        let frameQueued = false, recheckTarget = false, shown = false;

        const setTarget = (el) => cursor.classList.toggle('is-target', Boolean(el && el.closest(INTERACTIVE)));

        const paint = () => {
            frameQueued = false;
            cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
            if (recheckTarget) {
                recheckTarget = false;
                setTarget(document.elementFromPoint(x, y));
            }
        };
        const queue = () => {
            if (frameQueued) return;
            frameQueued = true;
            requestAnimationFrame(paint);
        };

        root.classList.add('has-custom-cursor');
        if (supportsPopover) {
            try { cursor.showPopover(); } catch (e) { /* stays a normal fixed element */ }
        }

        document.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse') return;
            x = e.clientX;
            y = e.clientY;
            if (!shown) {
                shown = true;
                cursor.classList.add('is-visible');
            }
            queue();
        }, { passive: true });

        document.addEventListener('pointerover', (e) => {
            if (e.pointerType === 'mouse') setTarget(e.target);
        }, { passive: true });

        window.addEventListener('scroll', () => { recheckTarget = true; queue(); }, { passive: true });

        document.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse') cursor.classList.add('is-down');
        });
        ['pointerup', 'pointercancel', 'dragend'].forEach(type =>
            document.addEventListener(type, () => cursor.classList.remove('is-down')));

        root.addEventListener('pointerleave', () => {
            shown = false;
            cursor.classList.remove('is-visible', 'is-down');
        });

        const sheet = document.getElementById('project-sheet');
        if (sheet) {
            new MutationObserver(() => {
                if (supportsPopover) {
                    try { cursor.hidePopover(); cursor.showPopover(); } catch (e) { /* ignore */ }
                } else {
                    root.classList.toggle('has-custom-cursor', !sheet.open);
                }
            }).observe(sheet, { attributes: true, attributeFilter: ['open'] });
        }
    }
}

/* Footer */

/** Writes the current year in the footer. */
function initFooterYear() {
    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
}

/* Boot */

initThemeToggle();
initImageSkeletons();
initPixelAvatar();
spawnPixels();
initHeroGlow();
initGreeting();
initRoleCycler();
initMusicPlayer();
initTopMenu();
initBrandScrollTop();
initScrollButtons();
initIntro();
initExternalLinks();
initProjectSheet();
initScrollReveal();
initIdPhoto();
initIdQr();
initInfoCardTilt();
initInfoCardFlip();
initExplodedAvatar();
initCustomCursor();
initFooterYear();
