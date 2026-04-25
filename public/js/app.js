import { createSupabaseClient, formatMoney, loadRuntimeConfig, safeParseJson, slugify, TABLES, toSentence } from './runtime.js';
import { fitnessServices, fallbackClasses, fallbackPlans, fallbackTestimonials, fallbackTrainers, fitnessGoals, membershipTypes, workoutPresets } from './data.js';
import { applyDynamicImage, getDynamicImages } from './images.js';
import { createAuthScene, createCtaScene, createHeroScene, createHero3DScene } from './three.js';
import { setupPageAnimations } from './animations.js';

const state = {
    config: null,
    supabase: null,
    session: null,
    profile: null,
    role: 'guest',
    page: 'home',
    home: {
        trainers: [],
        plans: [],
        testimonials: [],
        classes: [],
        filter: '',
        billing: 'monthly'
    },
    dashboard: {
        bookings: [],
        workoutPlan: null,
        classes: [],
        trainers: []
    },
    admin: {
        users: [],
        trainers: [],
        bookings: [],
        plans: [],
        userSearch: ''
    },
    scenes: [],
    channels: []
};

const qs = (selector, root = document) => root.querySelector(selector);
const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDateLabel(value) {
    if (!value) {
        return 'TBD';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    }).format(date);
}

function formatTimeLabel(value) {
    if (!value) {
        return 'Any time';
    }

    const [hours, minutes] = String(value).split(':');
    const parsedHours = Number(hours);
    const meridiem = parsedHours >= 12 ? 'PM' : 'AM';
    const displayHours = parsedHours % 12 || 12;
    return `${displayHours}:${minutes || '00'} ${meridiem}`;
}

function membershipLabel(value) {
    return toSentence(value || 'basic');
}

function goalLabel(value) {
    const matched = fitnessGoals.find((goal) => goal.value === value);
    return matched ? matched.label : toSentence(value || 'general_fitness');
}

function showToast(message, type = 'info') {
    const container = qs('#toast-container');
    if (!container) {
        return;
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-icon"><i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'triangle-exclamation' : 'info-circle'}"></i></div>
        <div class="toast-body">${escapeHtml(message)}</div>
    `;

    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    window.setTimeout(() => {
        toast.classList.remove('show');
        window.setTimeout(() => toast.remove(), 250);
    }, 3200);
}

function setLoading(visible) {
    const overlay = qs('#loading-overlay');
    if (!overlay) {
        return;
    }
    overlay.classList.toggle('is-visible', Boolean(visible));
}

function showModal(id) {
    const modal = qs(`#${id}`);
    if (modal) {
        modal.classList.add('is-open');
    }
}

async function ensureThreeLibrary() {
    if (window.THREE) {
        return;
    }

    await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Three.js failed to load.'));
        document.head.appendChild(script);
    });
}

function hideModal(id) {
    const modal = qs(`#${id}`);
    if (modal) {
        modal.classList.remove('is-open');
    }
}

function hideAllModals() {
    qsa('.modal').forEach((modal) => modal.classList.remove('is-open'));
}

function getCurrentPage() {
    const body = document.body;
    if (body.classList.contains('auth-page') || qs('#login-form') || qs('#signup-form')) {
        return 'auth';
    }
    if (qs('#tab-dashboard') || qs('#admin-main') || qs('.admin-main')) {
        return 'admin';
    }
    if (qs('#dashboard') || qs('#booking-form') || qs('#upcoming-bookings')) {
        return 'dashboard';
    }
    return 'home';
}

function getRedirectTarget() {
    try {
        const params = new URLSearchParams(window.location.search);
        return params.get('redirect') || 'dashboard.html';
    } catch {
        return 'dashboard.html';
    }
}

function setTheme(theme) {
    const normalized = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = normalized;
    localStorage.setItem('fitzone-theme', normalized);

    const toggle = qs('#theme-toggle');
    if (toggle) {
        const icon = toggle.querySelector('i');
        if (icon) {
            icon.className = normalized === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
        }
    }
}

function initTheme() {
    setTheme(localStorage.getItem('fitzone-theme') || 'dark');
    const toggle = qs('#theme-toggle');
    if (toggle) {
        toggle.addEventListener('click', () => {
            setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
        });
    }
}

function initMobileNav() {
    const button = qs('#mobile-toggle');
    const navLinks = qs('.nav-links');
    if (!button || !navLinks) {
        return;
    }

    button.addEventListener('click', () => {
        navLinks.classList.toggle('is-open');
    });

    navLinks.addEventListener('click', (event) => {
        if (event.target.closest('a')) {
            navLinks.classList.remove('is-open');
        }
    });
}

function updateAuthButtons() {
    const authButtons = qs('#auth-buttons');
    const userMenu = qs('#user-menu');
    const dashboardLink = qs('[data-user-nav="dashboard"]');
    const logoutButtons = qsa('#logout-btn');

    const loggedIn = Boolean(state.session?.user);
    if (authButtons) {
        authButtons.classList.toggle('hidden', loggedIn);
    }
    if (userMenu) {
        userMenu.classList.toggle('hidden', !loggedIn);
    }
    if (dashboardLink) {
        dashboardLink.classList.toggle('hidden', !loggedIn);
    }

    logoutButtons.forEach((button) => {
        button.onclick = async () => {
            if (!state.supabase) {
                return;
            }
            await state.supabase.auth.signOut();
            state.session = null;
            state.profile = null;
            state.role = 'guest';
            showToast('You have been logged out.', 'success');
            if (state.page !== 'home') {
                window.location.href = 'index.html';
            }
        };
    });
}

async function loadSupabase() {
    state.config = await loadRuntimeConfig();
    state.supabase = await createSupabaseClient(state.config);
}

async function fetchSingle(table, builder) {
    if (!state.supabase) {
        return null;
    }

    const response = await builder(state.supabase.from(table).select('*'));
    if (response.error) {
        throw response.error;
    }
    return response.data;
}

async function queryMany(table, builder) {
    if (!state.supabase) {
        return [];
    }

    const response = await builder(state.supabase.from(table).select('*'));
    if (response.error) {
        throw response.error;
    }
    return response.data || [];
}

async function loadSession() {
    if (!state.supabase) {
        return;
    }

    const { data, error } = await state.supabase.auth.getSession();
    if (error) {
        throw error;
    }

    state.session = data.session || null;
}

async function loadProfile() {
    if (!state.supabase || !state.session?.user) {
        state.profile = null;
        state.role = 'guest';
        return null;
    }

    const { data, error } = await state.supabase
        .from(TABLES.PROFILES)
        .select('*')
        .eq('id', state.session.user.id)
        .maybeSingle();

    if (error) {
        throw error;
    }

    let profile = data;
    if (!profile) {
        const metadata = state.session.user.user_metadata || {};
        const payload = {
            id: state.session.user.id,
            email: state.session.user.email,
            full_name: metadata.full_name || state.session.user.email?.split('@')[0] || 'Member',
            fitness_goal: metadata.fitness_goal || 'general_fitness',
            membership_type: metadata.membership_type || 'basic',
            role: 'member'
        };

        const insert = await state.supabase.from(TABLES.PROFILES).upsert(payload).select('*').single();
        if (insert.error) {
            throw insert.error;
        }
        profile = insert.data;
    }

    state.profile = profile;
    state.role = profile?.role || 'member';
    return profile;
}

