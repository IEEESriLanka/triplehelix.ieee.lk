document.addEventListener('DOMContentLoaded', () => {
    // =======================================================
    // 1. LUCIDE ICONS
    // =======================================================
    const renderIcons = () => {
        if (typeof lucide !== 'undefined' && lucide.createIcons) {
            lucide.createIcons();
        }
    };
    renderIcons();

    // =======================================================
    // 2. CAROUSELS
    // Markup: [data-carousel] > [data-carousel-track] > slides,
    // with [data-carousel-prev] / [data-carousel-next] buttons.
    // Shows 1 / 2 / 3 slides depending on the slide widths set in CSS.
    // =======================================================
    document.querySelectorAll('[data-carousel]').forEach((root) => {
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
    // 3. TABS (track-wise roundtable galleries)
    // Markup: [data-tabs] > button[data-tab="x"] and [data-panel="x"]
    // =======================================================
    document.querySelectorAll('[data-tabs]').forEach((group) => {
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
    // 4. LIGHTBOX for gallery photos (img[data-lightbox])
    // =======================================================
    const lightbox = document.getElementById('lightbox');
    if (lightbox) {
        const lbImg = lightbox.querySelector('img');
        const lbCaption = lightbox.querySelector('[data-lightbox-caption]');

        const close = () => {
            lightbox.classList.add('hidden');
            lightbox.classList.remove('flex');
            lbImg.src = '';
            document.body.style.overflow = '';
        };

        document.querySelectorAll('img[data-lightbox]').forEach((img) => {
            img.addEventListener('click', () => {
                lbImg.src = img.currentSrc || img.src;
                lbImg.alt = img.alt;
                lbCaption.textContent = img.alt;
                lightbox.classList.remove('hidden');
                lightbox.classList.add('flex');
                document.body.style.overflow = 'hidden';
            });
        });

        lightbox.addEventListener('click', (e) => {
            if (e.target !== lbImg) close();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !lightbox.classList.contains('hidden')) close();
        });
    }

    // =======================================================
    // 5. MOBILE MENU TOGGLE
    // =======================================================
    const btn = document.getElementById('mobile-menu-button');
    const menu = document.getElementById('mobile-menu');

    if (btn && menu) {
        btn.addEventListener('click', () => {
            menu.classList.toggle('hidden');
            renderIcons();
        });
        // close the menu after picking an in-page link
        menu.querySelectorAll('a[href^="#"]').forEach((a) =>
            a.addEventListener('click', () => menu.classList.add('hidden'))
        );
    }
});
