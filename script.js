/* =============================================================
   GSAP REGISTRATION
============================================================= */
gsap.registerPlugin(ScrollTrigger);

/* =============================================================
   PRELOADER
============================================================= */
(function initPreloader() {
    const preloader = document.getElementById('preloader');
    const counterEl = document.getElementById('preloader-counter');
    const textEl = document.getElementById('preloader-text');

    // Skip preloader on repeat visits this session
    if (sessionStorage.getItem('preloader-shown')) {
        preloader.classList.add('hidden');
        document.body.style.overflow = '';
        initAnimations();
        return;
    }

    document.body.style.overflow = 'hidden';

    const nameFragments = ['just', 'ARYAN', 'MISHRA', 'aryan', 'mishra', 'just aryan', 'aryan mishra'];
    let fragIndex = 0;
    const scrambleInterval = setInterval(() => {
        fragIndex = (fragIndex + 1) % nameFragments.length;
        textEl.textContent = nameFragments[fragIndex];
    }, 200);

    // Counter animation
    const counter = { val: 0 };
    gsap.to(counter, {
        val: 100,
        duration: 2,
        ease: 'power2.inOut',
        onUpdate() {
            counterEl.textContent = Math.round(counter.val);
        },
        onComplete() {
            clearInterval(scrambleInterval);
            textEl.textContent = 'aryan mishra';

            gsap.to(preloader, {
                opacity: 0,
                duration: 0.6,
                delay: 0.3,
                ease: 'power2.inOut',
                onComplete() {
                    preloader.classList.add('hidden');
                    document.body.style.overflow = '';
                    sessionStorage.setItem('preloader-shown', 'true');
                    initAnimations();
                }
            });
        }
    });
})();

/* =============================================================
   MAIN ANIMATIONS (run after preloader)
============================================================= */
function initAnimations() {
    animateNav();
    animateHero();
    animateExperienceCards();
    animateKineticStat();
    animateAbout();
    animateWork();
    animateManifesto();
    animateCapabilities();
    animateFooter();
}

/* --- NAV SLIDE IN --- */
function animateNav() {
    gsap.to('#site-nav', {
        y: 0,
        duration: 0.8,
        ease: 'power3.out',
        delay: 0.2
    });
}

/* --- HERO HEADLINE --- */
function animateHero() {
    const headline = document.getElementById('hero-headline');
    const text = headline.innerHTML;

    // Split text into word spans (preserve accent-word spans)
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = text;

    let wordHTML = '';
    function processNode(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            const words = node.textContent.split(/(\s+)/);
            words.forEach(w => {
                if (w.trim()) {
                    wordHTML += `<span class="word"><span class="word-inner">${w}</span></span> `;
                }
            });
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.classList && node.classList.contains('accent-word')) {
                const words = node.textContent.split(/(\s+)/);
                words.forEach(w => {
                    if (w.trim()) {
                        wordHTML += `<span class="word"><span class="word-inner accent-word">${w}</span></span> `;
                    }
                });
            } else {
                node.childNodes.forEach(processNode);
            }
        }
    }
    tempDiv.childNodes.forEach(processNode);
    headline.innerHTML = wordHTML;

    // Animate each word
    gsap.from('.hero-headline .word-inner', {
        y: 50,
        opacity: 0,
        duration: 0.9,
        stagger: 0.06,
        ease: 'power3.out',
        delay: 0.1
    });

    // Subtitle fade in
    gsap.from('.hero-subtitle', {
        y: 20,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        delay: 0.8
    });

    // Label fade in
    gsap.from('.hero-label', {
        opacity: 0,
        duration: 0.6,
        delay: 1.2
    });
}

/* --- EXPERIENCE CARDS SCROLL REVEAL --- */
function animateExperienceCards() {
    gsap.from('.section-label', {
        scrollTrigger: {
            trigger: '#experience',
            start: 'top 80%'
        },
        y: 20,
        opacity: 0,
        duration: 0.6,
        ease: 'power3.out'
    });

    gsap.from('.exp-card', {
        scrollTrigger: {
            trigger: '.exp-cards-wrapper',
            start: 'top 80%'
        },
        y: 40,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out'
    });

    // Touch support for mobile flip cards
    const cards = document.querySelectorAll('.exp-card');
    cards.forEach(card => {
        card.addEventListener('click', (e) => {
            const isFlipped = card.classList.contains('is-flipped');
            // Remove flip state from all cards
            cards.forEach(c => c.classList.remove('is-flipped'));
            // If it wasn't already flipped, flip the clicked one
            if (!isFlipped) {
                card.classList.add('is-flipped');
            }
        });
    });
}



