// Simple particle animations for hero background

export function createHeroScene(canvas) {
    if (!canvas || !window.THREE) return null;
    
    const THREE = window.THREE;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    const width = canvas.clientWidth || 800;
    const height = canvas.clientHeight || 600;
    renderer.setSize(width, height);
    
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.z = 5;
    
    // Ambient
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    
    // Particles
    const particles = new THREE.Group();
    const geo = new THREE.SphereGeometry(0.04, 8, 8);
    const mat1 = new THREE.MeshBasicMaterial({ color: 0xff6b35, transparent: true, opacity: 0.6 });
    const mat2 = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.5 });
    
    for (let i = 0; i < 40; i++) {
        const p = new THREE.Mesh(geo, i % 2 === 0 ? mat1 : mat2);
        p.position.set(
            (Math.random() - 0.5) * 10,
            (Math.random() - 0.5) * 8,
            (Math.random() - 0.5) * 4
        );
        p.userData.speed = 0.3 + Math.random() * 0.5;
        p.userData.offset = Math.random() * Math.PI * 2;
        particles.add(p);
    }
    scene.add(particles);
    
    // Orbital rings
    const rings = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.12, side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6 + i * 0.25, 0.012, 8, 48), ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.userData.speed = 0.25 + i * 0.12;
        rings.add(ring);
    }
    rings.position.z = -2;
    scene.add(rings);
    
    let mouseX = 0, mouseY = 0, rafId = 0;
    
    canvas.addEventListener('pointermove', (e) => {
        const rect = canvas.getBoundingClientRect();
        if (rect.width && rect.height) {
            mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            mouseY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        }
    });
    
    const resize = () => {
        const w = canvas.clientWidth || 800;
        const h = canvas.clientHeight || 600;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', resize);
    
    const start = performance.now();
    const render = (time) => {
        const t = (time - start) * 0.001;
        
        particles.children.forEach((p, i) => {
            p.position.y += Math.sin(t * p.userData.speed + p.userData.offset) * 0.004;
            p.position.x += Math.cos(t * p.userData.speed * 0.5) * 0.003;
        });
        
        rings.children.forEach((r, i) => {
            r.rotation.z = t * r.userData.speed;
        });
        
        camera.position.x += (mouseX * 0.5 - camera.position.x) * 0.02;
        camera.position.y += (mouseY * 0.3 - camera.position.y) * 0.02;
        
        renderer.render(scene, camera);
        rafId = requestAnimationFrame(render);
    };
    
    rafId = requestAnimationFrame(render);
    
    return {
        scene, camera, renderer,
        destroy() {
            cancelAnimationFrame(rafId);
            canvas.removeEventListener('pointermove', canvas._pointer);
            window.removeEventListener('resize', resize);
            renderer.dispose();
        }
    };
}

export function createAuthScene(canvas) { return createHeroScene(canvas); }
export function createCtaScene(canvas) { return createHeroScene(canvas); }
export function createHero3DScene(canvas) { return createHeroScene(canvas); }