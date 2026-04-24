import { clamp } from './runtime.js';

function getThree() {
    if (!window.THREE) {
        throw new Error('Three.js library is not loaded.');
    }
    return window.THREE;
}

function createRenderer(THREE, canvas, alpha = true) {
    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    return renderer;
}

function createSceneBase({ canvas, clearColor = 0x050816, alpha = true }) {
    const THREE = getThree();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0.2, 6);
    const renderer = createRenderer(THREE, canvas, alpha);
    renderer.setClearColor(clearColor, alpha ? 0 : 1);
    return { THREE, scene, camera, renderer };
}

function addLights(THREE, scene, variant = 'hero') {
    const ambient = new THREE.AmbientLight(0x88aaff, variant === 'auth' ? 0.7 : 0.9);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(3, 5, 4);
    scene.add(key);

    const fill = new THREE.PointLight(variant === 'cta' ? 0x22c55e : 0x6366f1, 8, 20);
    fill.position.set(-3, -1, 4);
    scene.add(fill);

    const rim = new THREE.PointLight(0xff9f43, 6, 18);
    rim.position.set(2, 2, -3);
    scene.add(rim);
}

function createDumbbell(THREE, variant = 'hero') {
    const group = new THREE.Group();
    const bodyMaterial = new THREE.MeshStandardMaterial({
        color: variant === 'cta' ? 0x9ca3af : 0xc7d2fe,
        metalness: 0.9,
        roughness: 0.25
    });
    const plateMaterial = new THREE.MeshStandardMaterial({
        color: variant === 'auth' ? 0x60a5fa : 0x111827,
        metalness: 0.8,
        roughness: 0.3
    });

    const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 2.8, 32),
        bodyMaterial
    );
    bar.rotation.z = Math.PI / 2;
    group.add(bar);

    const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.75, 24),
        new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            metalness: 0.2,
            roughness: 0.6
        })
    );
    grip.rotation.z = Math.PI / 2;
    group.add(grip);

    const plateSet = [
        { x: -1.55, radius: 0.48 },
        { x: -1.18, radius: 0.36 },
        { x: 1.55, radius: 0.48 },
        { x: 1.18, radius: 0.36 }
    ];

    plateSet.forEach(({ x, radius }) => {
        const plate = new THREE.Mesh(
            new THREE.CylinderGeometry(radius, radius, 0.28, 30),
            plateMaterial
        );
        plate.rotation.z = Math.PI / 2;
        plate.position.x = x;
        group.add(plate);
    });

    const glowRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.9, 0.05, 16, 80),
        new THREE.MeshStandardMaterial({
            color: variant === 'auth' ? 0x7c3aed : 0x22d3ee,
            emissive: variant === 'auth' ? 0x1d4ed8 : 0x0891b2,
            emissiveIntensity: 0.6,
            metalness: 0.3,
            roughness: 0.3
        })
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = -1.15;
    group.add(glowRing);

    return { group, glowRing };
}

function createParticles(THREE, count, spread, color) {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.5,
        roughness: 0.2,
        metalness: 0.2
    });

    for (let i = 0; i < count; i += 1) {
        const particle = new THREE.Mesh(
            new THREE.SphereGeometry(0.04 + Math.random() * 0.05, 12, 12),
            material
        );
        particle.position.set(
            (Math.random() - 0.5) * spread,
            (Math.random() - 0.5) * spread,
            (Math.random() - 0.5) * spread
        );
        particle.userData.base = particle.position.clone();
        group.add(particle);
    }

    return group;
}

function createFloatingRings(THREE, count, color) {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.6
    });

    for (let i = 0; i < count; i += 1) {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.6 + i * 0.14, 0.02, 14, 48),
            material
        );
        ring.position.set(Math.sin(i) * 0.5, i * 0.12 - 0.45, Math.cos(i) * 0.35);
        ring.rotation.x = Math.PI / 2;
        ring.userData.speed = 0.4 + i * 0.08;
        group.add(ring);
    }

    return group;
}

