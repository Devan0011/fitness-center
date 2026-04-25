export function createHeroScene(canvas) {
    if (!canvas) return null;
    if (!window.THREE) return null;
    
    const THREE = window.THREE;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    
    const width = canvas.clientWidth || canvas.parentElement?.clientWidth || 800;
    const height = canvas.clientHeight || canvas.parentElement?.clientHeight || 600;
    renderer.setSize(width, height);
    
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.z = 5;
    
    // Ambient light
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    
    // Simple particles
    const particles = new THREE.Group();
    const particleGeo = new THREE.SphereGeometry(0.03, 8, 8);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xff6b35, transparent: true, opacity: 0.6 });
    const particleMat2 = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.5 });
    
    for (let i = 0; i < 50; i++) {
        const p = new THREE.Mesh(particleGeo, i % 2 === 0 ? particleMat : particleMat2);
        p.position.set(
            (Math.random() - 0.5) * 8,
            (Math.random() - 0.5) * 6,
            (Math.random() - 0.5) * 4
        );
        p.userData.speed = 0.2 + Math.random() * 0.5;
        p.userData.offset = Math.random() * Math.PI * 2;
        particles.add(p);
    }
    scene.add(particles);
    
    // Rings
    const rings = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.15, side: THREE.DoubleSide });
    
    for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8 + i * 0.3, 0.015, 8, 48), ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.userData.speed = 0.3 + i * 0.15;
        rings.add(ring);
    }
    rings.position.z = -2;
    scene.add(rings);
    
    let mouseX = 0, mouseY = 0;
    let rafId = 0;
    
    const pointerMove = (e) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouseY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    canvas.addEventListener('pointermove', pointerMove);
    
    const resize = () => {
        const w = canvas.clientWidth || canvas.parentElement?.clientWidth || 800;
        const h = canvas.clientHeight || canvas.parentElement?.clientHeight || 600;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', resize);
    
    const start = performance.now();
    
    const render = (time) => {
        const elapsed = (time - start) * 0.001;
        
        // Animate particles
        particles.children.forEach((p, i) => {
            p.position.y += Math.sin(elapsed * p.userData.speed + p.userData.offset) * 0.003;
            p.position.x += Math.cos(elapsed * p.userData.speed * 0.5 + p.userData.offset) * 0.002;
        });
        
        // Animate rings
        rings.children.forEach((ring, i) => {
            ring.rotation.z = elapsed * ring.userData.speed;
            ring.rotation.x = Math.PI / 2 + Math.sin(elapsed * 0.3 + i) * 0.1;
        });
        
        // Camera movement
        camera.position.x += (mouseX * 0.3 - camera.position.x) * 0.03;
        camera.position.y += (mouseY * 0.2 - camera.position.y) * 0.03;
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
            window.removeEventListener('resize', resize);
            renderer.dispose();
        }
    };
}

export function createAuthScene(canvas) {
    if (!canvas) return null;
    return createHeroScene(canvas);
}

export function createCtaScene(canvas) {
    if (!canvas) return null;
    return createHeroScene(canvas);
}

export function createHero3DScene(canvas) {
    return createHeroScene(canvas);
}