async function ensureWorkoutPlan(profile) {
    if (!state.supabase || !state.session?.user || !profile) {
        return null;
    }

    const { data, error } = await state.supabase
        .from(TABLES.WORKOUT_PLANS)
        .select('*')
        .eq('user_id', state.session.user.id)
        .maybeSingle();

    if (error) {
        throw error;
    }

    if (data) {
        return data;
    }

    const preset = workoutPresets[profile.fitness_goal] || workoutPresets.general_fitness;
    const payload = {
        user_id: state.session.user.id,
        plan_name: preset.title,
        plan_type: profile.fitness_goal,
        exercises: preset.plan.map((item, index) => ({
            day: index + 1,
            title: item
        })),
        diet_plan: {
            breakfast: preset.diet[0],
            lunch: preset.diet[1] || preset.diet[0],
            dinner: preset.diet[2] || preset.diet[0],
            focus: preset.focus
        }
    };

    const insert = await state.supabase.from(TABLES.WORKOUT_PLANS).insert(payload).select('*').single();
    if (insert.error) {
        throw insert.error;
    }
    return insert.data;
}

async function loadHomeData() {
    if (!state.supabase) {
        state.home.trainers = fallbackTrainers;
        state.home.plans = fallbackPlans;
        state.home.testimonials = fallbackTestimonials;
        state.home.classes = fallbackClasses;
        return;
    }

    const [trainers, plans, testimonials, classes] = await Promise.all([
        queryMany(TABLES.TRAINERS, (request) => request.order('created_at', { ascending: false })),
        queryMany(TABLES.MEMBERSHIP_PLANS, (request) => request.eq('is_active', true).order('price', { ascending: true })),
        queryMany(TABLES.TESTIMONIALS, (request) => request.eq('is_active', true).order('created_at', { ascending: false })),
        queryMany(TABLES.CLASSES, (request) => request.order('created_at', { ascending: false }))
    ]);

    state.home.trainers = trainers.length ? trainers : fallbackTrainers;
    state.home.plans = plans.length ? plans : fallbackPlans;
    state.home.testimonials = testimonials.length ? testimonials : fallbackTestimonials;
    state.home.classes = classes.length ? classes : fallbackClasses;
}

async function loadDashboardData() {
    if (!state.supabase || !state.session?.user) {
        return;
    }

    const userId = state.session.user.id;
    const [bookings, classes, trainers, workoutPlan] = await Promise.all([
        state.supabase
            .from(TABLES.BOOKINGS)
            .select('id, booking_date, start_time, end_time, status, classes(name,class_type,duration_minutes), trainers(name,specialty)')
            .eq('user_id', userId)
            .order('booking_date', { ascending: true })
            .order('start_time', { ascending: true }),
        queryMany(TABLES.CLASSES, (request) => request.order('name', { ascending: true })),
        queryMany(TABLES.TRAINERS, (request) => request.order('name', { ascending: true })),
        ensureWorkoutPlan(state.profile)
    ]);

    if (bookings.error) {
        throw bookings.error;
    }

    state.dashboard.bookings = bookings.data || [];
    state.dashboard.classes = classes;
    state.dashboard.trainers = trainers;
    state.dashboard.workoutPlan = workoutPlan;
}

async function loadAdminData() {
    if (!state.supabase || state.role !== 'admin') {
        return;
    }

    const [users, trainers, bookings, plans] = await Promise.all([
        queryMany(TABLES.PROFILES, (request) => request.order('created_at', { ascending: false })),
        queryMany(TABLES.TRAINERS, (request) => request.order('created_at', { ascending: false })),
        state.supabase
            .from(TABLES.BOOKINGS)
            .select('id, booking_date, start_time, status, profiles(full_name,email), classes(name,class_type), trainers(name,specialty)')
            .order('booking_date', { ascending: false })
            .order('start_time', { ascending: false }),
        queryMany(TABLES.MEMBERSHIP_PLANS, (request) => request.order('price', { ascending: true }))
    ]);

    if (bookings.error) {
        throw bookings.error;
    }

    state.admin.users = users;
    state.admin.trainers = trainers;
    state.admin.bookings = bookings.data || [];
    state.admin.plans = plans;
}

function renderServices() {
    const serviceCards = qsa('.service-card');
    serviceCards.forEach((card, index) => {
        const service = fitnessServices[index];
        if (!service) {
            return;
        }

        const image = card.querySelector('img');
        if (image) {
            image.classList.add('is-loading');
            applyDynamicImage(image, service.imageQuery, {
                config: state.config,
                ttl: 1000 * 60 * 60
            });
        }
    });
}

async function setTrainerCardImages(cards, trainers) {
    const imageQueries = await Promise.all(trainers.map((trainer) => getDynamicImages(trainer.imageQuery || `${trainer.name} fitness portrait`, 1, {
        config: state.config,
        orientation: 'portrait'
    })));

    cards.forEach((card, index) => {
        const image = card.querySelector('img');
        if (image && imageQueries[index]?.[0]) {
            image.src = imageQueries[index][0].url;
            image.alt = trainers[index]?.name || 'Trainer';
            image.dataset.creditName = imageQueries[index][0].creditName || '';
            image.dataset.creditUrl = imageQueries[index][0].creditUrl || '';
            image.classList.remove('is-loading');
        }
    });
}

function buildRatingStars(rating = 5) {
    return Array.from({ length: 5 }, (_, index) => `<i class="fas fa-star ${index < rating ? 'is-filled' : ''}"></i>`).join('');
}

