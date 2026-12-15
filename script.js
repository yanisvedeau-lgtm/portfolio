document.addEventListener('DOMContentLoaded', () => {

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. EFFET MACHINE À ÉCRIRE SUR LE HERO
    const heroText = document.querySelector('.console-box p');
    if (heroText && !reduceMotion) {
        // textContent (et non innerText) : conserve les espaces pendant la frappe
        const text = heroText.textContent.replace(/\s+/g, ' ').trim();
        heroText.style.minHeight = heroText.offsetHeight + 'px';
        heroText.textContent = '';
        let i = 0;
        const typeWriter = () => {
            i++;
            heroText.textContent = text.slice(0, i);
            if (i < text.length) {
                setTimeout(typeWriter, 15);
            }
        };
        typeWriter();
    }

    // 2. EFFET DE REVEAL AU SCROLL
    const cards = document.querySelectorAll('.terminal-card');
    if (!reduceMotion && 'IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 });

        cards.forEach(card => {
            card.style.opacity = '0';
            card.style.transform = 'translateY(30px)';
            card.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
            revealObserver.observe(card);
        });
    }

    // 3. EFFETS SONORES RÉTRO (désactivés par défaut, activables via le bouton SON)
    let audioCtx = null;
    let soundOn = false;
    const soundToggle = document.getElementById('sound-toggle');

    function playBeep(freq = 800, type = 'sine', duration = 0.05) {
        if (!soundOn) return;
        if (!audioCtx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            audioCtx = new AudioCtx();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const now = audioCtx.currentTime;
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.02, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + duration);
    }

    if (soundToggle) {
        soundToggle.addEventListener('click', () => {
            soundOn = !soundOn;
            soundToggle.setAttribute('aria-pressed', String(soundOn));
            soundToggle.setAttribute('aria-label', soundOn ? 'Désactiver les effets sonores' : 'Activer les effets sonores');
            soundToggle.textContent = soundOn ? '🔊 SON: ON' : '🔇 SON: OFF';
            playBeep(900, 'sine', 0.06);
        });
    }

    document.querySelectorAll('.cyber-btn, .node-card, nav a').forEach(element => {
        element.addEventListener('mouseenter', () => playBeep(1200, 'square', 0.03));
        element.addEventListener('click', () => playBeep(600, 'sawtooth', 0.08));
    });

    // 4. LIEN ACTIF DANS LA NAVIGATION
    const navLinks = Array.from(document.querySelectorAll('nav ul a'));
    if ('IntersectionObserver' in window && navLinks.length) {
        const spy = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                navLinks.forEach(link => {
                    const active = link.getAttribute('href') === '#' + entry.target.id;
                    link.classList.toggle('active', active);
                    if (active) {
                        link.setAttribute('aria-current', 'true');
                    } else {
                        link.removeAttribute('aria-current');
                    }
                });
            });
        }, { rootMargin: '-40% 0px -55% 0px' });

        navLinks
            .map(link => document.querySelector(link.getAttribute('href')))
            .filter(Boolean)
            .forEach(section => spy.observe(section));
    }

    // 5. FILTRE DYNAMIQUE SUR LE TABLEAU E5
    const filterInput = document.getElementById('filter-input-excel');
    const tableBody = document.querySelector('.excel-table tbody');
    if (filterInput && tableBody) {
        const dataRows = Array.from(tableBody.querySelectorAll('tr:not(.excel-section)'));
        const sectionRows = Array.from(tableBody.querySelectorAll('tr.excel-section'));

        const emptyRow = document.createElement('tr');
        emptyRow.className = 'filter-empty';
        emptyRow.innerHTML = '<td colspan="8">Aucune réalisation ne correspond à ce filtre.</td>';
        emptyRow.style.display = 'none';
        tableBody.appendChild(emptyRow);

        filterInput.addEventListener('input', (e) => {
            const query = e.target.value.trim().toLowerCase();
            let visible = 0;

            dataRows.forEach(row => {
                const match = row.textContent.toLowerCase().includes(query);
                row.style.display = match ? '' : 'none';
                if (match) visible++;
            });

            sectionRows.forEach(row => {
                row.style.display = visible > 0 ? '' : 'none';
            });
            emptyRow.style.display = visible === 0 ? '' : 'none';
        });
    }

    // 6. LIGHTBOX / ZOOM ET NAVIGATION DES IMAGES (MODALE)
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('modal-img');
    const modalCaption = document.getElementById('modal-caption');
    const closeBtn = document.getElementById('modal-close');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');

    const images = Array.from(document.querySelectorAll('.zoomable-img'));
    let currentIndex = 0;
    let lastFocused = null;

    const isOpen = () => modal && modal.style.display === 'flex';

    function showImage(index) {
        if (images.length === 0) return;
        currentIndex = (index + images.length) % images.length;

        const selectedImg = images[currentIndex];
        if (modalImg && selectedImg) {
            modalImg.src = selectedImg.currentSrc || selectedImg.src;
            modalImg.alt = selectedImg.alt || 'Aperçu';
            if (modalCaption) {
                const caption = selectedImg.closest('.media-preview')?.querySelector('.media-caption');
                modalCaption.textContent = caption ? caption.textContent : (selectedImg.alt || '');
            }
        }
    }

    function openModal(index) {
        if (!modal) return;
        lastFocused = document.activeElement;
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        showImage(index);
        playBeep(900, 'sine', 0.06);
        if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
        if (!modal) return;
        modal.style.display = 'none';
        document.body.style.overflow = '';
        if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    images.forEach((img) => {
        img.setAttribute('tabindex', '0');
        img.setAttribute('role', 'button');
        img.addEventListener('click', () => openModal(images.indexOf(img)));
        img.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openModal(images.indexOf(img));
            }
        });

        // Image introuvable : on retire la vignette (et sa grille si elle est vide)
        const removeBroken = () => {
            const box = img.closest('.media-preview');
            const grid = box ? box.parentElement : null;
            if (box) box.remove();
            const idx = images.indexOf(img);
            if (idx > -1) images.splice(idx, 1);
            if (grid && !grid.querySelector('.media-preview')) grid.remove();
        };
        img.addEventListener('error', removeBroken);
        if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) {
            // déjà en échec avant l'ajout de l'écouteur
            if (img.getAttribute('loading') !== 'lazy') removeBroken();
        }
    });

    if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            showImage(currentIndex - 1);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            showImage(currentIndex + 1);
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }

    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (!isOpen()) return;

        if (e.key === 'ArrowLeft') {
            showImage(currentIndex - 1);
        } else if (e.key === 'ArrowRight') {
            showImage(currentIndex + 1);
        } else if (e.key === 'Escape') {
            closeModal();
        } else if (e.key === 'Tab') {
            // le focus reste dans la modale
            const focusables = [closeBtn, prevBtn, nextBtn].filter(Boolean);
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    });
});
