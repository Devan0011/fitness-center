import { clamp } from './runtime.js';

function getGsap() {
    return window.gsap || null;
}

function animateCounters(root = document) {
    const counters = root.querySelectorAll('[data-count]');
    counters.forEach((counter) => {
        const target = Number(counter.dataset.count || 0);
        const duration = Number(counter.dataset.duration || 1.8);
        const suffix = counter.dataset.suffix || '';
        const start = { value: 0 };

        if (getGsap()) {
            window.gsap.to(start, {
                value: target,
                duration,
                ease: 'power2.out',
                onUpdate: () => {
                    const value = Math.round(start.value);
                    counter.textContent = `${value}${suffix}`;
                }
            });
        } else {
            counter.textContent = `${target}${suffix}`;
        }
    });
}

function enhanceAnchorScrolling(root = document) {
    const links = root.querySelectorAll('a[href^="#"]');
    links.forEach((link) => {
        link.addEventListener('click', (event) => {
            const targetId = link.getAttribute('href');
            const target = targetId ? document.querySelector(targetId) : null;
            if (!target) {
                return;
            }
            event.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
}

function setupRevealAnimations() {
    const gsap = getGsap();
    if (!gsap) {
        return;
    }

    const targets = [
        '.section-header',
        '.service-card',
        '.trainer-card',
        '.plan-card',
        '.testimonial-card',
        '.stat-card',
        '.dashboard-card',
        '.admin-stat',
        '.glass-card'
    ].join(', ');

    if (window.ScrollTrigger) {
        gsap.registerPlugin(window.ScrollTrigger);
    }

    gsap.utils.toArray(targets).forEach((element, index) => {
        gsap.fromTo(element, {
            y: 28,
            opacity: 0,
            scale: 0.98
        }, {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.7,
            ease: 'power3.out',
            delay: Math.min(index * 0.03, 0.35),
            scrollTrigger: window.ScrollTrigger ? {
                trigger: element,
                start: 'top 85%',
                toggleActions: 'play none none reverse'
            } : undefined
        });
    });
}

function setupSlider(slider, options = {}) {
    if (!slider) {
        return null;
    }

    const intervalMs = Number(options.intervalMs || 5000);
    const slides = Array.from(slider.children);
    if (!slides.length) {
        return null;
    }

    let index = 0;
    const goTo = (nextIndex) => {
        index = (nextIndex + slides.length) % slides.length;
        slider.style.transform = `translateX(${index * -100}%)`;
    };

    slider.style.display = 'flex';
    slider.style.transition = 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)';
    slides.forEach((slide) => {
        slide.style.flex = '0 0 100%';
        slide.style.minWidth = '100%';
    });

    let timer = window.setInterval(() => goTo(index + 1), intervalMs);
    const stop = () => {
        if (timer) {
            window.clearInterval(timer);
            timer = null;
        }
    };
    const start = () => {
        stop();
        timer = window.setInterval(() => goTo(index + 1), intervalMs);
    };

    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);

    return { goTo };
}

function setupStickyNav() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) {
        return;
    }

    const onScroll = () => {
        navbar.classList.toggle('is-scrolled', window.scrollY > 8);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
}

function setupSectionProgress() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link[href^="#"]');
    if (!sections.length || !navLinks.length) {
        return;
    }

    const byId = new Map(Array.from(navLinks).map((link) => [link.getAttribute('href').slice(1), link]));
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) {
                return;
            }

            navLinks.forEach((link) => link.classList.remove('active'));
            const link = byId.get(entry.target.id);
            if (link) {
                link.classList.add('active');
            }
        });
    }, {
        threshold: 0.45
    });

    sections.forEach((section) => observer.observe(section));
}

function setupHorizontalDrag(scroller) {
    if (!scroller) {
        return;
    }

    let dragging = false;
    let startX = 0;
    let scrollLeft = 0;

    scroller.addEventListener('pointerdown', (event) => {
        dragging = true;
        startX = event.pageX - scroller.offsetLeft;
        scrollLeft = scroller.scrollLeft;
        scroller.classList.add('is-dragging');
    });

    scroller.addEventListener('pointermove', (event) => {
        if (!dragging) {
            return;
        }
        event.preventDefault();
        const x = event.pageX - scroller.offsetLeft;
        const walk = (x - startX) * 1.25;
        scroller.scrollLeft = scrollLeft - walk;
    });

    const stop = () => {
        dragging = false;
        scroller.classList.remove('is-dragging');
    };

    scroller.addEventListener('pointerup', stop);
    scroller.addEventListener('pointerleave', stop);
}

function setupHeroParallax() {
    const hero = document.querySelector('.hero');
    if (!hero) {
        return;
    }

    hero.addEventListener('pointermove', (event) => {
        const canvas = hero.querySelector('canvas');
        const content = hero.querySelector('.hero-content');
        if (!canvas || !content) {
            return;
        }

        const rect = hero.getBoundingClientRect();
        if (!rect.width || !rect.height) {
            return;
        }

        const x = clamp(((event.clientX - rect.left) / rect.width) - 0.5, -0.5, 0.5);
        const y = clamp(((event.clientY - rect.top) / rect.height) - 0.5, -0.5, 0.5);
        canvas.style.transform = `translate3d(${x * 18}px, ${y * 12}px, 0) scale(1.03)`;
        content.style.transform = `translate3d(${x * -10}px, ${y * -8}px, 0)`;
    });
}

export function setupPageAnimations(root = document) {
    animateCounters(root);
    enhanceAnchorScrolling(root);
    setupRevealAnimations();
    setupStickyNav();
    setupSectionProgress();
    setupHeroParallax();

    const testimonials = document.querySelector('#testimonials-slider');
    setupSlider(testimonials);

    const scrollers = document.querySelectorAll('[data-drag-scroll="true"]');
    scrollers.forEach(setupHorizontalDrag);
}

export { animateCounters, enhanceAnchorScrolling, setupSlider, setupRevealAnimations };