function renderTrainersGrid() {
    const container = qs('#trainers-grid');
    if (!container) {
        return;
    }

    const trainers = (state.home.trainers || []).filter((trainer) => {
        const needle = state.home.filter.trim().toLowerCase();
        if (!needle) {
            return true;
        }
        return [trainer.name, trainer.specialty, trainer.bio, ...(trainer.certifications || [])]
            .join(' ')
            .toLowerCase()
            .includes(needle);
    });

    container.innerHTML = `
        <div class="section-toolbar">
            <div class="pill-group" id="trainer-filters">
                <button class="pill is-active" data-filter="">All</button>
                <button class="pill" data-filter="strength">Strength</button>
                <button class="pill" data-filter="yoga">Yoga</button>
                <button class="pill" data-filter="cardio">Cardio</button>
                <button class="pill" data-filter="nutrition">Nutrition</button>
            </div>
            <label class="search-shell">
                <i class="fas fa-search"></i>
                <input id="trainer-search" type="search" placeholder="Search trainers, specialties, certifications" value="${escapeHtml(state.home.filter)}">
            </label>
        </div>
        <div class="trainer-grid" id="trainer-card-grid"></div>
    `;

    const cardGrid = qs('#trainer-card-grid', container);
    if (!cardGrid) {
        return;
    }

    if (!trainers.length) {
        cardGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-user-ninja"></i>
                <h3>No trainers found</h3>
                <p>Try a different keyword or clear your search.</p>
            </div>
        `;
        return;
    }

    cardGrid.innerHTML = trainers.map((trainer, index) => `
        <article class="trainer-card glass-card" data-trainer-id="${escapeHtml(trainer.id || index)}">
            <div class="trainer-image">
                <img class="is-loading" alt="${escapeHtml(trainer.name)}" loading="lazy">
                <div class="trainer-badge">${escapeHtml(trainer.specialty)}</div>
            </div>
            <div class="trainer-body">
                <div class="trainer-meta">
                    <h3>${escapeHtml(trainer.name)}</h3>
                    <span>${escapeHtml(String(trainer.experience || 0))} years</span>
                </div>
                <p>${escapeHtml(trainer.bio || 'Elite trainer helping members stay accountable.')}</p>
                <div class="trainer-tags">
                    ${(trainer.certifications || []).map((cert) => `<span>${escapeHtml(cert)}</span>`).join('')}
                </div>
                <div class="trainer-footer">
                    <div class="rating">${buildRatingStars(Number(trainer.rating || 5))}</div>
                    <button class="btn btn-primary btn-sm book-trainer-btn" data-book-trainer="${escapeHtml(trainer.id)}">Book Trainer</button>
                </div>
            </div>
        </article>
    `).join('');

    setTrainerCardImages(qsa('.trainer-card', cardGrid), trainers);
    bindTrainerFilters(container);
}

function bindTrainerFilters(root = document) {
    const search = qs('#trainer-search', root);
    if (search) {
        search.addEventListener('input', (event) => {
            state.home.filter = event.target.value;
            renderTrainersGrid();
            setupPageAnimations();
        });
    }

    qsa('[data-filter]', root).forEach((button) => {
        button.addEventListener('click', () => {
            qsa('[data-filter]', root).forEach((pill) => pill.classList.remove('is-active'));
            button.classList.add('is-active');
            state.home.filter = button.dataset.filter || '';
            renderTrainersGrid();
            setupPageAnimations();
        });
    });
}

function renderPlansGrid() {
    const grid = qs('#plans-grid');
    if (!grid) {
        return;
    }

    const plans = state.home.plans || fallbackPlans;
    grid.innerHTML = plans.map((plan) => {
        const monthly = Number(plan.price || 0);
        const yearly = monthly * 12 * 0.8;
        const displayPrice = state.home.billing === 'yearly' ? yearly : monthly;
        const displaySuffix = state.home.billing === 'yearly' ? '/year' : '/month';
        const yearlyNote = state.home.billing === 'yearly' ? 'Billed annually, save 20%' : 'Flexible monthly billing';

        return `
            <article class="plan-card glass-card" style="--plan-color: ${escapeHtml(plan.color || '#6366f1')}">
                <div class="plan-header">
                    <span class="plan-name">${escapeHtml(plan.name)}</span>
                    <div class="plan-price">${formatMoney(displayPrice)}<small>${displaySuffix}</small></div>
                </div>
                <p class="plan-note">${escapeHtml(yearlyNote)}</p>
                <ul class="plan-features">
                    ${(plan.features || []).map((feature) => `<li><i class="fas fa-check"></i>${escapeHtml(feature)}</li>`).join('')}
                </ul>
                <button class="btn btn-primary btn-block plan-cta" data-plan-id="${escapeHtml(plan.id || plan.name)}">Choose Plan</button>
            </article>
        `;
    }).join('');
}

async function renderTestimonials() {
    const slider = qs('#testimonials-slider');
    if (!slider) {
        return;
    }

    const testimonials = state.home.testimonials || fallbackTestimonials;
    const images = await Promise.all(testimonials.map((item) => getDynamicImages(item.imageQuery || 'fitness member portrait', 1, {
        config: state.config,
        orientation: 'portrait'
    })));

    slider.innerHTML = testimonials.map((testimonial, index) => `
        <article class="testimonial-card glass-card">
            <div class="testimonial-avatar">
                <img class="is-loading" alt="${escapeHtml(testimonial.name)}" loading="lazy">
            </div>
            <div class="testimonial-rating">${buildRatingStars(Number(testimonial.rating || 5))}</div>
            <p>${escapeHtml(testimonial.content)}</p>
            <strong>${escapeHtml(testimonial.name)}</strong>
        </article>
    `).join('');

    qsa('.testimonial-card img', slider).forEach((img, index) => {
        if (images[index]?.[0]) {
            img.src = images[index][0].url;
            img.alt = testimonials[index]?.name || 'Member';
            img.classList.remove('is-loading');
        }
    });
}

async function renderHomePage() {
    await loadHomeData();
    renderServices();
    renderTrainersGrid();
    renderPlansGrid();
    await renderTestimonials();

    await ensureThreeLibrary();
    const heroCanvas = qs('#hero-canvas');
    const hero3DCanvas = qs('#hero-3d-canvas');
    const ctaCanvas = qs('#cta-canvas');
    const authCanvas = qs('#auth-canvas');
    state.scenes.forEach((scene) => scene?.destroy?.());
    state.scenes = [];
    if (heroCanvas) {
        state.scenes.push(createHeroScene(heroCanvas));
    }
    if (hero3DCanvas) {
        state.scenes.push(createHero3DScene(hero3DCanvas));
    }
    if (ctaCanvas) {
        state.scenes.push(createCtaScene(ctaCanvas));
    }
    if (authCanvas) {
        state.scenes.push(createAuthScene(authCanvas));
    }

    setupPageAnimations();
    bindHomeActions();
}

function bindHomeActions() {
    qsa('.toggle-btn').forEach((button) => {
        button.addEventListener('click', () => {
            qsa('.toggle-btn').forEach((item) => item.classList.remove('active'));
            button.classList.add('active');
            state.home.billing = button.dataset.billing || 'monthly';
            renderPlansGrid();
        });
    });

    qsa('.book-trainer-btn').forEach((button) => {
        button.addEventListener('click', () => {
            if (!state.session?.user) {
                window.location.href = 'login.html?redirect=dashboard.html';
                return;
            }
            const trainerId = button.dataset.bookTrainer;
            showBookingModal({ trainerId });
        });
    });

    qsa('.plan-cta').forEach((button) => {
        button.addEventListener('click', () => {
            if (!state.session?.user) {
                window.location.href = 'signup.html?redirect=dashboard.html';
                return;
            }
            const plan = state.home.plans.find((item) => String(item.id || item.name) === button.dataset.planId);
            if (plan) {
                updateProfile({ membership_type: plan.name.toLowerCase() });
            }
            showToast(`Plan ${button.dataset.planId} selected.`, 'success');
        });
    });
}

function fillSelect(select, items, options = {}) {
    if (!select) {
        return;
    }

    const { placeholder = 'Choose...', labelKey = 'name', valueKey = 'id', selectedValue = '' } = options;
    select.innerHTML = `
        <option value="">${escapeHtml(placeholder)}</option>
        ${items.map((item) => `<option value="${escapeHtml(item[valueKey])}" ${String(item[valueKey]) === String(selectedValue) ? 'selected' : ''}>${escapeHtml(item[labelKey])}</option>`).join('')}
    `;
}

function renderDashboardStats() {
    const profile = state.profile || {};
    const bookings = state.dashboard.bookings || [];
    const activeBookings = bookings.filter((booking) => booking.status !== 'cancelled');
    const completed = bookings.filter((booking) => booking.status === 'completed').length;
    const hours = Math.round(activeBookings.length * 1.2);
    const planProgress = Math.min(100, completed * 20 + activeBookings.length * 8);

    const mappings = [
        ['#classes-attended', String(completed || bookings.length || 0)],
        ['#streak-days', String(Math.max(1, Math.min(30, activeBookings.length * 2 || 1)))],
        ['#achievements', String(Math.max(1, Math.min(20, completed + 2)))],
        ['#hours-trained', `${hours}h`]
    ];

    mappings.forEach(([selector, value]) => {
        const element = qs(selector);
        if (element) {
            element.textContent = value;
        }
    });

    const progressFill = qs('.progress-fill');
    const progressText = qs('#progress-text');
    if (progressFill) {
        progressFill.style.width = `${planProgress}%`;
    }
    if (progressText) {
        progressText.textContent = `${planProgress}% Complete`;
    }

    const focus = qs('#current-focus');
    if (focus) {
        focus.textContent = goalLabel(profile.fitness_goal);
    }
}

function renderDashboardProfile() {
    const profile = state.profile || {};
    const userName = qs('#user-name');
    const userEmail = qs('#user-email');
    const membershipBadge = qs('#membership-badge');
    const editName = qs('#edit-name');
    const editGoal = qs('#edit-goal');
    const editMembership = qs('#edit-membership');

    if (userName) userName.textContent = profile.full_name || state.session?.user?.email || 'Member';
    if (userEmail) userEmail.textContent = profile.email || state.session?.user?.email || '';
    if (membershipBadge) membershipBadge.textContent = membershipLabel(profile.membership_type);
    if (editName) editName.value = profile.full_name || '';
    if (editGoal) editGoal.value = profile.fitness_goal || 'general_fitness';
    if (editMembership) editMembership.value = profile.membership_type || 'basic';
}

function renderDashboardBookings() {
    const container = qs('#upcoming-bookings');
    if (!container) {
        return;
    }

    const bookings = state.dashboard.bookings || [];
    if (!bookings.length) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-times"></i>
                <p>No upcoming bookings</p>
                <button class="btn btn-primary" id="book-now-btn">Book Now</button>
            </div>
        `;
        const button = qs('#book-now-btn', container);
        if (button) {
            button.addEventListener('click', () => showBookingModal());
        }
        return;
    }

    container.innerHTML = bookings.map((booking) => `
        <article class="booking-row">
            <div>
                <strong>${escapeHtml(booking.classes?.name || 'Fitness Class')}</strong>
                <p>${escapeHtml(booking.trainers?.name || 'Any trainer')} • ${escapeHtml(booking.classes?.class_type || 'class')}</p>
            </div>
            <div class="booking-meta">
                <span>${escapeHtml(formatDateLabel(booking.booking_date))}</span>
                <span>${escapeHtml(formatTimeLabel(booking.start_time))}</span>
                <span class="status-pill status-${escapeHtml(booking.status)}">${escapeHtml(booking.status)}</span>
            </div>
        </article>
    `).join('');
}

