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
    const ambient = new THREE.AmbientLight(0x88aaff, 0.8);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(3, 5, 4);
    scene.add(key);

    const fill = new THREE.PointLight(0xff6b35, 6, 18);
    fill.position.set(-3, -1, 4);
    scene.add(fill);

    const rim = new THREE.PointLight(0x00d4ff, 5, 16);
    rim.position.set(2, 2, -3);
    scene.add(rim);
}

function createPowerAtom(THREE, primaryColor = 0xff6b35, secondaryColor = 0x00d4ff) {
    const group = new THREE.Group();

    const nucleusMaterial = new THREE.MeshStandardMaterial({
        color: primaryColor,
        emissive: primaryColor,
        emissiveIntensity: 0.5,
        metalness: 0.4,
        roughness: 0.3
    });

    const nucleus = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.35, 1),
        nucleusMaterial
    );
    group.add(nucleus);

    const orbitMaterial = new THREE.MeshStandardMaterial({
        color: secondaryColor,
        emissive: secondaryColor,
        emissiveIntensity: 0.3,
        transparent: true,
        opacity: 0.7
    });

    const orbits = [
        { rotX: 0, rotY: 0, radius: 0.85 },
        { rotX: Math.PI / 3, rotY: Math.PI / 4, radius: 0.95 },
        { rotX: -Math.PI / 4, rotY: Math.PI / 2, radius: 1.1 }
    ];

    orbits.forEach((orbit, i) => {
        const orbi = new THREE.Mesh(
            new THREE.TorusGeometry(orbit.radius, 0.012, 12, 64),
            orbitMaterial.clone()
        );
        orbi.rotation.x = orbit.rotX;
        orbi.rotation.y = orbit.rotY;
        orbi.userData.speed = 0.4 + i * 0.2;
        group.add(orbi);
    });

    const electronMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.8,
        metalness: 0.2,
        roughness: 0.2
    });

    const electronPositions = [
        { angle: 0, radius: 0.85 },
        { angle: Math.PI * 0.66, radius: 0.95 },
        { angle: Math.PI * 1.33, radius: 1.1 }
    ];

    electronPositions.forEach((pos, i) => {
        const electron = new THREE.Mesh(
            new THREE.SphereGeometry(0.06, 16, 16),
            electronMaterial
        );
        electron.userData.angle = pos.angle;
        electron.userData.radius = pos.radius;
        electron.userData.orbitIndex = i;
        group.add(electron);
    });

    group.userData.nucleus = nucleus;
    return group;
}

function createMuscleFiber(THREE) {
    const group = new THREE.Group();

    const bundleMaterial = new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0x991b1b,
        emissiveIntensity: 0.3,
        metalness: 0.3,
        roughness: 0.6
    });

    const strandCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.2, 0, 0),
        new THREE.Vector3(-0.4, 0.15, 0.08),
        new THREE.Vector3(0.4, -0.1, -0.05),
        new THREE.Vector3(1.2, 0.05, 0)
    ]);

    const strand = new THREE.Mesh(
        new THREE.TubeGeometry(strandCurve, 32, 0.08, 12, false),
        bundleMaterial
    );
    group.add(strand);

    const segmentMaterial = new THREE.MeshStandardMaterial({
        color: 0xf87171,
        emissive: 0xef4444,
        emissiveIntensity: 0.4,
        metalness: 0.4,
        roughness: 0.4
    });

    for (let i = 0; i < 5; i++) {
        const t = (i + 0.5) / 5;
        const point = strandCurve.getPoint(t);
        const segment = new THREE.Mesh(
            new THREE.SphereGeometry(0.12, 16, 16),
            segmentMaterial
        );
        segment.position.copy(point);
        segment.userData.baseY = point.y;
        group.add(segment);
    }

    return group;
}

function createEnergyField(THREE, color = 0x00d4ff) {
    const group = new THREE.Group();

    const fieldMaterial = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.6
    });

    for (let i = 0; i < 8; i++) {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.4 + i * 0.18, 0.015, 10, 48),
            fieldMaterial.clone()
        );
        ring.rotation.x = Math.PI / 2 + Math.random() * 0.4;
        ring.rotation.y = Math.random() * Math.PI;
        ring.userData.baseRotX = ring.rotation.x;
        ring.userData.baseRotY = ring.rotation.y;
        ring.userData.speed = 0.3 + i * 0.12;
        ring.userData.phase = Math.random() * Math.PI * 2;
        group.add(ring);
    }

    return group;
}

