// ============================================================
// Three.js — Animated Metro Network Background
// Floating nodes connected by glowing lines in 3D space
// ============================================================
(function () {
  const canvas = document.getElementById('three-bg');
  if (!canvas) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // ── Colors (metro-themed) ──
  const COLORS = [
    new THREE.Color(0x00B4D8), // teal
    new THREE.Color(0x7B2FF7), // purple
    new THREE.Color(0x2D5BFF), // blue
    new THREE.Color(0xA855F7), // light purple
    new THREE.Color(0x48CAE4), // light teal
    new THREE.Color(0xEC4899), // pink
  ];

  // ── Nodes (particles) ──
  const NODE_COUNT = 60;
  const nodes = [];
  const nodeGeometry = new THREE.SphereGeometry(0.05, 8, 8);

  for (let i = 0; i < NODE_COUNT; i++) {
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    const nodeMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 });
    const node = new THREE.Mesh(nodeGeometry, nodeMaterial);

    node.position.set(
      (Math.random() - 0.5) * 30,
      (Math.random() - 0.5) * 20,
      (Math.random() - 0.5) * 20 - 5
    );

    node.userData = {
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 0.008,
        (Math.random() - 0.5) * 0.008,
        (Math.random() - 0.5) * 0.005
      ),
      originalPos: node.position.clone(),
      pulseSpeed: 0.5 + Math.random() * 2,
      pulsePhase: Math.random() * Math.PI * 2
    };

    scene.add(node);
    nodes.push(node);
  }

  // ── Glowing larger orbs ──
  const orbGeometry = new THREE.SphereGeometry(0.15, 12, 12);
  const ORB_COUNT = 5;
  const orbs = [];

  for (let i = 0; i < ORB_COUNT; i++) {
    const color = COLORS[i % COLORS.length];
    const orbMaterial = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.08
    });
    const orb = new THREE.Mesh(orbGeometry, orbMaterial);
    orb.position.set(
      (Math.random() - 0.5) * 20,
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 10 - 3
    );
    orb.userData = {
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 0.005,
        (Math.random() - 0.5) * 0.005,
        (Math.random() - 0.5) * 0.003
      ),
      baseScale: 0.8 + Math.random() * 1.5
    };
    scene.add(orb);
    orbs.push(orb);
  }

  // ── Connection lines ──
  const CONNECTION_DIST = 3.5;
  const MAX_CONNECTIONS = 100;
  const lineGeometry = new THREE.BufferGeometry();
  const linePositions = new Float32Array(MAX_CONNECTIONS * 6);
  const lineColors = new Float32Array(MAX_CONNECTIONS * 6);
  lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));
  lineGeometry.setDrawRange(0, 0);

  const lineMaterial = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.1,
    blending: THREE.AdditiveBlending
  });
  const lineSegments = new THREE.LineSegments(lineGeometry, lineMaterial);
  scene.add(lineSegments);

  // ── Camera positioning ──
  camera.position.z = 12;

  // ── Mouse tracking ──
  const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };

  document.addEventListener('mousemove', (e) => {
    mouse.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  // ── Scroll parallax ──
  let scrollY = 0;
  window.addEventListener('scroll', () => {
    scrollY = window.scrollY;
  });

  // ── Resize handler ──
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ── Animation loop ──
  let time = 0;
  function animate() {
    requestAnimationFrame(animate);
    time += 0.01;

    // Smooth mouse follow
    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;

    // Camera gentle movement
    camera.position.x = mouse.x * 1.5;
    camera.position.y = -mouse.y * 1.0 - scrollY * 0.002;
    camera.lookAt(0, -scrollY * 0.002, 0);

    // Animate nodes
    nodes.forEach((node, i) => {
      const ud = node.userData;
      node.position.add(ud.velocity);

      // Boundary bounce
      ['x', 'y', 'z'].forEach(axis => {
        const limit = axis === 'x' ? 15 : axis === 'y' ? 10 : 10;
        if (Math.abs(node.position[axis]) > limit) {
          ud.velocity[axis] *= -1;
        }
      });

      // Pulse effect
      const pulse = Math.sin(time * ud.pulseSpeed + ud.pulsePhase);
      node.material.opacity = 0.2 + pulse * 0.15;
      const scale = 1 + pulse * 0.3;
      node.scale.set(scale, scale, scale);
    });

    // Animate orbs
    orbs.forEach((orb) => {
      const ud = orb.userData;
      orb.position.add(ud.velocity);
      ['x', 'y', 'z'].forEach(axis => {
        const limit = axis === 'x' ? 12 : axis === 'y' ? 8 : 6;
        if (Math.abs(orb.position[axis]) > limit) ud.velocity[axis] *= -1;
      });
      const breathe = Math.sin(time * 0.5) * 0.3 + ud.baseScale;
      orb.scale.set(breathe, breathe, breathe);
    });

    // Update connection lines
    let lineIdx = 0;
    for (let i = 0; i < nodes.length && lineIdx < MAX_CONNECTIONS; i++) {
      for (let j = i + 1; j < nodes.length && lineIdx < MAX_CONNECTIONS; j++) {
        const dist = nodes[i].position.distanceTo(nodes[j].position);
        if (dist < CONNECTION_DIST) {
          const alpha = 1 - dist / CONNECTION_DIST;
          const ci = nodes[i].material.color;
          const cj = nodes[j].material.color;

          const idx = lineIdx * 6;
          linePositions[idx] = nodes[i].position.x;
          linePositions[idx + 1] = nodes[i].position.y;
          linePositions[idx + 2] = nodes[i].position.z;
          linePositions[idx + 3] = nodes[j].position.x;
          linePositions[idx + 4] = nodes[j].position.y;
          linePositions[idx + 5] = nodes[j].position.z;

          lineColors[idx] = ci.r * alpha;
          lineColors[idx + 1] = ci.g * alpha;
          lineColors[idx + 2] = ci.b * alpha;
          lineColors[idx + 3] = cj.r * alpha;
          lineColors[idx + 4] = cj.g * alpha;
          lineColors[idx + 5] = cj.b * alpha;

          lineIdx++;
        }
      }
    }
    lineGeometry.setDrawRange(0, lineIdx * 2);
    lineGeometry.attributes.position.needsUpdate = true;
    lineGeometry.attributes.color.needsUpdate = true;
    lineMaterial.opacity = 0.08 + Math.sin(time * 0.3) * 0.03;

    renderer.render(scene, camera);
  }

  animate();

})();