function renderWorkoutPlan() {
    const container = qs('#workout-plan');
    const plan = state.dashboard.workoutPlan;
    const goal = state.profile?.fitness_goal || 'general_fitness';
    const preset = workoutPresets[goal] || workoutPresets.general_fitness;

    const exercises = plan?.exercises || preset.plan.map((item, index) => ({ day: index + 1, title: item }));
    const diet = plan?.diet_plan || {
        breakfast: preset.diet[0],
        lunch: preset.diet[1] || preset.diet[0],
        dinner: preset.diet[2] || preset.diet[0]
    };

    if (!container) {
        return;
    }

    container.innerHTML = `
        <div class="workout-preview">
            <h4>Current Focus: <span id="current-focus">${escapeHtml(preset.title)}</span></h4>
            <p>${escapeHtml(preset.focus)}</p>
            <ul class="workout-list">
                ${(exercises || []).slice(0, 4).map((exercise) => `<li><span>Day ${escapeHtml(String(exercise.day || 1))}</span><strong>${escapeHtml(exercise.title || exercise)}</strong></li>`).join('')}
            </ul>
            <div class="workout-progress">
                <div class="progress-bar">
                    <div class="progress-fill" style="width: 0%"></div>
                </div>
                <span id="progress-text">0% Complete</span>
            </div>
            <div class="diet-snapshot">
                <span>${escapeHtml(diet.breakfast || '')}</span>
                <span>${escapeHtml(diet.lunch || '')}</span>
                <span>${escapeHtml(diet.dinner || '')}</span>
            </div>
        </div>
    `;
}

function renderDietPlan() {
    const breakfast = qs('#breakfast-plan');
    const lunch = qs('#lunch-plan');
    const dinner = qs('#dinner-plan');
    const goal = state.profile?.fitness_goal || 'general_fitness';
    const preset = workoutPresets[goal] || workoutPresets.general_fitness;

    if (breakfast) breakfast.textContent = preset.diet[0];
    if (lunch) lunch.textContent = preset.diet[1] || preset.diet[0];
    if (dinner) dinner.textContent = preset.diet[2] || preset.diet[0];
}

function renderTrainerBookingList() {
    const container = qs('#trainers-list');
    if (!container) {
        return;
    }

    const trainers = state.dashboard.trainers || fallbackTrainers;
    container.innerHTML = trainers.map((trainer) => `
        <article class="mini-trainer-card">
            <div>
                <strong>${escapeHtml(trainer.name)}</strong>
                <p>${escapeHtml(trainer.specialty)}</p>
            </div>
            <button class="btn btn-sm btn-primary" data-book-trainer="${escapeHtml(trainer.id)}">Book</button>
        </article>
    `).join('');

    qsa('[data-book-trainer]', container).forEach((button) => {
        button.addEventListener('click', () => {
            showBookingModal({ trainerId: button.dataset.bookTrainer });
        });
    });
}

