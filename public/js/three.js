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

function createKettlebell(THREE, color = 0x6366f1) {
    const group = new THREE.Group();

    const handleMaterial = new THREE.MeshStandardMaterial({
        color: 0x374151,
        metalness: 0.9,
        roughness: 0.25
    });

    const bodyMaterial = new THREE.MeshStandardMaterial({
        color: color,
        metalness: 0.7,
        roughness: 0.35
    });

    const handleCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-0.45, 0, 0),
        new THREE.Vector3(-0.45, 0.55, 0),
        new THREE.Vector3(0, 0.7, 0),
        new THREE.Vector3(0.45, 0.55, 0),
        new THREE.Vector3(0.45, 0, 0)
    );

    const handlePath = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.45, 0.5, 0),
        new THREE.Vector3(-0.45, 0.85, 0),
        new THREE.Vector3(0, 1.0, 0),
        new THREE.Vector3(0.45, 0.85, 0),
        new THREE.Vector3(0.45, 0.5, 0)
    ]);

    const handleGeometry = new THREE.TubeGeometry(handlePath, 32, 0.08, 16, false);
    const handle = new THREE.Mesh(handleGeometry, handleMaterial);
    group.add(handle);

    const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 48, 48),
        bodyMaterial
    );
    body.position.y = -0.15;
    body.scale.y = 0.85;
    group.add(body);

    const bodyOutline = new THREE.Mesh(
        new THREE.TorusGeometry(0.58, 0.025, 16, 64),
        new THREE.MeshStandardMaterial({
            color: 0x1f2937,
            metalness: 0.8,
            roughness: 0.3
        })
    );
    bodyOutline.rotation.x = Math.PI / 2;
    bodyOutline.position.y = -0.18;
    group.add(bodyOutline);

    return { group, body, handle };
}

function createBarbell(THREE, color = 0xc7d2fe) {
    const group = new THREE.Group();
    const bodyMaterial = new THREE.MeshStandardMaterial({
        color,
        metalness: 0.9,
        roughness: 0.25
    });
    const plateMaterial = new THREE.MeshStandardMaterial({
        color: 0x111827,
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

    return group;
}

function createDumbbell(THREE, color = 0x14b8a6) {
    const group = new THREE.Group();

    const handleMaterial = new THREE.MeshStandardMaterial({
        color: 0x9ca3af,
        metalness: 0.85,
        roughness: 0.3
    });

    const weightMaterial = new THREE.MeshStandardMaterial({
        color: 0x1f2937,
        metalness: 0.75,
        roughness: 0.35
    });

    const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 1.4, 24),
        handleMaterial
    );
    handle.rotation.z = Math.PI / 2;
    group.add(handle);

    const gripMaterial = new THREE.MeshStandardMaterial({
        color: color,
        metalness: 0.4,
        roughness: 0.5
    });

    const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.5, 20),
        gripMaterial
    );
    grip.rotation.z = Math.PI / 2;
    group.add(grip);

    const plateGeometry = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 24);
    const weightPositions = [-0.82, -0.62, 0.62, 0.82];

    weightPositions.forEach(x => {
        const plate = new THREE.Mesh(plateGeometry, weightMaterial);
        plate.rotation.z = Math.PI / 2;
        plate.position.x = x;
        group.add(plate);
    });

    return group;
}

function createHeartRate(THREE) {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.4,
        metalness: 0.3,
        roughness: 0.5
    });

    for (let i = 0; i < 7; i++) {
        const size = 0.08 + Math.random() * 0.06;
        const heart = new THREE.Mesh(
            new THREE.IcosahedronGeometry(size, 0),
            material
        );
        heart.position.set(
            (Math.random() - 0.5) * 2,
            (Math.random() - 0.5) * 2,
            (Math.random() - 0.5) * 1.5
        );
        heart.userData.base = heart.position.clone();
        heart.userData.speed = 0.8 + Math.random() * 0.6;
        heart.userData.offset = Math.random() * Math.PI * 2;
        group.add(heart);
    }

    return group;
}