/* --- KINETIC STAT (scroll-scrubbed word reveal) --- */
function animateKineticStat() {
    const el = document.getElementById('kinetic-text-el');
    const originalText = el.textContent.trim();
    const words = originalText.split(/\s+/);
    el.innerHTML = words.map(w => `<span class="k-word">${w}</span>`).join(' ');

    const kWords = el.querySelectorAll('.k-word');
    kWords.forEach((word, i) => {
        gsap.to(word, {
            opacity: 1,
            scrollTrigger: {
                trigger: word,
                start: 'top 85%',
                end: 'top 40%',
                scrub: 1
            }
        });
    });
}

/* --- ABOUT SECTION --- */
function animateAbout() {
    const aboutEls = ['.about-eyebrow', '.about-subhead', '.about-role', '.about-body'];
    aboutEls.forEach((sel, i) => {
        gsap.from(sel, {
            scrollTrigger: {
                trigger: '#about',
                start: 'top 70%'
            },
            y: 30,
            opacity: 0,
            duration: 0.7,
            delay: i * 0.12,
            ease: 'power3.out'
        });
    });
}

/* --- FEATURED WORK --- */
function animateWork() {
    gsap.from('.work-title', {
        scrollTrigger: {
            trigger: '#work',
            start: 'top 75%'
        },
        y: 40,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out'
    });

    gsap.from('.work-desc', {
        scrollTrigger: {
            trigger: '#work',
            start: 'top 70%'
        },
        y: 20,
        opacity: 0,
        duration: 0.6,
        delay: 0.2,
        ease: 'power3.out'
    });

    gsap.from('.project-item', {
        scrollTrigger: {
            trigger: '.project-list',
            start: 'top 80%'
        },
        y: 30,
        opacity: 0,
        duration: 0.6,
        stagger: 0.12,
        ease: 'power3.out'
    });
}

/* --- MANIFESTO (scroll-scrubbed word reveal) --- */
function animateManifesto() {
    const el = document.getElementById('manifesto-text-el');
    const html = el.innerHTML;

    // Parse and split into words, preserving accent-word spans
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;

    let resultHTML = '';
    function processManifestoNode(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            const words = node.textContent.split(/(\s+)/);
            words.forEach(w => {
                if (w.trim()) {
                    resultHTML += `<span class="m-word">${w}</span> `;
                }
            });
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.classList && node.classList.contains('accent-word')) {
                const words = node.textContent.split(/(\s+)/);
                words.forEach(w => {
                    if (w.trim()) {
                        resultHTML += `<span class="m-word accent-word">${w}</span> `;
                    }
                });
            } else {
                node.childNodes.forEach(processManifestoNode);
            }
        }
    }
    tempDiv.childNodes.forEach(processManifestoNode);
    el.innerHTML = resultHTML;

    const mWords = el.querySelectorAll('.m-word');
    mWords.forEach((word) => {
        gsap.to(word, {
            opacity: 1,
            scrollTrigger: {
                trigger: word,
                start: 'top 85%',
                end: 'top 40%',
                scrub: 1
            }
        });
    });
}

/* --- CAPABILITIES --- */
function animateCapabilities() {
    gsap.from('.cap-label, .cap-dot', {
        scrollTrigger: {
            trigger: '#capabilities',
            start: 'top 75%'
        },
        y: 30,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out'
    });

    gsap.from('.cap-tagline', {
        scrollTrigger: {
            trigger: '#capabilities',
            start: 'top 65%'
        },
        y: 20,
        opacity: 0,
        duration: 0.6,
        delay: 0.4,
        ease: 'power3.out'
    });
}

/* --- FOOTER --- */
function animateFooter() {
    gsap.from('.footer-links', {
        scrollTrigger: {
            trigger: '#footer',
            start: 'top 80%'
        },
        y: 30,
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out'
    });

    gsap.from('.footer-wordmark', {
        scrollTrigger: {
            trigger: '.footer-wordmark',
            start: 'top 85%'
        },
        y: 60,
        opacity: 0,
        duration: 1,
        ease: 'power3.out'
    });
}

/* --- REFRESH SCROLLTRIGGER ON ORIENTATION / RESIZE --- */
window.addEventListener('resize', () => {
    ScrollTrigger.refresh();
});