function renderBookingOptions() {
    fillSelect(qs('#class-select'), state.dashboard.classes.length ? state.dashboard.classes : fallbackClasses, {
        placeholder: 'Choose a class...',
        labelKey: 'name',
        valueKey: 'id'
    });

    fillSelect(qs('#trainer-select'), state.dashboard.trainers.length ? state.dashboard.trainers : fallbackTrainers, {
        placeholder: 'Any trainer',
        labelKey: 'name',
        valueKey: 'id'
    });

    const dateInput = qs('#booking-date');
    if (dateInput) {
        const today = new Date();
        today.setDate(today.getDate() + 1);
        dateInput.min = today.toISOString().slice(0, 10);
        dateInput.value = dateInput.value || today.toISOString().slice(0, 10);
    }
}

async function renderDashboardPage() {
    if (!state.session?.user) {
        window.location.href = `login.html?redirect=${encodeURIComponent(getRedirectTarget())}`;
        return;
    }

    await loadProfile();
    await loadDashboardData();
    renderDashboardProfile();
    renderDashboardStats();
    renderDashboardBookings();
    renderWorkoutPlan();
    renderDietPlan();
    renderTrainerBookingList();
    renderBookingOptions();
    setupPageAnimations();

    const params = new URLSearchParams(window.location.search);
    if (params.has('trainer') || params.has('class')) {
        showBookingModal({
            trainerId: params.get('trainer') || '',
            classId: params.get('class') || ''
        });
    }

    qsa('[data-book-trainer]').forEach((button) => {
        button.addEventListener('click', () => showBookingModal({ trainerId: button.dataset.bookTrainer }));
    });
}

function renderAdminStats() {
    const totalUsers = qs('#total-users');
    const totalBookings = qs('#total-bookings');
    const totalRevenue = qs('#total-revenue');
    const totalTrainers = qs('#total-trainers');

    if (totalUsers) totalUsers.textContent = String(state.admin.users.length);
    if (totalBookings) totalBookings.textContent = String(state.admin.bookings.length);
    if (totalRevenue) {
        const revenue = state.admin.plans.reduce((sum, plan) => sum + Number(plan.price || 0), 0);
        totalRevenue.textContent = formatMoney(revenue);
    }
    if (totalTrainers) totalTrainers.textContent = String(state.admin.trainers.length);
}

function renderAdminUsers() {
    const tbody = qs('#users-table tbody');
    if (!tbody) {
        return;
    }

    const searchTerm = (qs('#user-search')?.value || state.admin.userSearch || '').trim().toLowerCase();
    if (qs('#user-search')) {
        state.admin.userSearch = qs('#user-search').value;
    }

    const users = state.admin.users.filter((user) => {
        if (!searchTerm) {
            return true;
        }
        return [
            user.full_name,
            user.email,
            user.membership_type,
            user.fitness_goal,
            user.role
        ].join(' ').toLowerCase().includes(searchTerm);
    });

    tbody.innerHTML = users.map((user) => `
        <tr data-user-row="${escapeHtml(user.id)}">
            <td>
                <strong>${escapeHtml(user.full_name || 'Member')}</strong>
                <div class="muted">${escapeHtml(user.role || 'member')}</div>
            </td>
            <td>${escapeHtml(user.email || '')}</td>
            <td>
                <select class="inline-select" data-user-membership="${escapeHtml(user.id)}">
                    ${membershipTypes.map((option) => `<option value="${escapeHtml(option.value)}" ${option.value === user.membership_type ? 'selected' : ''}>${escapeHtml(option.label)}</option>`).join('')}
                </select>
            </td>
            <td>
                <select class="inline-select" data-user-goal="${escapeHtml(user.id)}">
                    ${fitnessGoals.map((goal) => `<option value="${escapeHtml(goal.value)}" ${goal.value === user.fitness_goal ? 'selected' : ''}>${escapeHtml(goal.label)}</option>`).join('')}
                </select>
            </td>
            <td>${escapeHtml(formatDateLabel(user.created_at))}</td>
            <td class="table-actions">
                <button class="btn btn-sm btn-primary" data-save-user="${escapeHtml(user.id)}">Save</button>
                <button class="btn btn-sm btn-ghost" data-delete-user="${escapeHtml(user.id)}">Delete</button>
            </td>
        </tr>
    `).join('');

    qsa('[data-save-user]', tbody).forEach((button) => {
        button.addEventListener('click', async () => {
            const id = button.dataset.saveUser;
            await saveAdminUser(id);
        });
    });

    qsa('[data-delete-user]', tbody).forEach((button) => {
        button.addEventListener('click', async () => {
            const id = button.dataset.deleteUser;
            await deleteAdminProfile(id);
        });
    });
}

async function saveAdminUser(userId) {
    const membership = qs(`[data-user-membership="${CSS.escape(userId)}"]`)?.value || 'basic';
    const fitnessGoal = qs(`[data-user-goal="${CSS.escape(userId)}"]`)?.value || 'general_fitness';
    const { error } = await state.supabase
        .from(TABLES.PROFILES)
        .update({
            membership_type: membership,
            fitness_goal: fitnessGoal,
            updated_at: new Date().toISOString()
        })
        .eq('id', userId);

    if (error) {
        showToast(error.message, 'error');
        return;
    }

    showToast('User profile updated.', 'success');
    await loadAdminData();
    renderAdminPanel();
}

async function deleteAdminProfile(userId) {
    const confirmed = window.confirm('Delete this profile from Supabase?');
    if (!confirmed) {
        return;
    }

    const { error } = await state.supabase.from(TABLES.PROFILES).delete().eq('id', userId);
    if (error) {
        showToast(error.message, 'error');
        return;
    }

    showToast('Profile deleted.', 'success');
    await loadAdminData();
    renderAdminPanel();
}

function renderAdminTrainers() {
    const grid = qs('#trainers-admin-grid');
    if (!grid) {
        return;
    }

    grid.innerHTML = state.admin.trainers.map((trainer) => `
        <article class="admin-item-card glass-card">
            <h3>${escapeHtml(trainer.name)}</h3>
            <p>${escapeHtml(trainer.specialty)}</p>
            <small>${escapeHtml(String(trainer.experience || 0))} years experience</small>
            <div class="table-actions">
                <button class="btn btn-sm btn-primary" data-edit-trainer="${escapeHtml(trainer.id)}">Edit</button>
                <button class="btn btn-sm btn-ghost" data-remove-trainer="${escapeHtml(trainer.id)}">Delete</button>
            </div>
        </article>
    `).join('');

    qsa('[data-edit-trainer]', grid).forEach((button) => {
        button.addEventListener('click', () => openTrainerModal(button.dataset.editTrainer));
    });

    qsa('[data-remove-trainer]', grid).forEach((button) => {
        button.addEventListener('click', async () => {
            const confirmed = window.confirm('Remove this trainer?');
            if (!confirmed) {
                return;
            }
            const { error } = await state.supabase.from(TABLES.TRAINERS).delete().eq('id', button.dataset.removeTrainer);
            if (error) {
                showToast(error.message, 'error');
                return;
            }
            showToast('Trainer removed.', 'success');
            await loadAdminData();
            renderAdminPanel();
        });
    });
}