function attachResize(renderer, camera, canvas) {
    const resize = () => {
        const width = canvas.clientWidth || canvas.parentElement?.clientWidth || canvas.width;
        const height = canvas.clientHeight || canvas.parentElement?.clientHeight || canvas.height;
        if (!width || !height) {
            return;
        }
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    };

    resize();
    window.addEventListener('resize', resize);

    return () => window.removeEventListener('resize', resize);
}

function createScene({ canvas, variant = 'hero' }) {
    const { THREE, scene, camera, renderer } = createSceneBase({ canvas, clearColor: 0x050816, alpha: true });
    addLights(THREE, scene, variant);

    const ambientFog = new THREE.FogExp2(variant === 'cta' ? 0x06111f : 0x050816, 0.08);
    scene.fog = ambientFog;

    const main = createDumbbell(THREE, variant);
    scene.add(main.group);

    const particleGroup = createParticles(THREE, variant === 'auth' ? 70 : 110, variant === 'auth' ? 6 : 8, variant === 'cta' ? 0x22d3ee : 0x6366f1);
    scene.add(particleGroup);

    const ringGroup = createFloatingRings(THREE, variant === 'cta' ? 4 : 6, variant === 'auth' ? 0x60a5fa : 0x14b8a6);
    scene.add(ringGroup);

    if (variant === 'auth') {
        camera.position.set(0, 0.15, 5.2);
        main.group.scale.setScalar(0.85);
    } else if (variant === 'cta') {
        camera.position.set(0, 0.15, 5.8);
        main.group.scale.setScalar(0.95);
    }

    let mouseX = 0;
    let mouseY = 0;
    const pointerMove = (event) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) {
            return;
        }
        mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    };

    canvas.addEventListener('pointermove', pointerMove);
    const removeResize = attachResize(renderer, camera, canvas);

    const start = performance.now();

    if (window.gsap) {
        window.gsap.fromTo(main.group.scale, { x: 0.2, y: 0.2, z: 0.2 }, {
            x: main.group.scale.x || 1,
            y: main.group.scale.y || 1,
            z: main.group.scale.z || 1,
            duration: 1.4,
            ease: 'power3.out'
        });
    }

    let rafId = 0;
    const render = (time) => {
        const elapsed = (time - start) * 0.001;
        const sway = Math.sin(elapsed * 0.9) * 0.25;

        main.group.rotation.y = elapsed * 0.75 + mouseX * 0.3;
        main.group.rotation.x = 0.15 + mouseY * 0.15;
        main.group.position.y = Math.sin(elapsed * 1.1) * 0.18;
        main.glowRing.rotation.z = elapsed * 1.4;

        particleGroup.children.forEach((particle, index) => {
            const base = particle.userData.base;
            particle.position.x = base.x + Math.sin(elapsed * 0.5 + index) * 0.08;
            particle.position.y = base.y + Math.cos(elapsed * 0.8 + index) * 0.08;
            particle.position.z = base.z + Math.sin(elapsed * 0.6 + index) * 0.06;
        });

        ringGroup.children.forEach((ring, index) => {
            ring.rotation.z = elapsed * ring.userData.speed;
            ring.position.y += Math.sin(elapsed + index) * 0.0008;
        });

        camera.position.x += (mouseX * 0.18 - camera.position.x) * 0.05;
        camera.position.y += (-mouseY * 0.12 - camera.position.y + 0.15) * 0.05;
        camera.lookAt(0, sway * 0.15, 0);

        renderer.render(scene, camera);
        rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return {
        scene,
        camera,
        renderer,
        destroy() {
            cancelAnimationFrame(rafId);
            canvas.removeEventListener('pointermove', pointerMove);
            removeResize();
            renderer.dispose();
        }
    };
}

export function createHeroScene(canvas) {
    if (!canvas) {
        return null;
    }
    return createScene({ canvas, variant: 'hero' });
}

export function createAuthScene(canvas) {
    if (!canvas) {
        return null;
    }
    return createScene({ canvas, variant: 'auth' });
}

export function createCtaScene(canvas) {
    if (!canvas) {
        return null;
    }
    return createScene({ canvas, variant: 'cta' });
}