function createDNAStrand(THREE, color1 = 0x8b5cf6, color2 = 0x06b6d4) {
    const group = new THREE.Group();
    const segments = 16;
    const height = 2.4;
    const radius = 0.3;
    const turns = 2.5;

    const points1 = [];
    const points2 = [];

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const y = t * height - height / 2;
        const angle = t * turns * Math.PI * 2;
        points1.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
        points2.push(new THREE.Vector3(-Math.cos(angle) * radius, y, -Math.sin(angle) * radius));
    }

    const curve1 = new THREE.CatmullRomCurve3(points1);
    const curve2 = new THREE.CatmullRomCurve3(points2);

    const material1 = new THREE.MeshStandardMaterial({
        color: color1,
        emissive: color1,
        emissiveIntensity: 0.3,
        metalness: 0.4,
        roughness: 0.4
    });

    const strand1 = new THREE.Mesh(
        new THREE.TubeGeometry(curve1, 48, 0.025, 8, false),
        material1
    );

    const material2 = new THREE.MeshStandardMaterial({
        color: color2,
        emissive: color2,
        emissiveIntensity: 0.3,
        metalness: 0.4,
        roughness: 0.4
    });

    const strand2 = new THREE.Mesh(
        new THREE.TubeGeometry(curve2, 48, 0.025, 8, false),
        material2
    );

    group.add(strand1, strand2);

    const baseMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfafafa,
        emissiveIntensity: 0.5,
        metalness: 0.3,
        roughness: 0.3
    });

    for (let i = 0; i <= segments; i += 2) {
        const t = i / segments;
        const y = t * height - height / 2;
        const angle = t * turns * Math.PI * 2;
        
        const base = new THREE.Mesh(
            new THREE.SphereGeometry(0.04, 12, 12),
            baseMaterial
        );
        base.position.set(Math.cos(angle) * radius * 0.5, y, Math.sin(angle) * radius * 0.5);
        group.add(base);
    }

    return group;
}

function createAbstractSphere(THREE, color = 0x8b5cf6) {
    const group = new THREE.Group();

    const coreMaterial = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.4,
        metalness: 0.5,
        roughness: 0.3
    });

    const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.25, 2),
        coreMaterial
    );
    group.add(core);

    const shellMaterial = new THREE.MeshStandardMaterial({
        color: 0x6366f1,
        emissive: 0x4338ca,
        emissiveIntensity: 0.3,
        transparent: true,
        opacity: 0.4,
        wireframe: true
    });

    const shell = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.45, 1),
        shellMaterial
    );
    group.add(shell);

    return { group, core, shell };
}