function renderAdminBookings() {
    const tbody = qs('#bookings-table tbody');
    if (!tbody) {
        return;
    }

    const filter = qs('#booking-status-filter')?.value || '';
    const bookings = filter ? state.admin.bookings.filter((booking) => booking.status === filter) : state.admin.bookings;

    tbody.innerHTML = bookings.map((booking) => `
        <tr data-booking-row="${escapeHtml(booking.id)}">
            <td>${escapeHtml(booking.profiles?.full_name || 'Member')}</td>
            <td>${escapeHtml(booking.classes?.name || 'Class')}</td>
            <td>${escapeHtml(booking.trainers?.name || 'Any trainer')}</td>
            <td>${escapeHtml(formatDateLabel(booking.booking_date))} ${escapeHtml(formatTimeLabel(booking.start_time))}</td>
            <td>
                <select class="inline-select" data-booking-status="${escapeHtml(booking.id)}">
                    ${['confirmed', 'completed', 'cancelled'].map((status) => `<option value="${status}" ${status === booking.status ? 'selected' : ''}>${escapeHtml(status)}</option>`).join('')}
                </select>
            </td>
            <td class="table-actions">
                <button class="btn btn-sm btn-primary" data-save-booking="${escapeHtml(booking.id)}">Save</button>
            </td>
        </tr>
    `).join('');

    qsa('[data-save-booking]', tbody).forEach((button) => {
        button.addEventListener('click', async () => {
            const id = button.dataset.saveBooking;
            const status = qs(`[data-booking-status="${CSS.escape(id)}"]`)?.value || 'confirmed';
            const { error } = await state.supabase.from(TABLES.BOOKINGS).update({ status }).eq('id', id);
            if (error) {
                showToast(error.message, 'error');
                return;
            }
            showToast('Booking updated.', 'success');
            await loadAdminData();
            renderAdminPanel();
        });
    });
}

function renderAdminPlans() {
    const grid = qs('#plans-admin-grid');
    if (!grid) {
        return;
    }

    grid.innerHTML = state.admin.plans.map((plan) => `
        <article class="admin-item-card glass-card" style="--plan-color: ${escapeHtml(plan.color || '#6366f1')}">
            <h3>${escapeHtml(plan.name)}</h3>
            <p>${formatMoney(plan.price)}/mo</p>
            <small>${escapeHtml((plan.features || []).join(' • '))}</small>
            <div class="table-actions">
                <button class="btn btn-sm btn-primary" data-edit-plan="${escapeHtml(plan.id)}">Edit</button>
                <button class="btn btn-sm btn-ghost" data-remove-plan="${escapeHtml(plan.id)}">Delete</button>
            </div>
        </article>
    `).join('');

    qsa('[data-edit-plan]', grid).forEach((button) => {
        button.addEventListener('click', () => openPlanModal(button.dataset.editPlan));
    });

    qsa('[data-remove-plan]', grid).forEach((button) => {
        button.addEventListener('click', async () => {
            const confirmed = window.confirm('Remove this membership plan?');
            if (!confirmed) {
                return;
            }
            const { error } = await state.supabase.from(TABLES.MEMBERSHIP_PLANS).delete().eq('id', button.dataset.removePlan);
            if (error) {
                showToast(error.message, 'error');
                return;
            }
            showToast('Plan removed.', 'success');
            await loadAdminData();
            renderAdminPanel();
        });
    });
}

function renderAdminPanel() {
    renderAdminStats();
    renderAdminUsers();
    renderAdminTrainers();
    renderAdminBookings();
    renderAdminPlans();
    setupPageAnimations();
}

async function renderAdminPage() {
    if (state.role !== 'admin') {
        showToast('Admin access required.', 'error');
        window.location.href = 'dashboard.html';
        return;
    }

    await loadAdminData();
    renderAdminPanel();
}

function bindAdminTabs() {
    qsa('.nav-tab').forEach((button) => {
        button.addEventListener('click', () => {
            const tab = button.dataset.tab;
            qsa('.nav-tab').forEach((item) => item.classList.remove('active'));
            qsa('.admin-tab-content').forEach((content) => content.classList.remove('active'));
            button.classList.add('active');
            const active = qs(`#tab-${tab}`);
            if (active) {
                active.classList.add('active');
            }
        });
    });

    const statusFilter = qs('#booking-status-filter');
    if (statusFilter) {
        statusFilter.addEventListener('change', renderAdminBookings);
    }

    const userSearch = qs('#user-search');
    if (userSearch) {
        userSearch.addEventListener('input', () => {
            state.admin.userSearch = userSearch.value;
            renderAdminUsers();
        });
    }
}

async function updateProfile(payload) {
    if (!state.supabase || !state.session?.user) {
        return;
    }

    const { error } = await state.supabase
        .from(TABLES.PROFILES)
        .update({
            ...payload,
            updated_at: new Date().toISOString()
        })
        .eq('id', state.session.user.id);

    if (error) {
        throw error;
    }

    await loadProfile();
    if (state.page === 'dashboard') {
        renderDashboardProfile();
        showToast('Profile updated.', 'success');
    }
}

function showEditProfile() {
    if (!state.session?.user) {
        window.location.href = 'login.html?redirect=dashboard.html';
        return;
    }

    const name = qs('#edit-name');
    const goal = qs('#edit-goal');
    const membership = qs('#edit-membership');
    if (name) name.value = state.profile?.full_name || '';
    if (goal) goal.value = state.profile?.fitness_goal || 'general_fitness';
    if (membership) membership.value = state.profile?.membership_type || 'basic';
    showModal('edit-profile-modal');
}

function showWorkoutPlan() {
    const plan = state.dashboard.workoutPlan || {};
    const summary = plan.plan_name || 'Your current workout plan is ready in the dashboard.';
    showToast(summary, 'success');
}

function showBookingModal(preselect = {}) {
    const modal = qs('#booking-modal');
    if (!modal) {
        const params = new URLSearchParams();
        if (preselect.trainerId) {
            params.set('trainer', preselect.trainerId);
        }
        if (preselect.classId) {
            params.set('class', preselect.classId);
        }
        const query = params.toString();
        window.location.href = `dashboard.html${query ? `?${query}` : ''}`;
        return;
    }

    renderBookingOptions();
    const classSelect = qs('#class-select');
    const trainerSelect = qs('#trainer-select');
    if (classSelect && preselect.classId) {
        classSelect.value = preselect.classId;
    }
    if (trainerSelect && preselect.trainerId) {
        trainerSelect.value = preselect.trainerId;
    }
    showModal('booking-modal');
}

function showAddTrainerModal() {
    openTrainerModal();
}

function showAddPlanModal() {
    openPlanModal();
}

function showAddUserModal() {
    showToast('Users are created through Supabase Auth sign-up. Edit profiles in this table.', 'info');
}

