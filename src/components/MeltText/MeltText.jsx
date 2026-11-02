"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GUI } from "three/addons/libs/lil-gui.module.min.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const TEXT = "THEHCTOR";

// Assets live in a third-party GitHub repo and are pulled from a CDN, like in
// the original demo. Move them into public/ if they ever need self-hosting.
const FONT_URL =
  "https://raw.githubusercontent.com/danielyl123/person/refs/heads/main/fonts/helvetiker_regular.typeface.json";
const ENV_MAP_URLS = ["px", "nx", "py", "ny", "pz", "nz"].map(
  (face) => `https://cdn.jsdelivr.net/gh/danielyl123/person@main/environmentMaps/2/${face}.png`,
);

// Injected into every material's vertex shader so the cube and the text share
// a single melt field around the cursor.
const MELT_PARS_VERTEX = `
  uniform vec3 uMouse;
  uniform float uTime;
  uniform float uRadius;
  uniform float uStrength;

  // Suavizado extra (smootherstep)
  float liquid(float t) {
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  vec3 melt(vec3 pos, vec3 worldPos) {
    float dist = distance(worldPos, uMouse);

    // Influencia muy suave con doble suavizado
    float t = 1.0 - clamp(dist / uRadius, 0.0, 1.0);
    float influence = liquid(t);

    // Goteo suave hacia abajo
    float drip = influence * uStrength;
    pos.y -= drip;

    // Deformacion lateral suave
    float lateral = sin(uTime * 0.8) * influence * 0.08;
    pos.x += lateral;

    // Bulge suave hacia afuera
    vec3 dir = worldPos - uMouse;
    float bulge = influence * 0.1;
    pos += normalize(dir + 0.001) * bulge;

    return pos;
  }
`;

const MELT_VERTEX = `
  vec4 meltWorldPos = modelMatrix * vec4(position, 1.0);
  transformed = melt(transformed, meltWorldPos.xyz);
`;

