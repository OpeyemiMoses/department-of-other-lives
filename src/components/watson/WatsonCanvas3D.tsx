"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type WatsonExpression =
  | "neutral"
  | "curious"
  | "suspicious"
  | "excited"
  | "shocked"
  | "concerned"
  | "amused"
  | "nervous";

export type WatsonAnimationState =
  | "idle"
  | "looking_around"
  | "blinking"
  | "flying_in"
  | "landing"
  | "perching"
  | "adjusting_glasses"
  | "reading"
  | "speaking"
  | "reacting"
  | "thinking";

interface WatsonCanvas3DProps {
  expression: WatsonExpression;
  animationState: WatsonAnimationState;
  size?: "hero" | "compact";
  reducedMotion?: boolean;
  onClick?: () => void;
  className?: string;
}

function createClassifiedBookTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Rich dark leather cover
    const grad = ctx.createLinearGradient(0, 0, 512, 384);
    grad.addColorStop(0, "#332018");
    grad.addColorStop(0.5, "#22150f");
    grad.addColorStop(1, "#140c09");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 384);

    // Gold border trim
    ctx.strokeStyle = "#B28A55";
    ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, 468, 340);

    // Subtle header
    ctx.fillStyle = "#D6A568";
    ctx.font = "bold 20px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("DEPARTMENT OF OTHER LIVES", 256, 78);

    // Red CLASSIFIED stamp box
    ctx.save();
    ctx.translate(256, 206);
    ctx.rotate(-0.08);
    ctx.strokeStyle = "#A43330";
    ctx.lineWidth = 8;
    ctx.strokeRect(-165, -48, 330, 96);
    ctx.fillStyle = "rgba(121, 43, 41, 0.25)";
    ctx.fillRect(-165, -48, 330, 96);
    ctx.fillStyle = "#C9433E";
    ctx.font = "bold 46px Courier New, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CLASSIFIED", 0, 2);
    ctx.restore();

    ctx.fillStyle = "#8D877C";
    ctx.font = "16px monospace";
    ctx.fillText("COMPANION LEDGER // WATSON", 256, 330);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Original 3D Animated Owl Detective (Watson) perched on his physical CLASSIFIED book.
 * Renders via Three.js WebGL with expressive eyes, brass round spectacles, detective trench coat,
 * tiny notebook, flapping fly-in animation, and graceful SVG fallback if WebGL is unavailable.
 */