function openTrainerModal(trainerId = '') {
    const trainer = state.admin.trainers.find((item) => item.id === trainerId) || null;
    const idInput = qs('#trainer-id');
    const nameInput = qs('#trainer-name');
    const specialtyInput = qs('#trainer-specialty');
    const experienceInput = qs('#trainer-experience');
    const bioInput = qs('#trainer-bio');
    const imageInput = qs('#trainer-image');
    const certsInput = qs('#trainer-certifications');
    const title = qs('#trainer-modal-title');

    if (idInput) idInput.value = trainer?.id || '';
    if (nameInput) nameInput.value = trainer?.name || '';
    if (specialtyInput) specialtyInput.value = trainer?.specialty || '';
    if (experienceInput) experienceInput.value = trainer?.experience || 0;
    if (bioInput) bioInput.value = trainer?.bio || '';
    if (imageInput) imageInput.value = trainer?.image_url || '';
    if (certsInput) certsInput.value = Array.isArray(trainer?.certifications) ? trainer.certifications.join(', ') : '';
    if (title) title.textContent = trainer ? 'Edit Trainer' : 'Add Trainer';

    showModal('trainer-modal');
}

function openPlanModal(planId = '') {
    const plan = state.admin.plans.find((item) => item.id === planId) || null;
    const idInput = qs('#plan-id');
    const nameInput = qs('#plan-name');
    const priceInput = qs('#plan-price');
    const durationInput = qs('#plan-duration');
    const colorInput = qs('#plan-color');
    const featuresInput = qs('#plan-features');
    const title = qs('#plan-modal-title');

    if (idInput) idInput.value = plan?.id || '';
    if (nameInput) nameInput.value = plan?.name || '';
    if (priceInput) priceInput.value = plan?.price || 0;
    if (durationInput) durationInput.value = plan?.duration_days || 30;
    if (colorInput) colorInput.value = plan?.color || '#6366f1';
    if (featuresInput) featuresInput.value = Array.isArray(plan?.features) ? plan.features.join('\n') : '';
    if (title) title.textContent = plan ? 'Edit Plan' : 'Add Plan';

    showModal('plan-modal');
}

async function handleLoginSubmit(event) {
    event.preventDefault();
    if (!state.supabase) {
        showToast('Supabase is not configured yet.', 'error');
        return;
    }

    const email = qs('#email')?.value.trim();
    const password = qs('#password')?.value || '';
    const button = qs('#login-btn');
    button?.classList.add('is-loading');

    const { error } = await state.supabase.auth.signInWithPassword({ email, password });
    button?.classList.remove('is-loading');
    if (error) {
        showToast(error.message, 'error');
        return;
    }

    showToast('Welcome back.', 'success');
    window.location.href = getRedirectTarget();
}

async function handleSignupSubmit(event) {
    event.preventDefault();
    if (!state.supabase) {
        showToast('Supabase is not configured yet.', 'error');
        return;
    }

    const fullName = qs('#fullname')?.value.trim();
    const email = qs('#email')?.value.trim();
    const password = qs('#password')?.value || '';
    const fitnessGoal = qs('#goal')?.value || 'general_fitness';
    const membershipType = qs('#membership')?.value || 'basic';
    const button = qs('#signup-btn');
    button?.classList.add('is-loading');

    const { data, error } = await state.supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: fullName,
                fitness_goal: fitnessGoal,
                membership_type: membershipType
            }
        }
    });

    button?.classList.remove('is-loading');
    if (error) {
        showToast(error.message, 'error');
        return;
    }

    if (data?.session?.user) {
        await loadSession();
        await loadProfile();
        await ensureWorkoutPlan(state.profile);
        window.location.href = getRedirectTarget();
        return;
    }

    showToast('Account created. Check your email for confirmation.', 'success');
}

async function handleBookingSubmit(event) {
    event.preventDefault();
    if (!state.supabase || !state.session?.user) {
        showToast('Please sign in first.', 'error');
        return;
    }

    const classId = qs('#class-select')?.value || '';
    const trainerId = qs('#trainer-select')?.value || '';
    const bookingDate = qs('#booking-date')?.value || '';
    const startTime = qs('#time-select')?.value || '';

    if (!classId || !bookingDate || !startTime) {
        showToast('Choose a class, date, and time.', 'error');
        return;
    }

    const selectedClass = (state.dashboard.classes || fallbackClasses).find((item) => item.id === classId);
    const duration = Number(selectedClass?.duration_minutes || 60);
    const existing = await state.supabase
        .from(TABLES.BOOKINGS)
        .select('id')
        .eq('user_id', state.session.user.id)
        .eq('booking_date', bookingDate)
        .eq('start_time', startTime)
        .maybeSingle();

    if (existing.error) {
        showToast(existing.error.message, 'error');
        return;
    }
    if (existing.data) {
        showToast('You already have a booking in that time slot.', 'error');
        return;
    }

    const startParts = startTime.split(':').map(Number);
    const endDate = new Date(`${bookingDate}T00:00:00`);
    endDate.setHours(startParts[0], startParts[1] || 0, 0, 0);
    endDate.setMinutes(endDate.getMinutes() + duration);
    const endTime = endDate.toTimeString().slice(0, 8);

    const { error } = await state.supabase.from(TABLES.BOOKINGS).insert({
        user_id: state.session.user.id,
        class_id: classId,
        trainer_id: trainerId || null,
        booking_date: bookingDate,
        start_time: startTime,
        end_time: endTime,
        status: 'confirmed'
    });

    if (error) {
        showToast(error.message, 'error');
        return;
    }

    showToast('Booking confirmed.', 'success');
    hideModal('booking-modal');
    await loadDashboardData();
    renderDashboardBookings();
    renderDashboardStats();
}

async function handleEditProfileSubmit(event) {
    event.preventDefault();
    const fullName = qs('#edit-name')?.value.trim();
    const phone = qs('#edit-phone')?.value.trim();
    const fitnessGoal = qs('#edit-goal')?.value || 'general_fitness';
    const membershipType = qs('#edit-membership')?.value || 'basic';
    await updateProfile({
        full_name: fullName,
        phone,
        fitness_goal: fitnessGoal,
        membership_type: membershipType
    });
    hideModal('edit-profile-modal');
}

async function handleTrainerFormSubmit(event) {
    event.preventDefault();
    const id = qs('#trainer-id')?.value || '';
    const payload = {
        name: qs('#trainer-name')?.value.trim(),
        specialty: qs('#trainer-specialty')?.value.trim(),
        experience: Number(qs('#trainer-experience')?.value || 0),
        bio: qs('#trainer-bio')?.value.trim(),
        image_url: qs('#trainer-image')?.value.trim(),
        certifications: (qs('#trainer-certifications')?.value || '')
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
    };

    const request = id
        ? state.supabase.from(TABLES.TRAINERS).update(payload).eq('id', id)
        : state.supabase.from(TABLES.TRAINERS).insert(payload);
    const { error } = await request;

    if (error) {
        showToast(error.message, 'error');
        return;
    }

    showToast(id ? 'Trainer updated.' : 'Trainer created.', 'success');
    hideModal('trainer-modal');
    await loadAdminData();
    renderAdminPanel();
}

