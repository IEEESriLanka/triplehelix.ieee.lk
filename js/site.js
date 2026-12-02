if (!window.__revealGaveUp) document.documentElement.classList.add('js-on');
// ^ Must stay the first statement. Normally REVEAL_BOOT (inlined in <head>) has
//   set js-on already and this is a no-op. It matters for a page without the
//   inline boot. If the boot's 2.5s timer already fired (slow connection) the
//   visitor is looking at fully visible content, so do not hide it again.
import { setTheme } from './theme.js';

function init() {
    const doc = document;
    const prefersReducedMotion = () => {
        try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
    };

    // =======================================================
    // 1. REVEAL ON SCROLL
    // Elements marked .reveal fade up once. Anything that cannot be observed
    // (no IntersectionObserver, reduced motion) is shown immediately.
    // =======================================================
    const reveals = Array.from(doc.querySelectorAll('.reveal'));
    if (reveals.length) {
        if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
            reveals.forEach((r) => r.classList.add('reveal-in'));
        } else {
            const io = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('reveal-in');
                    io.unobserve(entry.target);
                });
            }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
            reveals.forEach((r) => io.observe(r));
        }
    }
    // REVEAL_BOOT's timer is NOT stood down here. js-on now also collapses
    // the menu, so the timer must outlive the menu wiring too: see the
    // clearTimeout just before js-ready below.

    // =======================================================
    // 2. MOBILE MENU
    // Without JS the menu is simply shown (css collapses it only under .js-ready), so links are
    // never lost. With JS it opens and closes from #mobile-menu-button.
    // =======================================================
    const btn = doc.getElementById('mobile-menu-button');
    const menu = doc.getElementById('mobile-menu');
    if (btn && menu) {
        const setOpen = (open) => {
            menu.classList.toggle('is-open', open);
            btn.setAttribute('aria-expanded', open);
            // The sheet is a fixed overlay under .js-ready, so the page
            // behind it must not scroll. A class, not an inline style, so
            // this never fights the lightbox's own body.style.overflow.
            doc.documentElement.classList.toggle('menu-open', open);
        };
        setOpen(false);
        btn.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
        // close the menu after picking any link (in-page jumps are index.html#x
        // on index, so match every link, not just bare # hrefs)
        menu.querySelectorAll('a').forEach((a) =>
            a.addEventListener('click', () => setOpen(false))
        );
    }

    // =======================================================
    // 3. THEME TOGGLE ([data-theme-toggle])
    // aria-pressed is true while the night theme is showing.
    // =======================================================
    const current = () => (doc.documentElement.dataset.theme === 'night' ? 'night' : 'light');
    const toggles = Array.from(doc.querySelectorAll('[data-theme-toggle]'));
    const syncToggles = () => toggles.forEach((b) => b.setAttribute('aria-pressed', current() === 'night'));
    toggles.forEach((b) => b.addEventListener('click', () => {
        setTheme(current() === 'night' ? 'light' : 'night');
        syncToggles();
    }));
    syncToggles();

    // Reveals, the menu and the theme toggle are all wired, so stand down
    // REVEAL_BOOT's timer now and not earlier. js-on hides reveals AND
    // collapses the menu from the first frame; if anything above throws, the
    // timer stays armed, removes js-on at 2.5s, and both the hidden content
    // and the menu's links come back. Nothing can be stranded.
    if (window.__revealTimer !== undefined) clearTimeout(window.__revealTimer);

    // js-ready is the LAST thing set after the navigation controls are wired.
    // CSS shows the theme toggle under .js-ready. The menu collapses (and
    // its button shows) under .js-on OR .js-ready: js-on covers the load
    // window, js-ready covers site.js arriving after the boot gave up.
    // Everything below this point is non-critical to navigation.
    doc.documentElement.classList.add('js-ready');

    // =======================================================
    // 3b. FLOATING HEADER
    // The bar's default styling IS the material (translucent + blur +
    // scroll-edge gradient), so a page without this script still has a
    // readable bar. Only on a page that opens with a dark band (the
    // homepage hero, or a track page's #track-details) does the bar get to
    // float transparent: .header-dynamic unlocks that, and .is-top is on
    // while the band is still passing under the bar.
    // =======================================================
    const header = doc.querySelector('.site-header');
    const heroSection = doc.querySelector('.chapter-hero, #track-details');
    // CSS pulls the hero up under the bar (it needs :has()). Only if that
    // really happened is a transparent bar safe: otherwise the page ground,
    // not the photograph, would be behind it, and white ink would vanish.
    const heroUnderBar = !!(header && heroSection) &&
        heroSection.getBoundingClientRect().top + window.scrollY < header.offsetHeight / 2;
    if (heroUnderBar) {
        doc.documentElement.classList.add('header-dynamic');
        const syncHeader = () => {
            // Transparent only while the hero still covers the bar's own band.
            header.classList.toggle('is-top', heroSection.getBoundingClientRect().bottom > header.offsetHeight + 8);
        };
        syncHeader();
        window.addEventListener('scroll', syncHeader, { passive: true });
        window.addEventListener('resize', syncHeader);
    }

    // =======================================================
    // 3c. OUT OF THE WAY WHILE READING
    // The bar slides up as the visitor scrolls down and comes straight back
    // the moment they scroll up. It stays put near the top of the page,
    // while the menu is open, and while keyboard focus is inside it, so it
    // can never hide a control someone is using. Small movements accumulate
    // until they pass a few pixels, so a slow scroll still counts and a
    // trackpad's jitter does not make the bar flicker.
    // =======================================================
    if (header) {
        const THRESHOLD = 6;
        let lastY = Math.max(0, window.scrollY);
        let ticking = false;
        const pinned = (y) =>
            y < header.offsetHeight * 2 ||
            doc.documentElement.classList.contains('menu-open') ||
            header.contains(doc.activeElement);
        const updateHeadroom = () => {
            ticking = false;
            const y = Math.max(0, window.scrollY); // iOS overscroll goes negative
            const dy = y - lastY;
            if (pinned(y)) {
                header.classList.remove('is-hidden');
                lastY = y;
            } else if (dy > THRESHOLD) {
                header.classList.add('is-hidden');
                lastY = y;
            } else if (dy < -THRESHOLD) {
                header.classList.remove('is-hidden');
                lastY = y;
            }
        };
        window.addEventListener('scroll', () => {
            if (!ticking) { ticking = true; window.requestAnimationFrame(updateHeadroom); }
        }, { passive: true });
        header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
    }

    // =======================================================
    // 4. CAROUSELS
    // Markup: [data-carousel] > [data-carousel-track] > slides,
    // with [data-carousel-prev] / [data-carousel-next] buttons.
    // Shows 1 / 2 / 3 slides depending on the slide widths set in CSS.
    // =======================================================
    doc.querySelectorAll('[data-carousel]').forEach((root) => {
        const track = root.querySelector('[data-carousel-track]');
        if (!track || !track.children.length) return;

        const slides = Array.from(track.children);
        let index = 0;

        const slideWidth = () => slides[0].getBoundingClientRect().width;
        const visible = () => Math.max(1, Math.round(root.clientWidth / slideWidth()));
        const lastIndex = () => Math.max(0, slides.length - visible());

        const update = () => {
            index = Math.min(index, lastIndex());
            track.style.transform = `translateX(-${index * slideWidth()}px)`;
        };

        const next = () => { index = index >= lastIndex() ? 0 : index + 1; update(); };
        const prev = () => { index = index <= 0 ? lastIndex() : index - 1; update(); };

        root.querySelector('[data-carousel-next]')?.addEventListener('click', next);
        root.querySelector('[data-carousel-prev]')?.addEventListener('click', prev);
        window.addEventListener('resize', update);
        update();
    });

    // =======================================================
    // 5. TABS (track-wise roundtable galleries)
    // Markup: [data-tabs] > button[data-tab="x"] and [data-panel="x"]
    // =======================================================
    doc.querySelectorAll('[data-tabs]').forEach((group) => {
        const buttons = group.querySelectorAll('[data-tab]');
        const panels = group.querySelectorAll('[data-panel]');

        const activate = (name) => {
            buttons.forEach((b) => {
                const on = b.dataset.tab === name;
                b.setAttribute('aria-selected', on);
                b.classList.toggle('tab-active', on);
            });
            panels.forEach((p) => p.classList.toggle('hidden', p.dataset.panel !== name));
        };

        buttons.forEach((b) => b.addEventListener('click', () => activate(b.dataset.tab)));
        if (buttons.length) activate(buttons[0].dataset.tab);
    });

    // =======================================================
    // 6. LIGHTBOX for gallery photos (img[data-lightbox])
    // =======================================================
    const lightbox = doc.getElementById('lightbox');
    if (lightbox) {
        const lbCaption = lightbox.querySelector('[data-lightbox-caption]');

        // The markup carries no <img>: a source-less image should not ship.
        // The viewer image is created the first time a photo is opened, just
        // before the caption. A page whose markup still carries one gets
        // that one reused, so either version of the block works.
        let lbImg = lightbox.querySelector('img');
        const viewerImg = () => {
            if (!lbImg) {
                lbImg = doc.createElement('img');
                lbImg.alt = '';
                lbImg.className = 'max-w-full max-h-[85vh] object-contain rounded-lg';
                lightbox.insertBefore(lbImg, lbCaption || null);
            }
            return lbImg;
        };

        // Closing removes src rather than setting src = '', which would put
        // back the empty src that can make a browser request the page itself.
        const close = () => {
            lightbox.classList.add('hidden');
            lightbox.classList.remove('flex');
            if (lbImg) lbImg.removeAttribute('src');
            doc.body.style.overflow = '';
        };

        doc.querySelectorAll('img[data-lightbox]').forEach((img) => {
            img.addEventListener('click', () => {
                const view = viewerImg();
                view.src = img.currentSrc || img.src;
                view.alt = img.alt;
                lbCaption.textContent = img.alt;
                lightbox.classList.remove('hidden');
                lightbox.classList.add('flex');
                doc.body.style.overflow = 'hidden';
            });
        });

        lightbox.addEventListener('click', (e) => {
            if (e.target !== lbImg) close();
        });
        doc.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !lightbox.classList.contains('hidden')) close();
        });
    }

    // =======================================================
    // 7. CLICK-TO-PLAY YOUTUBE (a[data-youtube="VIDEO_ID"])
    // The YouTube player needs the page's address (HTTP Referer) and shows
    // "Error 153" without it, e.g. when a page is opened from disk.
    // So the player is only embedded on http(s); otherwise the link simply
    // opens the video on YouTube. Loading on click also keeps the page fast.
    // =======================================================
    const canEmbed = location.protocol === 'http:' || location.protocol === 'https:';
    doc.querySelectorAll('a[data-youtube]').forEach((link) => {
        if (!canEmbed) return; // leave the plain link to YouTube
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const iframe = doc.createElement('iframe');
            iframe.src = `https://www.youtube-nocookie.com/embed/${link.dataset.youtube}?autoplay=1&rel=0`;
            iframe.title = link.dataset.youtubeTitle || 'YouTube video';
            iframe.className = 'absolute inset-0 w-full h-full';
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            iframe.referrerPolicy = 'strict-origin-when-cross-origin';
            iframe.allowFullscreen = true;
            link.replaceWith(iframe);
        });
    });

    // =======================================================
    // 8. REPORT AND FEEDBACK BAR (#feedback-fab)
    // Appears once the visitor is past the page's opening band (the homepage
    // hero, or a track page's #track-details); hidden while the report
    // chapter or the footer is on screen, since both carry the same links;
    // can be dismissed for the visit.
    // =======================================================
    const fab = doc.getElementById('feedback-fab');
    if (fab) {
        const hero = doc.querySelector('.chapter-hero, #track-details');
        const reportSection = doc.getElementById('report');
        // The footer carries its own theme toggle in the same corner, and
        // its own Feedback and report links, so the button steps aside there.
        const footer = doc.querySelector('.site-footer');
        const storageKey = 'feedbackFabDismissed';
        let dismissed = false;
        try { dismissed = sessionStorage.getItem(storageKey) === '1'; } catch (e) { /* storage blocked */ }

        const inView = (el) => {
            if (!el) return false;
            const r = el.getBoundingClientRect();
            return r.top < window.innerHeight && r.bottom > 0;
        };

        const updateFab = () => {
            const pastHero = hero ? hero.getBoundingClientRect().bottom < 0 : window.scrollY > 400;
            const show = !dismissed && pastHero && !inView(reportSection) && !inView(footer);
            fab.classList.toggle('hidden', !show);
            fab.classList.toggle('flex', show);
        };

        fab.querySelector('[data-fab-close]')?.addEventListener('click', () => {
            dismissed = true;
            try { sessionStorage.setItem(storageKey, '1'); } catch (e) { /* storage blocked */ }
            updateFab();
        });

        window.addEventListener('scroll', updateFab, { passive: true });
        window.addEventListener('resize', updateFab);
        updateFab();
    }

    // =======================================================
    // 9. PINNED STAGE MODULE ([data-pinned])
    // The rail is pinned by CSS (position: sticky), not by script. This
    // only tracks which panel is being read so the rail can mark it and
    // the running counter can show it. The dimming of the other steps is
    // opt-in through .pin-on, added last: without script, with no
    // IntersectionObserver, or if this throws, every step stays at full
    // opacity and every panel stays visible.
    // =======================================================
    doc.querySelectorAll('[data-pinned]').forEach((group) => {
        const steps = Array.from(group.querySelectorAll('[data-pin-step]'));
        const panels = Array.from(group.querySelectorAll('[data-pin-panel]'));
        const counter = group.querySelector('[data-pin-counter]');
        if (!steps.length || steps.length !== panels.length) return;
        if (typeof IntersectionObserver === 'undefined') return;

        let current = -1;
        const mark = (i) => {
            if (i === current) return;
            current = i;
            steps.forEach((step, n) => {
                const on = n === i;
                step.classList.toggle('is-current', on);
                const link = step.querySelector('a');
                if (!link) return;
                if (on) link.setAttribute('aria-current', 'true');
                else link.removeAttribute('aria-current');
            });
            if (counter) counter.textContent = String(i + 1).padStart(2, '0');
        };

        // The last panel whose top has passed the reading line wins, so the
        // rail never flickers between two panels that are both on screen.
        const pick = () => {
            const line = window.innerHeight * 0.45;
            let found = 0;
            panels.forEach((panel, i) => {
                if (panel.getBoundingClientRect().top <= line) found = i;
            });
            mark(found);
        };

        const io = new IntersectionObserver(pick, { threshold: [0, 0.5, 1], rootMargin: '-45% 0px -45% 0px' });
        panels.forEach((panel) => io.observe(panel));
        window.addEventListener('resize', pick);

        pick();
        group.classList.add('pin-on');
    });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