export function WatsonCanvas3D({
  expression,
  animationState,
  size = "hero",
  reducedMotion = false,
  onClick,
  className = "",
}: WatsonCanvas3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ expression, animationState, reducedMotion });
  const pointerRef = useRef({ x: 0, y: 0 });
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    stateRef.current = { expression, animationState, reducedMotion };
  }, [expression, animationState, reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || (size === "hero" ? 320 : 168);
    const height = container.clientHeight || (size === "hero" ? 340 : 176);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 1.05, 5.2);
    camera.lookAt(0, 0.55, 0);

    // Warm antique office lamp lighting
    const ambient = new THREE.AmbientLight(0xd9b890, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.SpotLight(0xffd295, 34, 18, Math.PI / 3.4, 0.65);
    keyLight.position.set(2.4, 4.4, 3.6);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xb28a55, 11, 12);
    rimLight.position.set(-2.8, 2.2, -1.8);
    scene.add(rimLight);

    const burgundyFill = new THREE.PointLight(0x8e3330, 5.5, 10);
    burgundyFill.position.set(0, -1.2, 2.4);
    scene.add(burgundyFill);

    // === PERSISTENT PHYSICAL CLASSIFIED BOOK ===
    const bookGroup = new THREE.Group();
    bookGroup.position.set(0, -0.78, 0.08);
    bookGroup.rotation.y = -0.14;
    scene.add(bookGroup);

    const bookCoverMat = new THREE.MeshStandardMaterial({
      color: 0x261812,
      roughness: 0.72,
      metalness: 0.12,
    });
    const bookTopTex = createClassifiedBookTexture();
    const bookTopMat = new THREE.MeshStandardMaterial({
      map: bookTopTex,
      roughness: 0.65,
      metalness: 0.15,
    });
    const pageEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xe4d3b3,
      roughness: 0.9,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd6a568,
      roughness: 0.28,
      metalness: 0.85,
    });

    // Bottom leather board
    const bottomBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.09, 1.85),
      bookCoverMat
    );
    bottomBoard.position.y = -0.22;
    bookGroup.add(bottomBoard);

    // Thick antique paper stack
    const paperBlock = new THREE.Mesh(
      new THREE.BoxGeometry(2.42, 0.34, 1.72),
      pageEdgeMat
    );
    paperBlock.position.set(0.03, 0, 0);
    bookGroup.add(paperBlock);

    // Top CLASSIFIED leather board
    const topBoard = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.1, 1.88), [
      bookCoverMat,
      bookCoverMat,
      bookTopMat,
      bookCoverMat,
      bookCoverMat,
      bookCoverMat,
    ]);
    topBoard.position.y = 0.22;
    topBoard.receiveShadow = true;
    bookGroup.add(topBoard);

    // Brass lock clasp on front of book
    const clasp = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.22, 0.08),
      brassMat
    );
    clasp.position.set(0.35, 0.04, 0.95);
    bookGroup.add(clasp);

    // === WATSON THE OWL DETECTIVE ===
    const watsonGroup = new THREE.Group();
    scene.add(watsonGroup);

    const featherDark = new THREE.MeshStandardMaterial({
      color: 0x5c3c27,
      roughness: 0.86,
    });
    const featherMid = new THREE.MeshStandardMaterial({
      color: 0x8a5f3d,
      roughness: 0.84,
    });
    const featherCream = new THREE.MeshStandardMaterial({
      color: 0xdec49e,
      roughness: 0.88,
    });
    const coatMat = new THREE.MeshStandardMaterial({
      color: 0x4b3120,
      roughness: 0.9,
    });
    const lapelMat = new THREE.MeshStandardMaterial({
      color: 0x352216,
      roughness: 0.85,
    });
    const tieMat = new THREE.MeshStandardMaterial({
      color: 0x792b29,
      roughness: 0.72,
    });
    const beakMat = new THREE.MeshStandardMaterial({
      color: 0xca9443,
      roughness: 0.42,
      metalness: 0.25,
    });
    const irisMat = new THREE.MeshStandardMaterial({
      color: 0xebb048,
      emissive: 0x5c3300,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });
    const pupilMat = new THREE.MeshStandardMaterial({
      color: 0x0c0908,
      roughness: 0.1,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff4dd,
      transparent: true,
      opacity: 0.18,
      roughness: 0.08,
      metalness: 0.1,
    });

    // Talons gripping book cover
    [-0.28, 0.28].forEach((x) => {
      for (let t = -1; t <= 1; t++) {
        const toe = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.045, 0.14, 4, 8),
          beakMat
        );
        toe.position.set(x + t * 0.08, -0.46, 0.14);
        toe.rotation.x = Math.PI / 2.2;
        watsonGroup.add(toe);
      }
    });

    // Body + Detective Trench Coat
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 28, 24),
      coatMat
    );
    body.scale.set(1.02, 1.18, 0.92);
    body.position.set(0, 0.28, 0);
    body.castShadow = true;
    watsonGroup.add(body);

    // Cream chest feathers peeking inside coat V-neck
    const chest = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 20, 18),
      featherCream
    );
    chest.scale.set(0.84, 1.05, 0.6);
    chest.position.set(0, 0.35, 0.36);
    watsonGroup.add(chest);

    // Burgundy detective tie
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.42, 4), tieMat);
    tie.rotation.z = Math.PI;
    tie.position.set(0, 0.32, 0.64);
    watsonGroup.add(tie);

    // Detective coat collar & lapels
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.52, 0.08),
        lapelMat
      );
      lapel.position.set(side * 0.24, 0.42, 0.56);
      lapel.rotation.z = side * 0.32;
      lapel.rotation.y = -side * 0.28;
      watsonGroup.add(lapel);

      const collar = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.16, 0.14),
        lapelMat
      );
      collar.position.set(side * 0.34, 0.72, 0.3);
      collar.rotation.z = side * 0.4;
      collar.rotation.y = -side * 0.5;
      watsonGroup.add(collar);
    });

    // Brass coat buttons
    [-0.08, 0.12].forEach((y) => {
      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12),
        brassMat
      );
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0.22, y, 0.62);
      watsonGroup.add(btn);
    });

    // Articulated Wings (Left & Right)
    const leftWingPivot = new THREE.Group();
    leftWingPivot.position.set(-0.62, 0.58, -0.02);
    const leftWingMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 18, 16),
      featherDark
    );
    leftWingMesh.scale.set(0.38, 1.32, 0.85);
    leftWingMesh.position.set(-0.08, -0.35, 0);
    leftWingPivot.add(leftWingMesh);
    watsonGroup.add(leftWingPivot);

    const rightWingPivot = new THREE.Group();
    rightWingPivot.position.set(0.62, 0.58, -0.02);
    const rightWingMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 18, 16),
      featherDark
    );
    rightWingMesh.scale.set(0.38, 1.32, 0.85);
    rightWingMesh.position.set(0.08, -0.35, 0);
    rightWingPivot.add(rightWingMesh);

    // Tiny detective notebook tucked against right wing
    const miniNotebook = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.32, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x792b29, roughness: 0.75 })
    );
    miniNotebook.position.set(0.18, -0.34, 0.22);
    miniNotebook.rotation.z = 0.25;
    miniNotebook.rotation.y = -0.35;
    rightWingPivot.add(miniNotebook);
    watsonGroup.add(rightWingPivot);

    // === ARTICULATED HEAD ===
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.15, 0.04);
    watsonGroup.add(headGroup);

    const skull = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 28, 24),
      featherMid
    );
    skull.scale.set(1.12, 0.98, 0.96);
    skull.castShadow = true;
    headGroup.add(skull);

    // Facial feather discs
    [-0.22, 0.22].forEach((x) => {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.26, 0.09, 20),
        featherCream
      );
      disc.rotation.x = Math.PI / 2;
      disc.position.set(x, 0.04, 0.48);
      headGroup.add(disc);
    });

    // Iconic owl ear tufts
    [-1, 1].forEach((side) => {
      const tuft = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.42, 8),
        featherDark
      );
      tuft.position.set(side * 0.42, 0.46, 0.06);
      tuft.rotation.z = -side * 0.48;
      headGroup.add(tuft);
    });

    // Curved beak
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 6), beakMat);
    beak.rotation.x = Math.PI * 0.85;
    beak.position.set(0, -0.09, 0.56);
    headGroup.add(beak);

    // Large Expressive Eyes + Pupils + Eyelids
    const leftEyeGroup = new THREE.Group();
    const rightEyeGroup = new THREE.Group();
    leftEyeGroup.position.set(-0.22, 0.06, 0.51);
    rightEyeGroup.position.set(0.22, 0.06, 0.51);
    headGroup.add(leftEyeGroup, rightEyeGroup);

    const eyelids: THREE.Mesh[] = [];
    const pupils: THREE.Mesh[] = [];

    [leftEyeGroup, rightEyeGroup].forEach((eg) => {
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 16), irisMat);
      iris.scale.z = 0.55;
      eg.add(iris);

      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 14, 14),
        pupilMat
      );
      pupil.position.z = 0.065;
      eg.add(pupil);
      pupils.push(pupil);

      // Catchlight sparkle
      const glint = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfff8e6 })
      );
      glint.position.set(0.045, 0.045, 0.13);
      eg.add(glint);

      // Animated upper eyelid / brow for expressions & blinking
      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.14, 0.12),
        featherDark
      );
      lid.position.set(0, 0.18, 0.09);
      eg.add(lid);
      eyelids.push(lid);
    });

    // Round Brass Spectacles
    const glassesGroup = new THREE.Group();
    glassesGroup.position.set(0, 0.06, 0.62);
    headGroup.add(glassesGroup);

    [-0.22, 0.22].forEach((x) => {
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.195, 0.017, 12, 32),
        brassMat
      );
      rim.position.x = x;
      glassesGroup.add(rim);

      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.185, 24),
        glassMat
      );
      lens.position.x = x;
      glassesGroup.add(lens);
    });

    const bridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8),
      brassMat
    );
    bridge.rotation.z = Math.PI / 2;
    bridge.position.y = 0.02;
    glassesGroup.add(bridge);

    // Mouse / Pointer tracking for subtle living gaze
    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      pointerRef.current = {
        x: Math.max(-1, Math.min(1, (e.clientX - cx) / 360)),
        y: Math.max(-1, Math.min(1, (e.clientY - cy) / 300)),
      };
    };
    window.addEventListener("mousemove", handleMouseMove);

    let rafId = 0;
    const clock = new THREE.Clock();
    let flyProgress = stateRef.current.animationState === "flying_in" ? 0 : 1;
    let blinkTimer = 2.4;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const { expression: expr, animationState: anim, reducedMotion: rm } =
        stateRef.current;

      // Fly-in entrance arc onto the CLASSIFIED book
      if (anim === "flying_in" && !rm) {
        flyProgress = Math.min(1, flyProgress + dt * 0.72);
        const ease = 1 - Math.pow(1 - flyProgress, 3);
        watsonGroup.position.set(
          (1 - ease) * -2.6,
          (1 - ease) * 2.1 + Math.sin(flyProgress * Math.PI) * 0.45,
          (1 - ease) * -1.4
        );
        watsonGroup.rotation.z = (1 - ease) * -0.24;
        const flap = Math.sin(t * 22) * (1 - ease * 0.85) * 1.15;
        leftWingPivot.rotation.z = -0.35 - Math.abs(flap);
        rightWingPivot.rotation.z = 0.35 + Math.abs(flap);
      } else {
        flyProgress = 1;
        // Subtle breathing & perching bounce
        const breath = rm ? 0 : Math.sin(t * 2.1) * 0.025;
        const speakBounce =
          !rm && anim === "speaking" ? Math.abs(Math.sin(t * 11)) * 0.045 : 0;
        watsonGroup.position.set(0, breath + speakBounce, 0);
        watsonGroup.rotation.z = THREE.MathUtils.lerp(
          watsonGroup.rotation.z,
          0,
          0.1
        );

        // Wing resting / expressive gestures
        const wingTarget =
          anim === "reacting" || expr === "excited" || expr === "shocked"
            ? 0.42
            : anim === "adjusting_glasses"
              ? 0.25
              : 0.06;
        leftWingPivot.rotation.z = THREE.MathUtils.lerp(
          leftWingPivot.rotation.z,
          -wingTarget,
          0.12
        );
        rightWingPivot.rotation.z = THREE.MathUtils.lerp(
          rightWingPivot.rotation.z,
          wingTarget,
          0.12
        );
      }

      // Expressive Head Pose & Gaze Tracking
      const lookX = rm ? 0 : pointerRef.current.x * 0.35;
      const lookY = rm ? 0 : pointerRef.current.y * 0.2;
      const idleSweep =
        !rm && anim === "looking_around" ? Math.sin(t * 1.7) * 0.36 : 0;
      const headTilt =
        expr === "curious"
          ? 0.16
          : expr === "suspicious"
            ? -0.11
            : expr === "nervous"
              ? Math.sin(t * 6) * 0.05
              : expr === "amused"
                ? 0.08
                : 0;

      headGroup.rotation.y = THREE.MathUtils.lerp(
        headGroup.rotation.y,
        lookX + idleSweep,
        0.1
      );
      headGroup.rotation.x = THREE.MathUtils.lerp(
        headGroup.rotation.x,
        lookY + (anim === "reading" ? 0.28 : 0),
        0.1
      );
      headGroup.rotation.z = THREE.MathUtils.lerp(
        headGroup.rotation.z,
        headTilt,
        0.12
      );

      // Glasses adjustment nudge
      glassesGroup.position.y =
        anim === "adjusting_glasses" && !rm
          ? 0.06 + Math.sin(t * 8) * 0.025
          : 0.06;

      // Natural Blinking + Expression Eyelids
      blinkTimer -= dt;
      const isBlinking = !rm && blinkTimer <= 0 && blinkTimer > -0.14;
      if (blinkTimer <= -0.14) {
        blinkTimer = 2.6 + Math.random() * 2.8;
      }

      const [leftLid, rightLid] = eyelids;
      if (isBlinking) {
        leftLid.position.y = 0.02;
        rightLid.position.y = 0.02;
        leftLid.rotation.z = 0;
        rightLid.rotation.z = 0;
      } else {
        let ly = 0.19;
        let ry = 0.19;
        let lz = 0;
        let rz = 0;
        if (expr === "suspicious") {
          ly = 0.12;
          ry = 0.15;
          lz = -0.22;
          rz = 0.12;
        } else if (expr === "concerned" || expr === "nervous") {
          ly = 0.15;
          ry = 0.15;
          lz = 0.2;
          rz = -0.2;
        } else if (expr === "shocked" || expr === "excited") {
          ly = 0.24;
          ry = 0.24;
        } else if (expr === "amused") {
          ly = 0.14;
          ry = 0.14;
        }
        leftLid.position.y = THREE.MathUtils.lerp(leftLid.position.y, ly, 0.18);
        rightLid.position.y = THREE.MathUtils.lerp(rightLid.position.y, ry, 0.18);
        leftLid.rotation.z = THREE.MathUtils.lerp(leftLid.rotation.z, lz, 0.18);
        rightLid.rotation.z = THREE.MathUtils.lerp(rightLid.rotation.z, rz, 0.18);
      }

      // Pupil dilation for shock/curiosity
      const pupilScale = expr === "shocked" ? 0.72 : expr === "excited" ? 1.18 : 1;
      pupils.forEach((p) => {
        p.scale.setScalar(THREE.MathUtils.lerp(p.scale.x, pupilScale, 0.15));
      });

      // Subtle beak chatter when speaking
      beak.rotation.x =
        anim === "speaking" && !rm
          ? Math.PI * 0.85 + Math.abs(Math.sin(t * 16)) * 0.16
          : Math.PI * 0.85;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || width;
      const h = container.clientHeight || height;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);
      bookTopTex.dispose();
      renderer.dispose();
    };
  }, [size]);

  if (webglFailed) {
    // Crisp expressive SVG fallback if WebGL isn't available
    return (
      <button
        type="button"
        onClick={onClick}
        className={`relative flex flex-col items-center justify-center rounded-lg bg-gradient-to-b from-[#251a14] to-[#120d0a] border border-dool-gold/35 p-4 ${className}`}
        aria-label="Interact with Watson the Owl Detective"
      >
        <svg viewBox="0 0 180 190" className="w-full h-full max-w-[220px]">
          <ellipse cx="90" cy="118" rx="46" ry="52" fill="#4B3120" />
          <ellipse cx="90" cy="116" rx="28" ry="34" fill="#DEC49E" />
          <polygon points="84,100 96,100 90,136" fill="#792B29" />
          <circle cx="90" cy="64" r="38" fill="#8A5F3D" />
          <polygon points="56,34 68,46 52,52" fill="#5C3C27" />
          <polygon points="124,34 112,46 128,52" fill="#5C3C27" />
          <circle cx="74" cy="66" r="14" fill="#EBB048" stroke="#D6A568" strokeWidth="3" />
          <circle cx="106" cy="66" r="14" fill="#EBB048" stroke="#D6A568" strokeWidth="3" />
          <line x1="88" y1="66" x2="92" y2="66" stroke="#D6A568" strokeWidth="3" />
          <circle cx="74" cy="66" r="6" fill="#100E0C" />
          <circle cx="106" cy="66" r="6" fill="#100E0C" />
          <polygon points="84,78 96,78 90,90" fill="#CA9443" />
          <rect x="26" y="160" width="128" height="22" rx="3" fill="#2A1912" stroke="#B28A55" />
          <text x="90" y="175" textAnchor="middle" fill="#C9433E" fontSize="11" fontFamily="monospace" fontWeight="bold">
            CLASSIFIED
          </text>
        </svg>
      </button>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      aria-label="Watson the Owl Detective perched on the Classified book. Click to converse."
      className={`relative cursor-pointer focus:outline-none focus:ring-2 focus:ring-dool-amber/70 rounded-xl ${className}`}
    >
      <div
        ref={containerRef}
        className={
          size === "hero"
            ? "w-full h-[300px] sm:h-[340px]"
            : "w-[152px] h-[164px]"
        }
      />
    </div>
  );
}