async function handlePlanFormSubmit(event) {
    event.preventDefault();
    const id = qs('#plan-id')?.value || '';
    const payload = {
        name: qs('#plan-name')?.value.trim(),
        price: Number(qs('#plan-price')?.value || 0),
        duration_days: Number(qs('#plan-duration')?.value || 30),
        color: qs('#plan-color')?.value || '#6366f1',
        features: (qs('#plan-features')?.value || '')
            .split('\n')
            .map((item) => item.trim())
            .filter(Boolean)
    };

    const request = id
        ? state.supabase.from(TABLES.MEMBERSHIP_PLANS).update(payload).eq('id', id)
        : state.supabase.from(TABLES.MEMBERSHIP_PLANS).insert(payload);
    const { error } = await request;

    if (error) {
        showToast(error.message, 'error');
        return;
    }

    showToast(id ? 'Plan updated.' : 'Plan created.', 'success');
    hideModal('plan-modal');
    await loadAdminData();
    renderAdminPanel();
}

function bindGlobalForms() {
    const loginForm = qs('#login-form');
    const signupForm = qs('#signup-form');
    const bookingForm = qs('#booking-form');
    const editProfileForm = qs('#edit-profile-form');
    const trainerForm = qs('#trainer-form');
    const planForm = qs('#plan-form');
    const contactForm = qs('#contact-form');

    loginForm?.addEventListener('submit', handleLoginSubmit);
    signupForm?.addEventListener('submit', handleSignupSubmit);
    bookingForm?.addEventListener('submit', handleBookingSubmit);
    editProfileForm?.addEventListener('submit', handleEditProfileSubmit);
    trainerForm?.addEventListener('submit', handleTrainerFormSubmit);
    planForm?.addEventListener('submit', handlePlanFormSubmit);

    contactForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        showToast('Thanks for reaching out. We will reply shortly.', 'success');
        contactForm.reset();
    });

    qsa('.modal').forEach((modal) => {
        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                modal.classList.remove('is-open');
            }
        });
    });
}

function togglePassword() {
    const password = qs('#password');
    if (!password) {
        return;
    }

    password.type = password.type === 'password' ? 'text' : 'password';
}

function loginWithGoogle() {
    showToast('Configure Google OAuth in Supabase Auth to enable social login.', 'info');
}

function setupRealTime() {
    if (!state.supabase || !state.session?.user) {
        return;
    }

    state.channels.forEach((channel) => state.supabase.removeChannel(channel));
    state.channels = [];

    const subscriptions = [
        TABLES.TRAINERS,
        TABLES.MEMBERSHIP_PLANS,
        TABLES.TESTIMONIALS,
        TABLES.BOOKINGS,
        TABLES.WORKOUT_PLANS,
        TABLES.PROFILES
    ];

    subscriptions.forEach((table) => {
        const channel = state.supabase
            .channel(`realtime:${table}`)
            .on('postgres_changes', { event: '*', schema: 'public', table }, async () => {
                if (state.page === 'home' && [TABLES.TRAINERS, TABLES.MEMBERSHIP_PLANS, TABLES.TESTIMONIALS].includes(table)) {
                    await loadHomeData();
                    renderServices();
                    renderTrainersGrid();
                    renderPlansGrid();
                    await renderTestimonials();
                }
                if (state.page === 'dashboard' && [TABLES.BOOKINGS, TABLES.WORKOUT_PLANS, TABLES.PROFILES].includes(table)) {
                    await loadProfile();
                    await loadDashboardData();
                    renderDashboardProfile();
                    renderDashboardStats();
                    renderDashboardBookings();
                    renderWorkoutPlan();
                    renderDietPlan();
                }
                if (state.page === 'admin') {
                    await loadAdminData();
                    renderAdminPanel();
                }
            })
            .subscribe();
        state.channels.push(channel);
    });
}

async function initAuthState() {
    if (!state.supabase) {
        return;
    }

    await loadSession();
    if (state.session?.user) {
        await loadProfile();
    }

    state.supabase.auth.onAuthStateChange(async (_event, session) => {
        state.session = session;
        if (session?.user) {
            await loadProfile();
        } else {
            state.profile = null;
            state.role = 'guest';
        }
        updateAuthButtons();
        if (state.page === 'home') {
            renderHomePage();
        }
        if (state.page === 'dashboard' && !session?.user) {
            window.location.href = 'login.html';
        }
    });

    updateAuthButtons();
}

async function bootThreeScenes() {
    await ensureThreeLibrary();
    const authCanvas = qs('#auth-canvas');
    if (authCanvas && state.page === 'auth') {
        state.scenes.push(createAuthScene(authCanvas));
    }
    if (state.page === 'home') {
        const heroCanvas = qs('#hero-canvas');
        const hero3DCanvas = qs('#hero-3d-canvas');
        const ctaCanvas = qs('#cta-canvas');
        if (heroCanvas) {
            state.scenes.push(createHeroScene(heroCanvas));
        }
        if (hero3DCanvas) {
            state.scenes.push(createHero3DScene(hero3DCanvas));
        }
        if (ctaCanvas) {
            state.scenes.push(createCtaScene(ctaCanvas));
        }
    }
}

async function bootstrap() {
    setLoading(true);
    state.page = getCurrentPage();
    initTheme();
    initMobileNav();
    bindGlobalForms();

    window.togglePassword = togglePassword;
    window.loginWithGoogle = loginWithGoogle;
    window.showEditProfile = showEditProfile;
    window.showBookingModal = showBookingModal;
    window.showWorkoutPlan = showWorkoutPlan;
    window.closeModal = hideModal;
    window.showAddTrainerModal = showAddTrainerModal;
    window.showAddUserModal = showAddUserModal;
    window.showAddPlanModal = showAddPlanModal;

    await loadSupabase();
    await initAuthState();

    if (state.page === 'auth') {
        await bootThreeScenes();
    } else if (state.page === 'home') {
        await renderHomePage();
    } else if (state.page === 'dashboard') {
        await renderDashboardPage();
    } else if (state.page === 'admin') {
        bindAdminTabs();
        await renderAdminPage();
    }

    updateAuthButtons();
    setupPageAnimations();
    setupRealTime();

    if (state.page === 'home' && state.session?.user && qs('[data-user-nav="dashboard"]')) {
        qs('[data-user-nav="dashboard"]').classList.remove('hidden');
    }

    if (state.page === 'dashboard' && !state.session?.user) {
        window.location.href = 'login.html';
    }

    setLoading(false);
}

document.addEventListener('DOMContentLoaded', () => {
    bootstrap().catch((error) => {
        console.error(error);
        showToast(error.message || 'Something went wrong.', 'error');
        setLoading(false);
    });
});