const applyMeltEffect = (material, uniforms) => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uMouse = uniforms.uMouse;
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uRadius = uniforms.uRadius;
    shader.uniforms.uStrength = uniforms.uStrength;

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${MELT_PARS_VERTEX}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${MELT_VERTEX}`);
  };
  material.needsUpdate = true;
};

const MeltText = () => {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let frameId = 0;
    const width = () => container.clientWidth;
    const height = () => container.clientHeight;

    // Scene & camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, width() / height(), 0.1, 1000);
    camera.position.z = 5;

    // Renderer. `alpha` keeps the canvas transparent so the hero background and
    // the LiquidEther fluid behind it stay visible; an opaque clear color would
    // paint a black rectangle over the whole hero.
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width(), height());

    // Controls. Zoom is off on purpose: the hero lives inside a scrollable
    // page, and OrbitControls' wheel handler would swallow page scroll.
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enableZoom = false;

    // Melt effect state. The pointer starts far away ("9999") so the mesh is at
    // rest until the cursor actually enters.
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(9999, 9999);
    const mouseWorld = new THREE.Vector3();
    const targetMouse = new THREE.Vector3(9999, 9999, 9999);
    const currentMouse = new THREE.Vector3(9999, 9999, 9999);
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.7);
    const meltUniforms = {
      uMouse: { value: new THREE.Vector3(9999, 9999, 9999) },
      uTime: { value: 0 },
      uRadius: { value: 1.2 },
      uStrength: { value: 0.55 },
    };

    // Environment map
    const environmentMapTexture = new THREE.CubeTextureLoader().load(ENV_MAP_URLS);

    // Glass cube
    const cubeMaterial = new THREE.MeshPhysicalMaterial({
      envMap: environmentMapTexture,
      envMapIntensity: 0.5,
      metalness: 0,
      roughness: 0,
      thickness: 1.0275,
      transmission: 1,
      ior: 2.2566,
      iridescence: 0.3486,
      iridescenceIOR: 1.2025,
      iridescenceThicknessRange: [100, 800],
    });
    applyMeltEffect(cubeMaterial, meltUniforms);

    // 80 segments so the displacement stays smooth (liquid, not faceted)
    const cubeGeometry = new RoundedBoxGeometry(1.5, 1.5, 1.5, 80, 0.09);
    const cube = new THREE.Mesh(cubeGeometry, cubeMaterial);
    cube.position.z = 0.7;
    scene.add(cube);

    // 3D text
    const textGroup = new THREE.Group();
    scene.add(textGroup);

    const textMaterial = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
    applyMeltEffect(textMaterial, meltUniforms);

    const fontLoader = new FontLoader();
    fontLoader.load(FONT_URL, (font) => {
      // The font arrives after the effect may already have been cleaned up.
      if (disposed) return;

      const words = TEXT.split(" ");
      const lineHeight = 1;

      words.forEach((word, i) => {
        const textGeometry = new TextGeometry(word, {
          font,
          size: 0.9,
          depth: 0.01,
          curveSegments: 20,
          bevelEnabled: false,
        });
        textGeometry.computeBoundingBox();
        textGeometry.center();

        const text = new THREE.Mesh(textGeometry, textMaterial);
        text.position.y = -i * lineHeight;
        textGroup.add(text);
      });

      textGroup.position.y = ((words.length - 1) * lineHeight) / 2;
    });

    // Debug panel — remove once the material values are dialed in.
    const gui = new GUI();
    gui.close();
    gui.add(cubeMaterial, "transmission").min(0).max(1).step(0.0001);
    gui.add(cubeMaterial, "ior").min(1).max(10).step(0.0001);
    gui.add(cubeMaterial, "thickness").min(0).max(10).step(0.0001);
    gui.add(cubeMaterial, "iridescence").min(0).max(1).step(0.0001);
    gui.add(cubeMaterial, "iridescenceIOR").min(1).max(2.333).step(0.0001);
    gui.add(cubeMaterial.iridescenceThicknessRange, "0").min(0).max(1000).step(1);
    gui.add(cubeMaterial.iridescenceThicknessRange, "1").min(0).max(1000).step(1);

    const meltFolder = gui.addFolder("Liquid Effect");
    meltFolder.add(meltUniforms.uRadius, "value", 0.5, 2.5, 0.05).name("Radio");
    meltFolder.add(meltUniforms.uStrength, "value", 0.1, 0.6, 0.02).name("Fuerza");

    // Mouse interaction — uses the canvas rect (not the window) so the effect
    // stays aligned once the hero scrolls out of view.
    const onMouseMove = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);

      // Hit the cube directly; otherwise fall back to a plane at its depth.
      const intersects = raycaster.intersectObject(cube);
      if (intersects.length > 0) {
        targetMouse.copy(intersects[0].point);
        return;
      }
      if (raycaster.ray.intersectPlane(plane, mouseWorld)) {
        targetMouse.copy(mouseWorld);
      }
    };

    const onMouseLeave = () => {
      targetMouse.set(9999, 9999, 9999);
    };

    const onResize = () => {
      const w = width();
      const h = height();
      if (!w || !h) return;

      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseleave", onMouseLeave);
    window.addEventListener("resize", onResize);

    // Animation loop
    const clock = new THREE.Clock();
    const tick = () => {
      const elapsedTime = clock.getElapsedTime();

      meltUniforms.uTime.value = elapsedTime;

      // Viscous interpolation — the melt trails the cursor instead of snapping.
      currentMouse.lerp(targetMouse, 0.025);
      meltUniforms.uMouse.value.copy(currentMouse);

      controls.update();

      cube.rotation.y = elapsedTime * 0.25;
      cube.rotation.x = elapsedTime * 0.2;

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("resize", onResize);

      controls.dispose();
      gui.destroy();

      textGroup.traverse((child) => {
        if (child.isMesh) child.geometry.dispose();
      });
      textMaterial.dispose();
      cubeGeometry.dispose();
      cubeMaterial.dispose();
      environmentMapTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div id="hero-3d" ref={containerRef}>
      <canvas ref={canvasRef} />
    </div>
  );
};

export default MeltText;