function attachResize(renderer, camera, canvas) {
    const resize = () => {
        const width = canvas.clientWidth || canvas.parentElement?.clientWidth || canvas.width;
        const height = canvas.clientHeight || canvas.parentElement?.clientHeight || canvas.height;
        if (!width || !height) return;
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
        clearColor: 0x030712,
        alpha: true
    });
    addLights(THREE, scene, 'hero');

    const fog = new THREE.FogExp2(0x030712, 0.06);
    scene.fog = fog;

    const atom = createPowerAtom(THREE, 0xff6b35, 0x00d4ff);
    scene.add(atom);

    const muscleFiber = createMuscleFiber(THREE);
    muscleFiber.position.set(1.8, -0.3, -1.2);
    muscleFiber.rotation.set(0.2, 0.4, 0.1);
    muscleFiber.scale.setScalar(0.7);
    scene.add(muscleFiber);

    const energyField = createEnergyField(THREE);
    energyField.position.set(-1.5, 0.2, -0.8);
    scene.add(energyField);

    camera.position.set(0, 0.15, 4.2);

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
        window.gsap.fromTo(atom.scale, { x: 0.1, y: 0.1, z: 0.1 }, {
            x: 1, y: 1, z: 1,
            duration: 1.8,
            ease: 'power3.out'
        });
    }

    const start = performance.now();

    const render = (time) => {
        const elapsed = (time - start) * 0.001;

        atom.rotation.y = elapsed * 0.5 + mouseX * 0.2;
        atom.rotation.x = 0.1 + mouseY * 0.1;
        atom.position.y = Math.sin(elapsed * 1.2) * 0.1;

        if (atom.userData.nucleus) {
            atom.userData.nucleus.rotation.x = elapsed * 1.5;
            atom.userData.nucleus.rotation.y = elapsed * 1.2;
        }

        atom.children.forEach((child, i) => {
            if (child.geometry?.type === 'TorusGeometry') {
                child.rotation.z = elapsed * child.userData.speed;
            }
            if (child.geometry?.type === 'SphereGeometry') {
                const idx = child.userData.orbitIndex;
                const angle = elapsed * (0.6 + idx * 0.15) + child.userData.angle;
                const r = child.userData.radius;
                child.position.x = Math.cos(angle) * r;
                child.position.z = Math.sin(angle) * r;
            }
        });

        muscleFiber.children.forEach((child, i) => {
            if (child.userData.baseY !== undefined) {
                child.position.y = child.userData.baseY + Math.sin(elapsed * 2 + i * 0.8) * 0.08;
            }
        });

        energyField.children.forEach((ring, i) => {
            ring.rotation.z = elapsed * ring.userData.speed;
            ring.rotation.x = ring.userData.baseRotX + Math.sin(elapsed + ring.userData.phase) * 0.15;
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

export function createHero3DScene(canvas) {
    if (!canvas) return null;

    const { THREE, scene, camera, renderer } = createSceneBase({
        canvas,
        clearColor: 0x030712,
        alpha: true
    });

    scene.add(new THREE.AmbientLight(0x8b5cf6, 0.7));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);

    const accentLight = new THREE.PointLight(0x00d4ff, 5, 14);
    accentLight.position.set(-3, 0, 3);
    scene.add(accentLight);

    const mainAtom = createPowerAtom(THREE, 0x8b5cf6, 0x00d4ff);
    scene.add(mainAtom);

    const dna = createDNAStrand(THREE);
    dna.position.set(1.5, -0.2, -1.0);
    dna.scale.setScalar(0.65);
    scene.add(dna);

    const abstract = createAbstractSphere(THREE, 0x06b6d4);
    abstract.group.position.set(-1.6, 0.3, -0.9);
    abstract.group.scale.setScalar(0.85);
    scene.add(abstract.group);

    camera.position.set(0, 0.1, 4.0);
    mainAtom.scale.setScalar(1.1);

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
        window.gsap.fromTo(mainAtom.scale, { x: 0.1, y: 0.1, z: 0.1 }, {
            x: 1.1, y: 1.1, z: 1.1,
            duration: 2,
            ease: 'power3.out'
        });
    }

    const start = performance.now();

    const render = (time) => {
        const elapsed = (time - start) * 0.001;

        mainAtom.rotation.y = elapsed * 0.45 + mouseX * 0.18;
        mainAtom.rotation.x = 0.08 + mouseY * 0.08;
        mainAtom.position.y = Math.sin(elapsed * 1.0) * 0.12;

        if (mainAtom.userData.nucleus) {
            mainAtom.userData.nucleus.rotation.x = elapsed * 1.3;
            mainAtom.userData.nucleus.rotation.y = elapsed * 1.0;
        }

        mainAtom.children.forEach((child, i) => {
            if (child.geometry?.type === 'TorusGeometry') {
                child.rotation.z = elapsed * child.userData.speed;
            }
            if (child.geometry?.type === 'SphereGeometry') {
                const idx = child.userData.orbitIndex;
                const angle = elapsed * (0.5 + idx * 0.12) + child.userData.angle;
                const r = child.userData.radius;
                child.position.x = Math.cos(angle) * r;
                child.position.z = Math.sin(angle) * r;
            }
        });

        dna.rotation.y = elapsed * 0.35;

        abstract.core.rotation.x = elapsed * 0.8;
        abstract.core.rotation.y = elapsed * 0.6;
        abstract.shell.rotation.x = elapsed * 0.4;
        abstract.shell.rotation.y = elapsed * 0.3;

        camera.position.x += (mouseX * 0.12 - camera.position.x) * 0.05;
        camera.position.y += (-mouseY * 0.08 - camera.position.y + 0.1) * 0.05;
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
        clearColor: 0x030712,
        alpha: true
    });
    addLights(THREE, scene, 'auth');

    const fog = new THREE.FogExp2(0x030712, 0.065);
    scene.fog = fog;

    const atom = createPowerAtom(THREE, 0xa855f7, 0x22d3d8);
    scene.add(atom);

    const ringField = createEnergyField(THREE, 0xa855f7);
    scene.add(ringField);

    camera.position.set(0, 0.15, 5.0);
    atom.scale.setScalar(0.8);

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
        window.gsap.fromTo(atom.scale, { x: 0.1, y: 0.1, z: 0.1 }, {
            x: 0.8, y: 0.8, z: 0.8,
            duration: 1.5,
            ease: 'power3.out'
        });
    }

    const start = performance.now();

    const render = (time) => {
        const elapsed = (time - start) * 0.001;

        atom.rotation.y = elapsed * 0.6 + mouseX * 0.25;
        atom.rotation.x = 0.1 + mouseY * 0.1;
        atom.position.y = Math.sin(elapsed * 1.1) * 0.12;

        if (atom.userData.nucleus) {
            atom.userData.nucleus.rotation.x = elapsed * 1.4;
        }

        atom.children.forEach((child, i) => {
            if (child.geometry?.type === 'TorusGeometry') {
                child.rotation.z = elapsed * child.userData.speed;
            }
            if (child.geometry?.type === 'SphereGeometry') {
                const idx = child.userData.orbitIndex;
                const angle = elapsed * (0.55 + idx * 0.14) + child.userData.angle;
                const r = child.userData.radius;
                child.position.x = Math.cos(angle) * r;
                child.position.z = Math.sin(angle) * r;
            }
        });

        ringField.children.forEach((ring, i) => {
            ring.rotation.z = elapsed * ring.userData.speed;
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

export function createCtaScene(canvas) {
    if (!canvas) return null;

    const { THREE, scene, camera, renderer } = createSceneBase({
        canvas,
        clearColor: 0x030712,
        alpha: true
    });
    addLights(THREE, scene, 'cta');

    const fog = new THREE.FogExp2(0x030712, 0.055);
    scene.fog = fog;

    const atom = createPowerAtom(THREE, 0x22c55e, 0x22d3d8);
    scene.add(atom);

    const dna = createDNAStrand(THREE, 0x22c55e, 0x0ea5e9);
    dna.position.set(0, 0, -1.5);
    dna.scale.setScalar(0.9);
    scene.add(dna);

    const ringField = createEnergyField(THREE, 0x22c55e);
    ringField.position.set(-1.2, 0, -0.5);
    scene.add(ringField);

    camera.position.set(0, 0.15, 5.2);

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
        window.gsap.fromTo(atom.scale, { x: 0.1, y: 0.1, z: 0.1 }, {
            x: 1, y: 1, z: 1,
            duration: 1.6,
            ease: 'power3.out'
        });
    }

    const start = performance.now();

    const render = (time) => {
        const elapsed = (time - start) * 0.001;

        atom.rotation.y = elapsed * 0.5 + mouseX * 0.2;
        atom.rotation.x = 0.1 + mouseY * 0.1;
        atom.position.y = Math.sin(elapsed * 1.0) * 0.1;

        if (atom.userData.nucleus) {
            atom.userData.nucleus.rotation.x = elapsed * 1.2;
        }

        atom.children.forEach((child, i) => {
            if (child.geometry?.type === 'TorusGeometry') {
                child.rotation.z = elapsed * child.userData.speed;
            }
            if (child.geometry?.type === 'SphereGeometry') {
                const idx = child.userData.orbitIndex;
                const angle = elapsed * (0.5 + idx * 0.13) + child.userData.angle;
                const r = child.userData.radius;
                child.position.x = Math.cos(angle) * r;
                child.position.z = Math.sin(angle) * r;
            }
        });

        dna.rotation.y = elapsed * 0.3;

        ringField.children.forEach((ring, i) => {
            ring.rotation.z = elapsed * ring.userData.speed;
        });

        camera.position.x += (mouseX * 0.1 - camera.position.x) * 0.04;
        camera.position.y += (-mouseY * 0.06 - camera.position.y + 0.15) * 0.04;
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