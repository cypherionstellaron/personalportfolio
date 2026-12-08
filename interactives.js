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

/* Pixel stream */

/**
 * A faint 3D voxel copy of the avatar that lives behind the page.
 * Resting: it turns toward the pointer, scatters when you sweep through it and springs back,
 * breathes, blinks, and shows a floating pixel icon for the section you're in.
 * Between sections: it peels apart into pixels that stream across the screen with glowing
 * comet trails, then rebuild on the other side with a pixel ripple. The travel is tied to
 * scroll position, so it plays backwards just as cleanly.
 */
function initExplodedAvatar() {
    const layer = document.getElementById('explode-layer');
    const home = document.getElementById('pixel-avatar');
    if (!layer || !home || prefersReducedMotion) return;

    const W = AVATAR_MAP[0].length, H = AVATAR_MAP.length;
    const canvas = document.createElement('canvas');
    canvas.className = 'stream-canvas';
    layer.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    // Resting figures are drawn solid off-screen, then faded in as one piece,
    // so the faint copy keeps clean colours instead of see-through layers stacking up.
    const offA = document.createElement('canvas'), offB = document.createElement('canvas');
    const cA = offA.getContext('2d'), cB = offB.getContext('2d');

    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const shade = (hex, k) => '#' + [1, 3, 5]
        .map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

    const pixels = [];
    AVATAR_MAP.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '.') return;
        pixels.push({
            x, y, ch,
            color: AVATAR_PALETTE[ch], side: shade(AVATAR_PALETTE[ch], 0.55),
            glow: (x + y) % 2 ? '#ff9a66' : '#7fbef0',
            jitter: rand(), spin: (rand() - 0.5) * 2, lift: rand(),
            ox: 0, oy: 0, vx: 0, vy: 0,
        });
    }));

    // Small pixel icons that float above the avatar's head, one per section.
    const ICONS = {
        about:    ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
        skills:   ['..#.#..', '.#...#.', '#.....#', '.#...#.', '..#.#..'],
        academic: ['#######', '#.###.#', '.#####.', '..###..', '...#...', '.#####.'],
        projects: ['#######', '#.#.#.#', '#######', '#.....#', '#.....#', '#######'],
        journey:  ['#####..', '#######', '#####..', '#......', '#......', '#......'],
        contact:  ['#######', '##...##', '#.#.#.#', '#..#..#', '#.....#', '#######'],
    };

    const stops = [{ el: document.getElementById('hero'), home: true }].concat(
        [['about', 0.5, '#ff7a3d'], ['skills', 0.16, '#4d9de0'], ['academic', 0.82, '#ff7a3d'],
         ['projects', 0.16, '#4d9de0'], ['journey', 0.84, '#ff7a3d'], ['contact', 0.78, '#4d9de0']]
            .map(([id, side, tint]) => ({ el: document.getElementById(id), side, tint, icon: ICONS[id] }))
    ).filter(stop => stop.el);
    if (stops.length < 2) return;

    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const mix = (a, b, t) => a + (b - a) * t;
    const easeInOut = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const smooth01 = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };

    let dpr = 1, vw = 0, vh = 0;
    const resize = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        vw = document.documentElement.clientWidth;
        vh = window.innerHeight;
        canvas.width = Math.round(vw * dpr);
        canvas.height = Math.round(vh * dpr);
        canvas.style.width = `${vw}px`;
        canvas.style.height = `${vh}px`;
        [offA, offB].forEach(c => { c.width = canvas.width; c.height = canvas.height; });
    };
    resize();
    window.addEventListener('resize', resize);

    const pointer = { x: 0, y: 0, active: false };
    window.addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
    window.addEventListener('pointerdown', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { pointer.active = false; });

    const place = (stop, faint, narrow) => {
        if (stop.home) {
            const b = home.getBoundingClientRect();
            const w = b.width * 0.74;
            return { cx: b.left + b.width / 2, cy: b.top + b.height / 2, cell: w / W, alpha: 1, home: true, stop };
        }
        const w = Math.min(narrow ? vw * 0.5 : vw * 0.2, vh * 0.4);
        const side = narrow ? 0.5 + (stop.side - 0.5) * 0.4 : stop.side;
        return { cx: side * vw, cy: vh * 0.56, cell: w / W, alpha: faint, home: false, stop };
    };

    const snap = (v) => Math.round(v * dpr) / dpr;
    const DEPTHS = [1.2, 0.6];           // voxel depth layers behind the front face, in cells
    const FOCAL = 34;                    // perspective strength, in cells

    let smoothScroll = window.scrollY;
    let yaw = 0, pitch = 0;

    // Offset of a cell from the figure centre after turning the figure in 3D (in cells).
    const project = (ox, oy, z, yw, pt) => {
        const cy = Math.cos(yw), sy = Math.sin(yw);
        const x1 = ox * cy + z * sy;
        let z1 = -ox * sy + z * cy;
        const cp = Math.cos(pt), sp = Math.sin(pt);
        const y1 = oy * cp - z1 * sp;
        z1 = oy * sp + z1 * cp;
        const k = FOCAL / (FOCAL + z1);
        return [x1 * k, y1 * k, k];
    };

    // Pixel ring that pulses out where the figure lands or leaves.
    const ripple = (at, q, color, alpha) => {
        if (q <= 0 || q >= 1) return;
        const r = at.cell * W * (0.35 + q * 0.75);
        const n = 28;
        const size = at.cell * 0.55 * (1 - q * 0.5);
        ctx.globalAlpha = alpha * (1 - q) * 0.9;
        ctx.fillStyle = color;
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2;
            ctx.fillRect(at.cx + Math.cos(a) * r - size / 2, at.cy + Math.sin(a) * r * 1.1 - size / 2, size, size);
        }
    };

    const drawIcon = (at, vis, now) => {
        const icon = at.stop.icon;
        if (!icon || vis <= 0.01) return;
        const cell = at.cell * 0.85 * (0.4 + 0.6 * vis);
        const w = icon[0].length, h = icon.length;
        const top = at.cy - (H / 2 + 2.5 + h) * at.cell + Math.sin(now / 520) * at.cell * 0.6 - (1 - vis) * at.cell * 3;
        ctx.globalAlpha = Math.min(1, at.alpha * 2.4) * vis;
        ctx.fillStyle = at.stop.tint;
        icon.forEach((row, y) => [...row].forEach((ch, x) => {
            if (ch !== '#') return;
            ctx.fillRect(snap(at.cx + (x - w / 2) * cell), snap(top + y * cell), Math.ceil(cell * dpr) / dpr, Math.ceil(cell * dpr) / dpr);
        }));
    };

    const frame = (now) => {
        smoothScroll += (window.scrollY - smoothScroll) * 0.14;
        if (Math.abs(window.scrollY - smoothScroll) < 0.3) smoothScroll = window.scrollY;

        const narrow = vw < 860;
        const light = document.documentElement.dataset.theme === 'light';
        const faint = narrow ? (light ? 0.13 : 0.12) : (light ? 0.22 : 0.2);
        const max = Math.max(1, document.documentElement.scrollHeight - vh);

        const anchors = [];
        stops.forEach((stop, i) => {
            let a = stop.home ? 0 : Math.min(max, Math.max(0, stop.el.offsetTop + stop.el.offsetHeight / 2 - vh / 2));
            if (i > 0) a = Math.max(a, anchors[i - 1] + 1);
            anchors.push(a);
        });

        let seg = stops.length - 1, p = 0;
        for (let i = 0; i < stops.length - 1; i++) {
            if (smoothScroll < anchors[i + 1]) {
                const a = anchors[i], b = anchors[i + 1];
                const lo = a + (b - a) * (i === 0 ? 0.1 : 0.22);
                const hi = a + (b - a) * 0.8;
                seg = i;
                p = clamp01((smoothScroll - lo) / (hi - lo));
                break;
            }
        }

        const from = place(stops[seg], faint, narrow);
        const to = seg + 1 < stops.length ? place(stops[seg + 1], faint, narrow) : from;
        const rest = p < 0.5 ? from : to;

        home.style.opacity = seg === 0 ? String(1 - clamp01(p / 0.1)) : '0';

        // Turn toward the pointer while resting; sway gently when there is no pointer.
        let goalYaw = Math.sin(now / 1700) * 0.45, goalPitch = Math.sin(now / 2300) * 0.08;
        if (pointer.active && !rest.home) {
            goalYaw = Math.max(-1, Math.min(1, (pointer.x - rest.cx) / (vw * 0.45))) * 0.45;
            goalPitch = Math.max(-1, Math.min(1, (pointer.y - rest.cy) / (vh * 0.6))) * -0.2;
        }
        yaw += (goalYaw - yaw) * 0.06;
        pitch += (goalPitch - pitch) * 0.06;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, vw, vh);
        ctx.globalCompositeOperation = 'source-over';

        if (seg === 0 && p === 0) {
            requestAnimationFrame(frame);
            return;
        }

        const dir = Math.sign(to.cx - from.cx) || 1;
        const arc = (seg % 2 ? -1 : 1) * vh;
        const blink = (now % 4200) < 130;
        const breathe = Math.sin(now / 900);
        const reach = rest.cell * 4.5;

        // Work out every pixel's place for this frame.
        for (const px of pixels) {
            const lead = dir > 0 ? (W - 1 - px.x) / (W - 1) : px.x / (W - 1);
            px.delay = 0.08 + lead * 0.32 + px.jitter * 0.1;
            px.raw = clamp01((p - px.delay) / 0.5);
            px.t = easeInOut(px.raw);
            px.bump = Math.sin(Math.PI * px.t);

            // Pointer pushes resting pixels away; a spring pulls them home.
            let tx = 0, ty = 0;
            if (pointer.active && px.bump < 0.05 && !rest.home) {
                const [rx, ry] = project(px.x - W / 2 + 0.5, px.y - H / 2 + 0.5, 0, yaw, pitch);
                const dx = rest.cx + rx * rest.cell - pointer.x;
                const dy = rest.cy + ry * rest.cell - pointer.y;
                const d = Math.hypot(dx, dy);
                if (d < reach && d > 0.001) {
                    const f = Math.pow(1 - d / reach, 2) * rest.cell * 3.2;
                    tx = (dx / d) * f; ty = (dy / d) * f;
                }
            }
            px.vx = (px.vx + (tx - px.ox) * 0.14) * 0.8;
            px.vy = (px.vy + (ty - px.oy) * 0.14) * 0.8;
            px.ox += px.vx; px.oy += px.vy;
        }

        const pathAt = (px, t, z) => {
            const ox = px.x - W / 2 + 0.5, oy = px.y - H / 2 + 0.5;
            const yA = from.home ? 0 : yaw, pA = from.home ? 0 : pitch;
            const yB = to.home ? 0 : yaw, pB = to.home ? 0 : pitch;
            const [axo, ayo, ka] = project(ox, oy, from.home ? 0 : z, yA, pA);
            const [bxo, byo, kb] = project(ox, oy, to.home ? 0 : z, yB, pB);
            const bobA = from.home ? 0 : breathe * from.cell * 0.35;
            const bobB = to.home ? 0 : breathe * to.cell * 0.35;
            const ax = from.cx + axo * from.cell, ay = from.cy + ayo * from.cell + bobA;
            const bx = to.cx + bxo * to.cell, by = to.cy + byo * to.cell + bobB;
            const mx = (ax + bx) / 2;
            const my = (ay + by) / 2 + arc * (0.1 + px.lift * 0.14);
            const u = 1 - t;
            return [
                u * u * ax + 2 * u * t * mx + t * t * bx,
                u * u * ay + 2 * u * t * my + t * t * by,
                mix(from.cell * ka, to.cell * kb, t),
            ];
        };

        // Ripples where the figure leaves and lands.
        if (!from.home) ripple(from, p / 0.35, from.stop.tint, from.alpha * 2.2);
        if (!to.home && to !== from) ripple(to, (p - 0.72) / 0.28, to.stop.tint, to.alpha * 2.2);

        // Resting figures (solid, off-screen): voxel depth layers first, then the front face.
        const resting = (px) => px.raw === 0 ? cA : px.raw === 1 ? cB : null;
        [cA, cB].forEach(c => { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, vw, vh); });
        const square = (c, x, y, cell, px) => {
            const x0 = snap(x - cell / 2 + px.ox), y0 = snap(y - cell / 2 + px.oy);
            c.fillRect(x0, y0, snap(x + cell / 2 + px.ox) - x0, snap(y + cell / 2 + px.oy) - y0);
        };
        for (const z of DEPTHS) {
            for (const px of pixels) {
                const c = resting(px);
                if (!c) continue;
                const [x, y, cell] = pathAt(px, px.t, z);
                c.fillStyle = px.side;
                square(c, x, y, cell, px);
            }
        }
        for (const px of pixels) {
            const c = resting(px);
            if (!c) continue;
            const [x, y, cell] = pathAt(px, px.t, 0);
            c.fillStyle = blink && px.ch === 'E' ? AVATAR_PALETTE.S : px.color;
            square(c, x, y, cell, px);
        }
        ctx.globalAlpha = from.alpha;
        ctx.drawImage(offA, 0, 0, vw, vh);
        if (to !== from) {
            ctx.globalAlpha = to.alpha;
            ctx.drawImage(offB, 0, 0, vw, vh);
        }

        // Comet trails for pixels in flight.
        ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
        for (const px of pixels) {
            if (px.bump < 0.02) continue;
            for (let k = 1; k <= 4; k++) {
                const tk = easeInOut(clamp01(px.raw - k * 0.035));
                const [x, y, cell] = pathAt(px, tk, 0);
                const size = cell * (0.75 - k * 0.12);
                ctx.globalAlpha = px.bump * (light ? 0.22 : 0.3) * (1 - k / 5);
                ctx.fillStyle = px.glow;
                ctx.fillRect(x - size / 2, y - size / 2, size, size);
            }
        }
        ctx.globalCompositeOperation = 'source-over';

        // Pixels in flight: tumbling, a little smaller, brighter mid-air.
        for (const px of pixels) {
            if (resting(px)) continue;
            const [x, y, cell] = pathAt(px, px.t, 0);
            const restness = 1 - px.bump;
            ctx.globalAlpha = Math.min(1, mix(from.alpha, to.alpha, px.t) + px.bump * 0.6);
            ctx.fillStyle = px.color;
            const size = cell * (1 - px.bump * 0.3);
            ctx.save();
            ctx.translate(x + px.ox * restness, y + px.oy * restness);
            ctx.rotate(px.spin * Math.PI * px.bump);
            ctx.fillRect(-size / 2, -size / 2, size, size);
            ctx.restore();
        }

        // Section icons pop in above the head when the figure settles.
        if (!from.home) drawIcon(from, 1 - smooth01(p / 0.2), now);
        if (!to.home && to !== from) drawIcon(to, smooth01((p - 0.82) / 0.18), now);
        ctx.globalAlpha = 1;

        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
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
