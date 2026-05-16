import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

export default function Globe3D({ size = 200, className = '' }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const w = size, h = size;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 2.8;

    // Earth sphere
    const geo = new THREE.SphereGeometry(1, 64, 64);
    const mat = new THREE.MeshPhongMaterial({
      color: 0x1a6b4a,
      emissive: 0x0a2e1e,
      specular: 0x4ecca3,
      shininess: 80,
      wireframe: false,
    });
    const earth = new THREE.Mesh(geo, mat);
    scene.add(earth);

    // Wireframe overlay
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true, transparent: true, opacity: 0.12 });
    const wireGeo = new THREE.SphereGeometry(1.01, 32, 32);
    const wire = new THREE.Mesh(wireGeo, wireMat);
    scene.add(wire);

    // Glow ring
    const ringGeo = new THREE.TorusGeometry(1.25, 0.012, 16, 100);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.5 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.5;
    scene.add(ring);

    // Atmosphere glow
    const atmGeo = new THREE.SphereGeometry(1.12, 32, 32);
    const atmMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.06,
      side: THREE.FrontSide,
    });
    const atm = new THREE.Mesh(atmGeo, atmMat);
    scene.add(atm);

    // Dots (cities/destinations)
    const dotPositions = [
      [0.5, 0.7, 0.5], [-0.8, 0.3, 0.5], [0.2, -0.6, 0.77],
      [-0.3, 0.9, 0.3], [0.9, -0.2, 0.38], [-0.6, -0.5, 0.62],
      [0.1, 0.5, -0.86], [0.7, 0.5, -0.51],
    ];
    dotPositions.forEach(([x, y, z]) => {
      const len = Math.sqrt(x*x+y*y+z*z);
      const nx = x/len, ny = y/len, nz = z/len;
      const dotGeo = new THREE.SphereGeometry(0.028, 8, 8);
      const dotMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.set(nx*1.02, ny*1.02, nz*1.02);
      scene.add(dot);
    });

    // Lights
    const ambLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambLight);
    const dirLight = new THREE.DirectionalLight(0x34d399, 2.5);
    dirLight.position.set(3, 3, 5);
    scene.add(dirLight);
    const pointLight = new THREE.PointLight(0x0ea5e9, 1.5, 10);
    pointLight.position.set(-3, -2, 3);
    scene.add(pointLight);

    let frame;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      earth.rotation.y += 0.004;
      wire.rotation.y += 0.004;
      atm.rotation.y += 0.002;
      ring.rotation.z += 0.003;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [size]);

  return <div ref={mountRef} className={className} style={{ width: size, height: size }} />;
}