function createEnergyRings(THREE, color = 0x22d3ee) {
    const group = new THREE.Group();

    for (let i = 0; i < 4; i++) {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.5 + i * 0.18, 0.015, 12, 48),
            new THREE.MeshStandardMaterial({
                color,
                emissive: 0x0891b2,
                emissiveIntensity: 0.35,
                transparent: true,
                opacity: 0.5 - i * 0.08
            })
        );
        ring.rotation.x = Math.PI / 2 + Math.random() * 0.3;
        ring.rotation.y = Math.random() * Math.PI;
        ring.userData.speed = 0.3 + i * 0.15;
        ring.userData.tilt = Math.random() * 0.5;
        group.add(ring);
    }

    return group;
}

function createDNAHelix(THREE) {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7c3aed,
        emissiveIntensity: 0.35,
        metalness: 0.4,
        roughness: 0.45
    });

    const points1 = [];
    const points2 = [];
    const segments = 24;
    const radius = 0.35;
    const height = 2.2;
    const turns = 2;

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const y = t * height - height / 2;
        const angle = t * turns * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        points1.push(new THREE.Vector3(x, y, z));
        points2.push(new THREE.Vector3(-x, y, -z));
    }

    const curve1 = new THREE.CatmullRomCurve3(points1);
    const curve2 = new THREE.CatmullRomCurve3(points2);

    const strand1 = new THREE.Mesh(
        new THREE.TubeGeometry(curve1, 48, 0.03, 8, false),
        material
    );
    const strand2 = new THREE.Mesh(
        new THREE.TubeGeometry(curve2, 48, 0.03, 8, false),
        material
    );
    group.add(strand1, strand2);

    const baseMaterial = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x0891b2,
        emissiveIntensity: 0.4,
        metalness: 0.3,
        roughness: 0.5
    });

    for (let i = 0; i <= segments; i += 2) {
        const t = i / segments;
        const y = t * height - height / 2;
        const angle = t * turns * Math.PI * 2;
        const base = new THREE.Mesh(
            new THREE.SphereGeometry(0.04, 12, 12),
            baseMaterial
        );
        base.position.set(
            Math.cos(angle) * radius * 0.5,
            y,
            Math.sin(angle) * radius * 0.5
        );
        group.add(base);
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

export function createHeroScene(canvas) {
    if (!canvas) return null;

    const { THREE, scene, camera, renderer } = createSceneBase({
        canvas,
        clearColor: 0x050816,
        alpha: true
    });
    addLights(THREE, scene, 'hero');

    const fog = new THREE.FogExp2(0x050816, 0.08);
    scene.fog = fog;

    const mainObject = createKettlebell(THREE, 0x6366f1);
    scene.add(mainObject.group);

    const barbell = createBarbell(THREE);
    barbell.position.set(-2.2, -0.5, -1.5);
    barbell.rotation.set(0.3, 0.5, 0.2);
    barbell.scale.setScalar(0.65);
    scene.add(barbell);

    const heartGroup = createHeartRate(THREE);
    scene.add(heartGroup);

    const ringGroup = createEnergyRings(THREE);
    scene.add(ringGroup);

    camera.position.set(0, 0.2, 4.5);
    mainObject.group.scale.setScalar(1.1);

    let mouseX = 0;
    let mouseY = 0;
    let rafId = 0;

    const pointerMove = (event) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    };

    canvas.addEventListener('pointermove', pointerMove);
    const removeResize = attachResize(renderer, camera, canvas);

    if (window.gsap) {
        window.gsap.fromTo(mainObject.group.scale, { x: 0.15, y: 0.15, z: 0.15 }, {
            x: 1.1, y: 1.1, z: 1.1,
            duration: 1.6,
            ease: 'power3.out'
        });
    }

    const start = performance.now();

    const render = (time) => {
        const elapsed = (time - start) * 0.001;
        const sway = Math.sin(elapsed * 0.9) * 0.2;

        mainObject.group.rotation.y = elapsed * 0.6 + mouseX * 0.25;
        mainObject.group.rotation.x = 0.12 + mouseY * 0.12;
        mainObject.group.position.y = Math.sin(elapsed * 1.2) * 0.15;
        mainObject.body.material.emissiveIntensity = 0.35 + Math.sin(elapsed * 2) * 0.15;

        barbell.rotation.z = elapsed * 0.4;

        heartGroup.children.forEach((heart, i) => {
            const base = heart.userData.base;
            const speed = heart.userData.speed;
            const offset = heart.userData.offset;
            heart.position.x = base.x + Math.sin(elapsed * speed + offset) * 0.15;
            heart.position.y = base.y + Math.cos(elapsed * speed * 0.8 + offset) * 0.15;
            heart.rotation.x = elapsed * speed;
            heart.rotation.y = elapsed * speed * 0.7;
        });

        ringGroup.children.forEach((ring, i) => {
            ring.rotation.z = elapsed * ring.userData.speed;
            ring.rotation.x += Math.sin(elapsed + i) * 0.002;
        });

        camera.position.x += (mouseX * 0.2 - camera.position.x) * 0.04;
        camera.position.y += (-mouseY * 0.15 - camera.position.y + 0.2) * 0.04;
        camera.lookAt(0, sway * 0.12, 0);

        renderer.render(scene, camera);
        rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return {
        scene, camera, renderer,
        destroy() {
            cancelAnimationFrame(rafId);
            canvas.removeEventListener('pointermove', pointerMove);
            removeResize();
            renderer.dispose();
        }
    };
}

export function createHero3DScene(canvas) {
    if (!canvas) return null;

    const { THREE, scene, camera, renderer } = createSceneBase({
        canvas,
        clearColor: 0x000000,
        alpha: true
    });

    scene.add(new THREE.AmbientLight(0x6366f1, 0.8));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(0x22c55e, 5, 15);
    fillLight.position.set(-3, -1, 3);
    scene.add(fillLight);

    const mainObject = createKettlebell(THREE, 0x22d3ee);
    scene.add(mainObject.group);

    const dumbbell = createDumbbell(THREE);
    dumbbell.position.set(-1.8, 0.2, -1.2);
    dumbbell.rotation.set(0.4, 0.3, 0.5);
    dumbbell.scale.setScalar(0.75);
    scene.add(dumbbell);

    const dnaGroup = createDNAHelix(THREE);
    dnaGroup.position.set(1.5, -0.3, -1.0);
    dnaGroup.scale.setScalar(0.6);
    scene.add(dnaGroup);

    camera.position.set(0, 0.1, 4.2);
    mainObject.group.scale.setScalar(1.15);

    let mouseX = 0;
    let mouseY = 0;
    let rafId = 0;

    const pointerMove = (event) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    };

    canvas.addEventListener('pointermove', pointerMove);
    const removeResize = attachResize(renderer, camera, canvas);

    if (window.gsap) {
        window.gsap.fromTo(mainObject.group.scale, { x: 0.1, y: 0.1, z: 0.1 }, {
            x: 1.15, y: 1.15, z: 1.15,
            duration: 1.8,
            ease: 'power3.out'
        });
    }

    const start = performance.now();

    const render = (time) => {
        const elapsed = (time - start) * 0.001;

        mainObject.group.rotation.y = elapsed * 0.55 + mouseX * 0.22;
        mainObject.group.rotation.x = 0.1 + mouseY * 0.1;
        mainObject.group.position.y = Math.sin(elapsed * 1.1) * 0.18;
        mainObject.body.material.emissiveIntensity = 0.4 + Math.sin(elapsed * 2.5) * 0.12;

        dumbbell.rotation.x = elapsed * 0.35;
        dumbbell.rotation.z = elapsed * 0.25;

        dnaGroup.rotation.y = elapsed * 0.4;

        camera.position.x += (mouseX * 0.18 - camera.position.x) * 0.05;
        camera.position.y += (-mouseY * 0.12 - camera.position.y + 0.1) * 0.05;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
        rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return {
        scene, camera, renderer,
        destroy() {
            cancelAnimationFrame(rafId);
            canvas.removeEventListener('pointermove', pointerMove);
            removeResize();
            renderer.dispose();
        }
    };
}

export function createAuthScene(canvas) {
    if (!canvas) return null;

    const { THREE, scene, camera, renderer } = createSceneBase({
        canvas,
        clearColor: 0x050816,
        alpha: true
    });
    addLights(THREE, scene, 'auth');

    const fog = new THREE.FogExp2(0x050816, 0.085);
    scene.fog = fog;

    const dumbbell = createDumbbell(THREE, 0x60a5fa);
    scene.add(dumbbell);

    const ringGroup = createEnergyRings(THREE, 0x60a5fa);
    scene.add(ringGroup);

    camera.position.set(0, 0.15, 5.2);
    dumbbell.scale.setScalar(0.85);

    let mouseX = 0;
    let mouseY = 0;
    let rafId = 0;

    const pointerMove = (event) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    };

    canvas.addEventListener('pointermove', pointerMove);
    const removeResize = attachResize(renderer, camera, canvas);

    if (window.gsap) {
        window.gsap.fromTo(dumbbell.scale, { x: 0.1, y: 0.1, z: 0.1 }, {
            x: 0.85, y: 0.85, z: 0.85,
            duration: 1.4,
            ease: 'power3.out'
        });
    }

    const start = performance.now();

    const render = (time) => {
        const elapsed = (time - start) * 0.001;

        dumbbell.rotation.y = elapsed * 0.7 + mouseX * 0.28;
        dumbbell.rotation.x = 0.12 + mouseY * 0.12;
        dumbbell.position.y = Math.sin(elapsed * 1.0) * 0.15;

        ringGroup.children.forEach((ring, i) => {
            ring.rotation.z = elapsed * ring.userData.speed;
        });

        camera.position.x += (mouseX * 0.15 - camera.position.x) * 0.04;
        camera.position.y += (-mouseY * 0.1 - camera.position.y + 0.15) * 0.04;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
        rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return {
        scene, camera, renderer,
        destroy() {
            cancelAnimationFrame(rafId);
            canvas.removeEventListener('pointermove', pointerMove);
            removeResize();
            renderer.dispose();
        }
    };
}

export function createCtaScene(canvas) {
    if (!canvas) return null;

    const { THREE, scene, camera, renderer } = createSceneBase({
        canvas,
        clearColor: 0x050816,
        alpha: true
    });
    addLights(THREE, scene, 'cta');

    const fog = new THREE.FogExp2(0x06111f, 0.075);
    scene.fog = fog;

    const heartGroup = createHeartRate(THREE);
    scene.add(heartGroup);

    const barbell = createBarbell(THREE, 0x9ca3af);
    barbell.scale.setScalar(0.95);
    scene.add(barbell);

    const ringGroup = createEnergyRings(THREE, 0x22d3ee);
    scene.add(ringGroup);

    camera.position.set(0, 0.15, 5.8);

    let mouseX = 0;
    let mouseY = 0;
    let rafId = 0;

    const pointerMove = (event) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    };

    canvas.addEventListener('pointermove', pointerMove);
    const removeResize = attachResize(renderer, camera, canvas);

    if (window.gsap) {
        window.gsap.fromTo(barbell.scale, { x: 0.1, y: 0.1, z: 0.1 }, {
            x: 0.95, y: 0.95, z: 0.95,
            duration: 1.5,
            ease: 'power3.out'
        });
    }

    const start = performance.now();

    const render = (time) => {
        const elapsed = (time - start) * 0.001;

        heartGroup.children.forEach((heart, i) => {
            const base = heart.userData.base;
            const speed = heart.userData.speed;
            const offset = heart.userData.offset;
            heart.position.x = base.x + Math.sin(elapsed * speed + offset) * 0.12;
            heart.position.y = base.y + Math.cos(elapsed * speed * 0.7 + offset) * 0.12;
            heart.rotation.x = elapsed * speed;
            heart.rotation.y = elapsed * speed * 0.6;
        });

        barbell.rotation.y = elapsed * 0.5 + mouseX * 0.2;
        barbell.position.y = Math.sin(elapsed * 0.9) * 0.12;

        ringGroup.children.forEach((ring, i) => {
            ring.rotation.z = elapsed * ring.userData.speed;
            ring.rotation.y += Math.sin(elapsed * 0.5 + i) * 0.003;
        });

        camera.position.x += (mouseX * 0.12 - camera.position.x) * 0.04;
        camera.position.y += (-mouseY * 0.08 - camera.position.y + 0.15) * 0.04;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
        rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return {
        scene, camera, renderer,
        destroy() {
            cancelAnimationFrame(rafId);
            canvas.removeEventListener('pointermove', pointerMove);
            removeResize();
            renderer.dispose();
        }
    };
}