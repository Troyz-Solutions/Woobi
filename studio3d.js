/**
 * SÉRÉN 3D VIRTUAL FASHION STUDIO ENGINE — PRODUCTION GRADE V4
 * True-to-Reference Visual Architecture, Serene Atmosphere, PBR Materials & High-Fidelity Avatar
 * Faithfully matches Sérén Target Visual Reference (seren_main_screen.jpg)
 */

(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Studio3D = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Camera Presets configured specifically for Portrait Mobile & Desktop Framing.
  // Instantiated lazily only when Three.js is loaded.
  const isMobileDevice = typeof navigator !== 'undefined' && (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (typeof window !== 'undefined' && window.innerWidth <= 768));
  let CAMERA_STATES = null;

  function createCameraStates() {
    if (typeof THREE === 'undefined') return null;

    CAMERA_STATES = {
      STUDIO_OVERVIEW: {
        position: new THREE.Vector3(-0.10, 1.35, 4.60),
        target: new THREE.Vector3(-0.10, 1.08, -0.15),
        fovLandscape: 42,
        fovPortrait: 56
      },
      WARDROBE_CLOSEUP: {
        position: new THREE.Vector3(-1.30, 1.35, -0.90),
        target: new THREE.Vector3(-1.30, 1.30, -2.85),
        fovLandscape: 38,
        fovPortrait: 54
      },
      AVATAR_FULL_BODY: {
        position: new THREE.Vector3(0, 1.10, 2.10),
        target: new THREE.Vector3(0, 1.00, 0),
        fovLandscape: 36,
        fovPortrait: 44
      },
      AVATAR_DETAIL: {
        position: new THREE.Vector3(0, 1.35, 2.40),
        target: new THREE.Vector3(0, 1.25, 0),
        fovLandscape: 38,
        fovPortrait: 46
      },
      VANITY_VIEW: {
        position: new THREE.Vector3(1.35, 1.25, -1.75),
        target: new THREE.Vector3(1.60, 1.20, -3.30),
        fovLandscape: 38,
        fovPortrait: 46
      },
      MIRROR_VIEW: {
        position: new THREE.Vector3(1.35, 1.25, -1.75),
        target: new THREE.Vector3(1.60, 1.20, -3.30),
        fovLandscape: 38,
        fovPortrait: 46
      },
      MANNEQUIN_FULL_BODY_FIT: {
        position: new THREE.Vector3(0.0, 1.25, 3.75),
        target: new THREE.Vector3(0.0, 0.46, 0.0),
        fovLandscape: 38,
        fovPortrait: 52
      }
    };

    return CAMERA_STATES;
  }

  // Color Tokens matching Sérén Design System
  const COLOR_PALETTE = {
    bgScene: 0xF7F3ED,
    ivorySurface: 0xFFFCF8,
    warmBeige: 0xEAE0D3,
    lightWood: 0xD8B992,
    softTaupe: 0xA58F7A,
    primaryText: 0x51463E,
    jacketPink: 0xD98AA5, // Athletic soft rose-pink zip jacket matching visual reference
    leggingsBlack: 0x1C1C1E, // Athletic sleek black contour leggings
    trousersSand: 0xC8BAA7, // Elegant sand/beige fluid tailored linen trousers
    cropTankIvory: 0xFAF6EF, // Ribbed knit cream high-neck crop tank
    honeyOak: 0xC69967,
    warmBrass: 0xD8B478,
    sneakersWhite: 0xFFFFFF
  };

  class Studio3DEngine {
    constructor() {
      this.isInitialized = false;
      this.container = null;
      this.canvas = null;
      this.scene = null;
      this.camera = null;
      this.cameraController = null;
      this.renderer = null;

      // Real-time Mirror Render Pipeline
      this.mirrorRenderTarget = null;
      this.mirrorCamera = null;
      this.mirrorGlassMesh = null;

      // Camera Animation State
      this.currentCameraState = 'STUDIO_OVERVIEW';
      this.cameraStates = null;
      this.targetCameraPos = null;
      this.targetCameraLookAt = null;
      this.currentCameraLookAt = null;

      // Zoom & Distance clamping
      this.cameraZoomFactor = 1.0;
      this.minFov = 26;
      this.maxFov = 66;

      // Interactive 3D Objects for Raycasting
      this.interactiveObjects = [];
      this.raycaster = null;
      this.mouse = null;

      // Avatar & Wearable Garment System
      this.avatarRoot = null;
      this.sculptedAvatarGroup = null;
      this.gltfAvatarGroup = null;
      this.activeAvatarType = 'sculpted'; // 'sculpted' or 'glb'
      this.chestGroup = null;
      this.headGroup = null;
      this.eyelids = [];
      this.hairStyles = {};
      this.activeHairStyle = 'bun';
      this.accessories = {};
      this.skinMaterials = [];
      this.hairMaterials = [];

      this.garmentMeshes = {
        top: {},
        bottom: {},
        shoes: {}
      };
      this.activeGarments = {
        top: 'tank',
        bottom: 'wide_linen',
        shoes: 'sneakers'
      };

      // Customizable Avatar Configuration (Persisted)
      this.avatarConfig = {
        gender: 'female',
        skinTone: '#F3D5C6',
        hairStyle: 'bun',
        hairColor: '#1E120A',
        proportions: 'slim_fit',
        bodyFat: 25,
        waistDefinition: 70,
        anatomy: {
          female: {
            waist: 70,
            height: 1.70,
            weight: 58
          },
          male: {
            waist: 70,
            height: 1.80,
            weight: 78
          }
        },
        top: 'tank',
        bottom: 'wide_linen',
        shoes: 'sneakers',
        accessories: {
          watch: true,
          earrings: true,
          necklace: false
        }
      };

      // Anatomical Feature Meshes (Breasts, Glutes, Pecs, Shoulders, Stomach)
      this.anatomicalGroup = null;
      this.anatomicalMeshes = {};

      // Pointer / Drag State
      this.isPointerDown = false;
      this.pointerStartX = 0;
      this.pointerStartY = 0;
      this.lastPointerX = 0;
      this.lastPointerY = 0;
      this.avatarRotationY = 0;
      this.targetRotationY = 0;
      this.hasDragged = false;
      this.pinchStartDist = 0;
      this.rotationVelocityY = 0;

      // Animation Loop & Morphing
      this.clock = null;
      this.animationFrameId = null;
      this.blinkTimer = 0;
      this.nextBlinkTime = 3.2;
      this.isBlinking = false;
      this.blinkProgress = 0;

      // Procedural Textures
      this.textures = {};

      // Callbacks
      this.onObjectClick = null;
    }

    /**
     * Initializes the 3D scene on container and canvas
     */
    init(containerId, canvasId) {
      if (this.isInitialized) {
        this.onResize();
        return;
      }

      this.container = document.getElementById(containerId);
      this.canvas = document.getElementById(canvasId);
      if (!this.container || !this.canvas) {
        console.warn('Studio3D: Container or Canvas element not found', containerId, canvasId);
        return;
      }

      if (typeof THREE === 'undefined') {
        console.warn('Studio3D: THREE.js library is not loaded');
        if (typeof window !== 'undefined' && typeof window.showStudio3DFallback === 'function') {
          window.showStudio3DFallback('The 3D studio is unavailable offline or without WebGL.');
        }
        return false;
      }

      // Initialize deferred Three.js state
      this.cameraStates = createCameraStates();
      if (!this.targetCameraPos && this.cameraStates) {
        this.targetCameraPos = this.cameraStates.STUDIO_OVERVIEW.position.clone();
        this.targetCameraLookAt = this.cameraStates.STUDIO_OVERVIEW.target.clone();
        this.currentCameraLookAt = this.cameraStates.STUDIO_OVERVIEW.target.clone();
      }
      if (!this.raycaster) this.raycaster = new THREE.Raycaster();
      if (!this.mouse) this.mouse = new THREE.Vector2();
      if (!this.clock) this.clock = new THREE.Clock();

      // Load saved preferences from localStorage if available
      this.loadSavedPreferences();

      const rect = this.container.getBoundingClientRect();
      const width = rect.width || this.container.clientWidth || 390;
      const height = rect.height || this.container.clientHeight || 750;

      // 1. Scene with Serene Atmosphere (Warm cream architectural tone)
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(COLOR_PALETTE.bgScene);
      this.scene.fog = new THREE.Fog(COLOR_PALETTE.bgScene, 9, 24);

      // 2. Camera with Portrait/Landscape Optimized Field of View
      const aspect = width / height;
      if (typeof window !== 'undefined' && window.WoobiCamera && typeof window.WoobiCamera.createStudioCamera === 'function') {
        this.cameraController = window.WoobiCamera.createStudioCamera(this.canvas, {
          width,
          height,
          initialPreset: 'STUDIO_OVERVIEW',
          maxZoomFactor: 1.0,
          onPointerDown: (clientX, clientY) => {
            this.rotationVelocityY = 0;
            this.isPointerDown = true;
            return this.handlePointerDown(clientX, clientY);
          },
          onPointerUp: () => {
            this.isPointerDown = false;
          },
          onRotate: (delta) => {
            this.targetRotationY += delta;
            this.rotationVelocityY = delta;
          },
          onClick: (clientX, clientY) => {
            this.handleCanvasClick(clientX, clientY);
          },
          onResize: () => {
            this.onResize();
          }
        }, THREE);
        this.camera = this.cameraController.camera;
        this.targetCameraPos = this.cameraController.transitions.targetCameraPos;
        this.targetCameraLookAt = this.cameraController.transitions.targetCameraLookAt;
        this.currentCameraLookAt = this.cameraController.transitions.currentCameraLookAt;
      } else {
        const isPortrait = aspect < 0.75;
        const initialFov = isPortrait ? CAMERA_STATES.STUDIO_OVERVIEW.fovPortrait : CAMERA_STATES.STUDIO_OVERVIEW.fovLandscape;
        this.camera = new THREE.PerspectiveCamera(initialFov, aspect, 0.1, 40);
        this.camera.position.copy(CAMERA_STATES.STUDIO_OVERVIEW.position);
        this.currentCameraLookAt.copy(CAMERA_STATES.STUDIO_OVERVIEW.target);
        this.camera.lookAt(this.currentCameraLookAt);
      }

      // 3. High-Performance WebGL Renderer with Tone Mapping and Adaptive Shadows
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        stencil: false,
        precision: 'highp',
        powerPreference: 'high-performance'
      });
      this.renderer.setSize(width, height, false);
      const maxPr = 2.0;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPr));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = isMobileDevice ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
      this.renderer.shadowMap.autoUpdate = true;
      this.renderer.shadowMap.needsUpdate = true;
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 0.88; // Calibrated exposure preventing washed-out overly bright appearance and preserving rich contrast
      }
      if (THREE.sRGBEncoding) {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }

      // 4. Build Procedural PBR Textures & Architectural 3D Scene
      this.initProceduralTextures();
      this.setupLighting();
      this.buildRoomArchitecture();
      this.buildWovenRug();
      this.buildWardrobeFurniture();
      this.buildDressingVanity();
      this.buildHumanoidAvatar();
      this.setupMannequinBodyPartHitBoxes();
      this.loadRiggedAvatarGLB(); // Asynchronously attempt Ready Player Me / external model
      this.setupMirrorRenderPipeline();

      // 5. Setup Touch, Mouse & Zoom Handlers
      this.setupInteractionHandlers();

      // Apply initial saved preferences
      this.applyAvatarConfig(this.avatarConfig);

      // 5.5 Initialize 3D Studio Features (Try-On, Interactions, Recommendations, Customizer, Animations, Saved Looks)
      this.initStudioFeatures();

      // 6. Pre-warm WebGL Shaders & GPU Pipeline to eliminate startup stutter/hitch
      if (this.renderer && this.scene && this.camera && typeof this.renderer.compile === 'function') {
        try {
          this.renderer.compile(this.scene, this.camera);
          this.renderer.render(this.scene, this.camera);
        } catch (e) {
          console.warn('Studio3D: WebGL pre-compile bypassed', e);
        }
      }

      // 7. Start Render Loop
      this.isInitialized = true;
      this.animate = this.animate.bind(this);
      this.animate();

      // Fail-safe veil dismissal ensures studio is revealed smoothly even if network is throttled
      this._veilFallbackTimer = setTimeout(() => {
        this.dismissLoadingVeil();
      }, 15000);

      console.log('Studio3D: Sérén Studio Production V4 Initialized with Stylized Avatar & Atmospheric Dressing Room.');
    }

    /**
     * Internal readiness coordinator that dissolves veil only when both avatar and wardrobe are loaded
     */
    _markReady(component) {
      if (!this._studioReadiness) {
        this._studioReadiness = { avatar: false, wardrobe: false };
      }
      if (component) this._studioReadiness[component] = true;
      if (this.renderer && this.renderer.shadowMap) {
        this.renderer.shadowMap.needsUpdate = true;
      }
      if (this._studioReadiness.avatar && this._studioReadiness.wardrobe) {
        if (this.renderer && this.scene && this.camera && typeof this.renderer.compile === 'function') {
          try {
            this.renderer.compile(this.scene, this.camera);
            this.renderer.render(this.scene, this.camera);
          } catch (e) { }
        }
        this.dismissLoadingVeil();
      }
    }

    /**
     * Smoothly dissolves the atelier opening veil curtain with luxury cross-fade
     */
    dismissLoadingVeil() {
      if (this._veilDismissed) return;
      this._veilDismissed = true;
      if (this._veilFallbackTimer) {
        clearTimeout(this._veilFallbackTimer);
        this._veilFallbackTimer = null;
      }
      if (typeof document === 'undefined') return;
      const veil = document.getElementById('atelierStudioVeil');
      if (veil && !veil.classList.contains('veil-hidden')) {
        requestAnimationFrame(() => {
          veil.classList.add('veil-hidden');
          setTimeout(() => {
            veil.style.display = 'none';
          }, 450);
        });
      }
    }

    /**
     * Creates high-resolution procedural PBR textures for realistic materials
     */
    initProceduralTextures() {
      // 1. Warm Champagne Travertine Stone Floor Texture (512x512) - Warm Mediterranean Luxury (#D2BEA0)
      const floorCanvas = document.createElement('canvas');
      floorCanvas.width = 512;
      floorCanvas.height = 512;
      const fCtx = floorCanvas.getContext('2d');
      fCtx.fillStyle = '#D2BEA0';
      fCtx.fillRect(0, 0, 512, 512);

      // Travertine horizontal sedimentary striations and tonal layers
      for (let y = 0; y < 512; y += 3) {
        const bandAlpha = 0.08 + Math.sin(y * 0.035) * 0.05 + Math.random() * 0.04;
        fCtx.fillStyle = y % 6 < 3 ? `rgba(203, 177, 141, ${bandAlpha})` : `rgba(225, 212, 192, ${bandAlpha * 1.1})`;
        fCtx.fillRect(0, y, 512, 2.5);
      }

      // Micro-porous travertine voids & mineral grain noise using fast hardware canvas fill
      fCtx.fillStyle = 'rgba(180, 155, 125, 0.08)';
      for (let n = 0; n < 30; n++) {
        fCtx.fillRect(Math.random() * 512, Math.random() * 512, 10 + Math.random() * 15, 1.5);
      }

      // Delicate warm travertine mineral veining with warm taupe and espresso micro-accents
      const drawVein = (ctx, points, color, width) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(points[i].x, points[i].y);
        }
        ctx.stroke();
        ctx.restore();
      };
      drawVein(fCtx, [{ x: 0, y: 120 }, { x: 160, y: 135 }, { x: 320, y: 125 }, { x: 512, y: 140 }], 'rgba(180, 155, 125, 0.25)', 8);
      drawVein(fCtx, [{ x: 0, y: 260 }, { x: 200, y: 275 }, { x: 390, y: 265 }, { x: 512, y: 285 }], 'rgba(152, 129, 107, 0.20)', 6);
      drawVein(fCtx, [{ x: 0, y: 390 }, { x: 220, y: 405 }, { x: 380, y: 395 }, { x: 512, y: 415 }], 'rgba(235, 218, 192, 0.32)', 10);
      drawVein(fCtx, [{ x: 80, y: 260 }, { x: 220, y: 270 }, { x: 350, y: 265 }], 'rgba(64, 49, 38, 0.08)', 2.5);

      // Travertine tile joint seam lines
      fCtx.strokeStyle = 'rgba(152, 129, 107, 0.32)';
      fCtx.lineWidth = 1.8;
      fCtx.strokeRect(0, 0, 512, 512);

      this.textures.creamMarble = new THREE.CanvasTexture(floorCanvas);
      this.textures.creamMarble.wrapS = THREE.RepeatWrapping;
      this.textures.creamMarble.wrapT = THREE.RepeatWrapping;
      this.textures.creamMarble.repeat.set(4, 4);
      this.textures.champagneStone = this.textures.creamMarble;

      // 1.5. Authentic European Oak Herringbone Parquet Floor & White Shag Rug Textures
      const floorSrc = (typeof window !== 'undefined' && window.WOOBI_HERRINGBONE_FLOOR_DATA)
        ? window.WOOBI_HERRINGBONE_FLOOR_DATA
        : 'assets/herringbone_floor.jpg';
      const floorBumpSrc = (typeof window !== 'undefined' && window.WOOBI_HERRINGBONE_BUMP_DATA)
        ? window.WOOBI_HERRINGBONE_BUMP_DATA
        : 'assets/herringbone_bump.jpg';
      const shagSrc = (typeof window !== 'undefined' && window.WOOBI_SHAG_RUG_DATA)
        ? window.WOOBI_SHAG_RUG_DATA
        : 'assets/shag_rug.png';
      const shagBumpSrc = (typeof window !== 'undefined' && window.WOOBI_SHAG_RUG_BUMP_DATA)
        ? window.WOOBI_SHAG_RUG_BUMP_DATA
        : 'assets/shag_rug_bump.png';

      if (typeof THREE.TextureLoader !== 'undefined') {
        const texLoader = new THREE.TextureLoader();
        const hFloorTex = texLoader.load(floorSrc, (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(10, 10);
          if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
          if (this.themeModel?.floor?.material) {
            this.themeModel.floor.material.map = tex;
            this.themeModel.floor.material.color.setHex(0xFFFFFF);
            this.themeModel.floor.material.needsUpdate = true;
          }
          if (this.fallbackFloorMat) {
            this.fallbackFloorMat.map = tex;
            this.fallbackFloorMat.color.setHex(0xFFFFFF);
            this.fallbackFloorMat.needsUpdate = true;
          }
        });
        hFloorTex.wrapS = THREE.RepeatWrapping;
        hFloorTex.wrapT = THREE.RepeatWrapping;
        hFloorTex.repeat.set(10, 10);
        this.textures.herringboneFloor = hFloorTex;

        const hBumpTex = texLoader.load(floorBumpSrc, (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(10, 10);
          if (this.themeModel?.floor?.material) {
            this.themeModel.floor.material.bumpMap = tex;
            this.themeModel.floor.material.bumpScale = 0.005;
            this.themeModel.floor.material.needsUpdate = true;
          }
          if (this.fallbackFloorMat) {
            this.fallbackFloorMat.bumpMap = tex;
            this.fallbackFloorMat.bumpScale = 0.005;
            this.fallbackFloorMat.needsUpdate = true;
          }
        });
        hBumpTex.wrapS = THREE.RepeatWrapping;
        hBumpTex.wrapT = THREE.RepeatWrapping;
        hBumpTex.repeat.set(10, 10);
        this.textures.herringboneBump = hBumpTex;

        const shagTex = texLoader.load(shagSrc, (tex) => {
          if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(3, 3);
          tex.anisotropy = 8;
          if (this.stageModel?.shagRugMesh?.material) {
            this.stageModel.shagRugMesh.material.map = tex;
            this.stageModel.shagRugMesh.material.needsUpdate = true;
          }
          if (this.fallbackShagMesh?.material) {
            this.fallbackShagMesh.material.map = tex;
            this.fallbackShagMesh.material.needsUpdate = true;
          }
        });
        this.textures.shagRug = shagTex;

        const shagBumpTex = texLoader.load(shagBumpSrc, (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(3, 3);
          tex.anisotropy = 8;
          if (this.stageModel?.shagRugMesh?.material) {
            this.stageModel.shagRugMesh.material.bumpMap = tex;
            this.stageModel.shagRugMesh.material.bumpScale = 0.018;
            this.stageModel.shagRugMesh.material.needsUpdate = true;
          }
          if (this.fallbackShagMesh?.material) {
            this.fallbackShagMesh.material.bumpMap = tex;
            this.fallbackShagMesh.material.bumpScale = 0.018;
            this.fallbackShagMesh.material.needsUpdate = true;
          }
        });
        this.textures.shagRugBump = shagBumpTex;
      }

      // 2. Warm Champagne Travertine Circular Dais Texture (512x512) - Archidea Home Organic Stone Decor
      const rugCanvas = document.createElement('canvas');
      rugCanvas.width = 512;
      rugCanvas.height = 512;
      const rCtx = rugCanvas.getContext('2d');
      rCtx.fillStyle = '#D2BEA0'; // Warm champagne stone base (#D2BEA0)
      rCtx.fillRect(0, 0, 512, 512);

      // Organic travertine clouding and natural tonal patches
      for (let c = 0; c < 18; c++) {
        const cx = Math.random() * 512;
        const cy = Math.random() * 512;
        const cRad = 60 + Math.random() * 120;
        const grad = rCtx.createRadialGradient(cx, cy, 5, cx, cy, cRad);
        const isWarm = Math.random() > 0.45;
        grad.addColorStop(0, isWarm ? 'rgba(216, 197, 168, 0.45)' : 'rgba(197, 173, 136, 0.40)');
        grad.addColorStop(1, 'rgba(210, 190, 160, 0)');
        rCtx.fillStyle = grad;
        rCtx.beginPath();
        rCtx.arc(cx, cy, cRad, 0, Math.PI * 2);
        rCtx.fill();
      }

      // Circular dais sedimentary stone rings
      for (let radius = 10; radius < 256; radius += 5) {
        const rAlpha = radius % 15 === 0 ? 0.35 : 0.16;
        rCtx.strokeStyle = radius % 10 === 0 ? `rgba(180, 155, 125, ${rAlpha})` : `rgba(228, 215, 195, ${rAlpha * 1.25})`;
        rCtx.lineWidth = 2.2;
        rCtx.beginPath();
        rCtx.arc(256, 256, radius, 0, Math.PI * 2);
        rCtx.stroke();
      }

      // High-density mineral grain stippling & micro-cavity pores (Archidea Home reference)
      for (let i = 0; i < 9000; i++) {
        const rnd = Math.random();
        if (rnd < 0.45) {
          rCtx.fillStyle = 'rgba(145, 120, 95, 0.38)'; // Dark warm mineral pores
        } else if (rnd < 0.80) {
          rCtx.fillStyle = 'rgba(242, 232, 216, 0.55)'; // Light calcite granules
        } else {
          rCtx.fillStyle = 'rgba(190, 165, 130, 0.40)'; // Sandstone mid-tones
        }
        const size = Math.random() < 0.85 ? 1.5 : 2.5;
        rCtx.fillRect(Math.random() * 512, Math.random() * 512, size, size);
      }
      this.textures.wovenRug = new THREE.CanvasTexture(rugCanvas);

      // 2.5. Dedicated Tactile Stone Bump Texture (512x512) for Dais & Stonework
      const bumpCanvas = document.createElement('canvas');
      bumpCanvas.width = 512;
      bumpCanvas.height = 512;
      const bCtx = bumpCanvas.getContext('2d');
      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, 512, 512);

      // Micro-cavities (dark depressions) and crystalline grains (bright peaks)
      for (let i = 0; i < 8000; i++) {
        const isDepression = Math.random() < 0.50;
        bCtx.fillStyle = isDepression ? 'rgba(40, 40, 40, 0.22)' : 'rgba(220, 220, 220, 0.25)';
        const bSize = Math.random() < 0.80 ? 1.2 : 2.4;
        bCtx.fillRect(Math.random() * 512, Math.random() * 512, bSize, bSize);
      }
      this.textures.stoneBump = new THREE.CanvasTexture(bumpCanvas);

      // 3. Natural European Oak Wood Grain (512x1024) - Natural Vertical Timber Grain
      const oakCanvas = document.createElement('canvas');
      oakCanvas.width = 512;
      oakCanvas.height = 1024;
      const oCtx = oakCanvas.getContext('2d');
      const oGrad = oCtx.createLinearGradient(0, 0, 512, 0);
      oGrad.addColorStop(0.00, '#A67644');
      oGrad.addColorStop(0.28, '#B88652');
      oGrad.addColorStop(0.62, '#9A6B3A');
      oGrad.addColorStop(1.00, '#A67644');
      oCtx.fillStyle = oGrad;
      oCtx.fillRect(0, 0, 512, 1024);

      // Vertical fibrous striations and longitudinal pores
      for (let i = 0; i < 480; i++) {
        const x = Math.random() * 512;
        const alpha = 0.06 + Math.random() * 0.16;
        oCtx.strokeStyle = Math.random() > 0.35
          ? `rgba(75, 46, 20, ${alpha})`
          : `rgba(215, 175, 130, ${alpha * 0.75})`;
        oCtx.lineWidth = 0.6 + Math.random() * 2.2;
        oCtx.beginPath();
        oCtx.moveTo(x, 0);
        oCtx.bezierCurveTo(
          x + (Math.random() - 0.5) * 14, 340,
          x + (Math.random() - 0.5) * 14, 680,
          x + (Math.random() - 0.5) * 8, 1024
        );
        oCtx.stroke();
      }

      // Natural timber pores & medullary flecks using fast canvas strokes
      oCtx.fillStyle = 'rgba(64, 49, 38, 0.05)';
      for (let n = 0; n < 40; n++) {
        oCtx.fillRect(Math.random() * 512, Math.random() * 1024, 2 + Math.random() * 4, 1.2);
      }

      this.textures.oak = new THREE.CanvasTexture(oakCanvas);
      this.textures.oak.wrapS = THREE.RepeatWrapping;
      this.textures.oak.wrapT = THREE.RepeatWrapping;
      this.textures.oak.repeat.set(1.5, 2.0);

      // 3.1 Dedicated Oak Timber Bump Map (256x512)
      const oakBumpCanvas = document.createElement('canvas');
      oakBumpCanvas.width = 256;
      oakBumpCanvas.height = 512;
      const obCtx = oakBumpCanvas.getContext('2d');
      obCtx.fillStyle = '#808080';
      obCtx.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 300; i++) {
        const x = Math.random() * 256;
        obCtx.strokeStyle = Math.random() > 0.5 ? 'rgba(220, 220, 220, 0.16)' : 'rgba(35, 35, 35, 0.16)';
        obCtx.lineWidth = 0.5 + Math.random() * 1.8;
        obCtx.beginPath();
        obCtx.moveTo(x, 0);
        obCtx.lineTo(x + (Math.random() - 0.5) * 6, 512);
        obCtx.stroke();
      }
      this.textures.oakBump = new THREE.CanvasTexture(oakBumpCanvas);
      this.textures.oakBump.wrapS = THREE.RepeatWrapping;
      this.textures.oakBump.wrapT = THREE.RepeatWrapping;
      this.textures.oakBump.repeat.set(1.5, 2.0);

      // 3.5. Premium Architectural Interior Wall Limewash Plaster Texture (1024x512)
      // Soft warm beige, ivory, and light greige artisan wall finish
      const plasterCanvas = document.createElement('canvas');
      plasterCanvas.width = 1024;
      plasterCanvas.height = 512;
      const pCtx = plasterCanvas.getContext('2d');

      // Base: Elegant warm greige-ivory neutral (#E2D8CB) with seamless horizontal gradient
      const pBaseGrad = pCtx.createLinearGradient(0, 0, 1024, 0);
      pBaseGrad.addColorStop(0.0, '#E3D9CC');
      pBaseGrad.addColorStop(0.35, '#E0D5C7');
      pBaseGrad.addColorStop(0.70, '#E5DCCD');
      pBaseGrad.addColorStop(1.0, '#E3D9CC'); // Seamless horizontal wrap
      pCtx.fillStyle = pBaseGrad;
      pCtx.fillRect(0, 0, 1024, 512);

      // Subtle multi-scale artisan trowel sweeps (soft, organic, feathered blending)
      // Avoids repetitive blobs or harsh geometric seams
      const trowelPasses = [
        { x: 180, y: 140, rx: 320, ry: 90, rot: -0.08, col: 'rgba(242, 237, 229, 0.18)' }, // Warm ivory highlight
        { x: 740, y: 160, rx: 340, ry: 100, rot: 0.06, col: 'rgba(240, 234, 225, 0.16)' },
        { x: 420, y: 380, rx: 360, ry: 110, rot: -0.05, col: 'rgba(218, 207, 193, 0.14)' }, // Gentle greige undertone
        { x: 890, y: 390, rx: 280, ry: 85, rot: 0.08, col: 'rgba(238, 232, 222, 0.15)' },
        { x: 110, y: 410, rx: 260, ry: 80, rot: -0.04, col: 'rgba(219, 208, 194, 0.13)' },
        { x: 530, y: 220, rx: 290, ry: 95, rot: 0.03, col: 'rgba(244, 239, 232, 0.14)' },
        { x: 0, y: 250, rx: 240, ry: 90, rot: 0.02, col: 'rgba(224, 214, 201, 0.12)' },
        { x: 1024, y: 250, rx: 240, ry: 90, rot: 0.02, col: 'rgba(224, 214, 201, 0.12)' } // Seamless edge wrap
      ];

      for (let t = 0; t < trowelPasses.length; t++) {
        const tp = trowelPasses[t];
        pCtx.save();
        pCtx.beginPath();
        pCtx.ellipse(tp.x, tp.y, tp.rx, tp.ry, tp.rot, 0, Math.PI * 2);
        pCtx.fillStyle = tp.col;
        pCtx.fill();
        pCtx.restore();
      }

      // Fine artisan lime pigment micro-grain using fast canvas stipples
      pCtx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (let n = 0; n < 35; n++) {
        pCtx.fillRect(Math.random() * 1024, Math.random() * 512, 4 + Math.random() * 8, 2);
      }

      this.textures.sandPlaster = new THREE.CanvasTexture(plasterCanvas);
      this.textures.sandPlaster.wrapS = THREE.RepeatWrapping;
      this.textures.sandPlaster.wrapT = THREE.ClampToEdgeWrapping;
      this.textures.sandPlaster.repeat.set(2, 1);

      // 3.6. Dedicated Architectural Wall Plaster Bump Map (512x256)
      // Delicate micro-stipple relief for soft, matte light dispersion
      const wallBumpCanvas = document.createElement('canvas');
      wallBumpCanvas.width = 512;
      wallBumpCanvas.height = 256;
      const wbCtx = wallBumpCanvas.getContext('2d');
      wbCtx.fillStyle = '#808080';
      wbCtx.fillRect(0, 0, 512, 256);

      wbCtx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      for (let n = 0; n < 30; n++) {
        wbCtx.fillRect(Math.random() * 512, Math.random() * 256, 3 + Math.random() * 6, 2);
      }

      this.textures.wallBump = new THREE.CanvasTexture(wallBumpCanvas);
      this.textures.wallBump.wrapS = THREE.RepeatWrapping;
      this.textures.wallBump.wrapT = THREE.ClampToEdgeWrapping;
      this.textures.wallBump.repeat.set(2, 1);

      // 3.7. Authentic Red-Brown Brick Wall Texture (User-Uploaded Reference)
      const brickSrc = (typeof window !== 'undefined' && window.WOOBI_BRICK_WALL_DATA)
        ? window.WOOBI_BRICK_WALL_DATA
        : 'assets/brick_wall.jpg';

      if (typeof THREE.TextureLoader !== 'undefined') {
        const textureLoader = new THREE.TextureLoader();
        const brickTex = textureLoader.load(
          brickSrc,
          (loadedTex) => {
            loadedTex.wrapS = THREE.RepeatWrapping;
            loadedTex.wrapT = THREE.RepeatWrapping;
            // Cylindrical wall is 34m wide x 8m high; repeat 6 horizontally and 2 vertically
            loadedTex.repeat.set(6, 2);
            if (THREE.sRGBEncoding) {
              loadedTex.encoding = THREE.sRGBEncoding;
            }
            const isBrickTheme = (this.currentThemePreset === 'industrial-brick' || (this.themeModel && this.themeModel.currentPreset === 'industrial-brick'));
            if (isBrickTheme) {
              if (this.themeModel && this.themeModel.materials && this.themeModel.materials.wallMat) {
                this.themeModel.materials.wallMat.map = loadedTex;
                this.themeModel.materials.wallMat.color.setHex(0xFFFFFF);
                this.themeModel.materials.wallMat.needsUpdate = true;
              }
              if (this.themeModel && this.themeModel.backWall && this.themeModel.backWall.material) {
                this.themeModel.backWall.material.map = loadedTex;
                this.themeModel.backWall.material.color.setHex(0xFFFFFF);
                this.themeModel.backWall.material.needsUpdate = true;
              }
              if (this.fallbackWallMat) {
                this.fallbackWallMat.map = loadedTex;
                this.fallbackWallMat.color.setHex(0xFFFFFF);
                this.fallbackWallMat.needsUpdate = true;
              }
            }
          },
          undefined,
          (err) => {
            console.warn('Studio3D: Could not load brick wall texture, falling back to procedural wall texture.', err);
          }
        );
        brickTex.wrapS = THREE.RepeatWrapping;
        brickTex.wrapT = THREE.RepeatWrapping;
        brickTex.repeat.set(6, 2);
        this.textures.brickWall = brickTex;
      }

      // 4. Warm Beige Limestone / Travertine for Vanity Countertop (#CBB18D)
      const mCanvas = document.createElement('canvas');
      mCanvas.width = 512;
      mCanvas.height = 512;
      const mCtx = mCanvas.getContext('2d');
      mCtx.fillStyle = '#CBB18D';
      mCtx.fillRect(0, 0, 512, 512);

      // Travertine sedimentary bands
      for (let y = 0; y < 512; y += 4) {
        const bandAlpha = 0.12 + Math.sin(y * 0.04) * 0.06;
        mCtx.fillStyle = y % 8 < 4 ? `rgba(218, 196, 168, ${bandAlpha})` : `rgba(180, 155, 125, ${bandAlpha * 0.9})`;
        mCtx.fillRect(0, y, 512, 3);
      }

      // Micro mineral speckling
      for (let i = 0; i < 4000; i++) {
        mCtx.fillStyle = Math.random() < 0.5 ? 'rgba(152, 129, 107, 0.28)' : 'rgba(235, 220, 198, 0.35)';
        mCtx.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
      }

      // Natural limestone veining
      drawVein(mCtx, [{ x: 0, y: 110 }, { x: 180, y: 155 }, { x: 340, y: 140 }, { x: 512, y: 220 }], 'rgba(152, 129, 107, 0.28)', 6);
      drawVein(mCtx, [{ x: 50, y: 20 }, { x: 220, y: 210 }, { x: 390, y: 360 }, { x: 512, y: 440 }], 'rgba(230, 212, 188, 0.35)', 8);
      drawVein(mCtx, [{ x: 120, y: 400 }, { x: 260, y: 430 }, { x: 440, y: 410 }], 'rgba(64, 49, 38, 0.12)', 2.0);

      this.textures.calacatta = new THREE.CanvasTexture(mCanvas);
      this.textures.limestone = this.textures.calacatta;

      // 5. Ribbed Knit Vertical Texture for Crop Tank
      const ribCanvas = document.createElement('canvas');
      ribCanvas.width = 128;
      ribCanvas.height = 128;
      const ribCtx = ribCanvas.getContext('2d');
      ribCtx.fillStyle = '#FAF7F2';
      ribCtx.fillRect(0, 0, 128, 128);
      for (let x = 0; x < 128; x += 4) {
        ribCtx.fillStyle = 'rgba(215, 205, 190, 0.38)';
        ribCtx.fillRect(x, 0, 2, 128);
      }
      this.textures.ribbedKnit = new THREE.CanvasTexture(ribCanvas);
      this.textures.ribbedKnit.wrapS = THREE.RepeatWrapping;
      this.textures.ribbedKnit.wrapT = THREE.RepeatWrapping;
      this.textures.ribbedKnit.repeat.set(8, 8);

      // 6. Sand Linen Weave for Wide-Leg Trousers
      const linenCanvas = document.createElement('canvas');
      linenCanvas.width = 128;
      linenCanvas.height = 128;
      const lCtx = linenCanvas.getContext('2d');
      lCtx.fillStyle = '#C8BAA7';
      lCtx.fillRect(0, 0, 128, 128);
      lCtx.strokeStyle = 'rgba(175, 158, 138, 0.28)';
      lCtx.lineWidth = 1;
      for (let i = 0; i < 128; i += 3) {
        lCtx.beginPath();
        lCtx.moveTo(i, 0);
        lCtx.lineTo(i, 128);
        lCtx.stroke();
        lCtx.beginPath();
        lCtx.moveTo(0, i);
        lCtx.lineTo(128, i);
        lCtx.stroke();
      }
      this.textures.linenWeave = new THREE.CanvasTexture(linenCanvas);
      this.textures.linenWeave.wrapS = THREE.RepeatWrapping;
      this.textures.linenWeave.wrapT = THREE.RepeatWrapping;
      this.textures.linenWeave.repeat.set(6, 12);
    }

    /**
     * Atmospheric Studio Lighting matching Target Reference:
     * Warm diagonal morning sunlight through window panes, warm fill,
     * delicate rim lighting, and soft ground contact shadows
     */
    setupLighting() {
      if (isMobileDevice) {
        // High-Performance Mobile Studio Lighting (4 lights max, 60 FPS on mobile Mali GPUs)
        const ambientLight = new THREE.AmbientLight(0xEAD8C2, 0.85);
        this.scene.add(ambientLight);

        const keySunlight = new THREE.DirectionalLight(0xFFEED4, 1.05);
        keySunlight.position.set(2.8, 4.8, 3.0);
        keySunlight.castShadow = true;
        keySunlight.shadow.mapSize.width = 512;
        keySunlight.shadow.mapSize.height = 512;
        keySunlight.shadow.camera.near = 0.5;
        keySunlight.shadow.camera.far = 20.0;
        keySunlight.shadow.bias = -0.0003;
        keySunlight.shadow.normalBias = 0.02;
        keySunlight.shadow.radius = 1.0;
        const d = 5.5;
        keySunlight.shadow.camera.left = -d;
        keySunlight.shadow.camera.right = d;
        keySunlight.shadow.camera.top = d;
        keySunlight.shadow.camera.bottom = -d;
        this.scene.add(keySunlight);

        const rimLight = new THREE.DirectionalLight(0xF5D6A8, 0.55);
        rimLight.position.set(-2.5, 3.2, -2.8);
        this.scene.add(rimLight);

        const mirrorAvatarLight = new THREE.DirectionalLight(0xFFF4E6, 0.60);
        mirrorAvatarLight.name = 'Studio_MirrorAvatarLight';
        mirrorAvatarLight.position.set(1.15, 1.65, -2.75);
        mirrorAvatarLight.target.position.set(0, 1.15, 0);
        this.scene.add(mirrorAvatarLight);
        this.scene.add(mirrorAvatarLight.target);
        this.mirrorAvatarLight = mirrorAvatarLight;
        return;
      }

      // Delegate to modular 3D Studio Lighting submodule if available
      if (typeof window !== 'undefined' && window.WoobiLighting && typeof window.WoobiLighting.createStudioLighting === 'function') {
        this.lightingModel = window.WoobiLighting.createStudioLighting(this.scene, 'luxury-warm', THREE);
        this.lightingController = new window.WoobiLighting.LightingController(this.lightingModel);
        // Calibrate lighting intensity multiplier to soften harsh highlights and prevent washed-out appearance
        this.lightingController.setIntensityMultiplier(0.92);
        if (this.lightingModel.ambientLight) {
          this.lightingModel.ambientLight.color.setHex(0xEAD8C2);
          this.lightingModel.ambientLight.intensity = 0.58;
        }
        if (this.lightingModel.fillLight) {
          this.lightingModel.fillLight.color.setHex(0xE8D5C0);
          this.lightingModel.fillLight.intensity = 0.42;
        }
        if (this.lightingModel.keySunlight) {
          this.lightingModel.keySunlight.color.setHex(0xFFEED4);
          this.lightingModel.keySunlight.intensity = 0.95;
        }
        if (this.lightingModel.rimLight) {
          this.lightingModel.rimLight.color.setHex(0xF5D6A8);
          this.lightingModel.rimLight.intensity = 0.70;
        }
        if (this.lightingModel.vanitySpot) {
          this.lightingModel.vanitySpot.intensity = 0.38;
        }
        if (this.lightingModel.wardrobeSpot) {
          this.lightingModel.wardrobeSpot.intensity = 0.30;
        }
        if (this.lightingModel.keySunlight && this.lightingModel.keySunlight.shadow) {
          const d = 5.5;
          this.lightingModel.keySunlight.shadow.camera.left = -d;
          this.lightingModel.keySunlight.shadow.camera.right = d;
          this.lightingModel.keySunlight.shadow.camera.top = d;
          this.lightingModel.keySunlight.shadow.camera.bottom = -d;
          this.lightingModel.keySunlight.shadow.camera.far = 20.0;
          this.lightingModel.keySunlight.shadow.bias = -0.0003;
          this.lightingModel.keySunlight.shadow.normalBias = 0.02;
          this.lightingModel.keySunlight.shadow.radius = 1.6;
          if (typeof this.lightingModel.keySunlight.shadow.camera.updateProjectionMatrix === 'function') {
            this.lightingModel.keySunlight.shadow.camera.updateProjectionMatrix();
          }
        }

        // Studio Rear Light & Fill illuminating avatar back for crystal-clear mirror reflections
        const studioRearLight = new THREE.DirectionalLight(0xFFF2E0, 1.15);
        studioRearLight.name = 'Studio_RearLight';
        studioRearLight.position.set(1.15, 3.20, -2.85);
        studioRearLight.target.position.set(0, 1.10, 0);
        this.scene.add(studioRearLight);
        this.scene.add(studioRearLight.target);
        this.studioRearLight = studioRearLight;

        const studioRearFill = new THREE.DirectionalLight(0xEDE2D5, 0.65);
        studioRearFill.name = 'Studio_RearFill';
        studioRearFill.position.set(-1.10, 2.80, -2.60);
        studioRearFill.target.position.set(0, 1.05, 0);
        this.scene.add(studioRearFill);
        this.scene.add(studioRearFill.target);
        this.studioRearFill = studioRearFill;

        // Front-facing avatar light situated directly at the mirror plane to ensure vibrant clothing reflection
        const mirrorAvatarLight = new THREE.DirectionalLight(0xFFF4E6, 0.95);
        mirrorAvatarLight.name = 'Studio_MirrorAvatarLight';
        mirrorAvatarLight.position.set(1.15, 1.65, -2.75);
        mirrorAvatarLight.target.position.set(0, 1.15, 0);
        this.scene.add(mirrorAvatarLight);
        this.scene.add(mirrorAvatarLight.target);
        this.mirrorAvatarLight = mirrorAvatarLight;

        return;
      }

      // Warm, serene ambient illumination (calibrated to provide clear chiaroscuro and depth)
      const ambientLight = new THREE.AmbientLight(0xEAD8C2, 0.58);
      this.scene.add(ambientLight);

      // Primary Key Sunlight (Diagonal morning sunlight streaming from upper right)
      const keySunlight = new THREE.DirectionalLight(0xFFEED4, 0.88);
      keySunlight.position.set(2.8, 4.8, 3.0);
      keySunlight.castShadow = true;
      const shadowRes = 1024;
      keySunlight.shadow.mapSize.width = shadowRes;
      keySunlight.shadow.mapSize.height = shadowRes;
      keySunlight.shadow.camera.near = 0.5;
      keySunlight.shadow.camera.far = 20.0;
      keySunlight.shadow.bias = -0.0003;
      keySunlight.shadow.normalBias = 0.02;
      keySunlight.shadow.radius = 1.6;
      const d = 5.5; // Wide frustum bounds covering stage, wardrobe, and floor without cutoff
      keySunlight.shadow.camera.left = -d;
      keySunlight.shadow.camera.right = d;
      keySunlight.shadow.camera.top = d;
      keySunlight.shadow.camera.bottom = -d;
      this.scene.add(keySunlight);

      // Soft Fill Light from left to soften shadows on wardrobe and body
      const fillLight = new THREE.DirectionalLight(0xE8D5C0, 0.22);
      fillLight.position.set(-2.6, 2.8, 1.6);
      this.scene.add(fillLight);

      // Warm Golden Rim Light for hair and shoulder separation from background
      const rimLight = new THREE.DirectionalLight(0xF5D6A8, 0.65);
      rimLight.position.set(0, 3.6, -2.4);
      this.scene.add(rimLight);

      // Soft Warm Interior Fill for Wardrobe (Toned down so oak wood does not blow out)
      const wardrobeSpot = new THREE.SpotLight(0xFFF2DE, 0.30, 5.6, Math.PI / 4, 0.45, 1.2);
      wardrobeSpot.position.set(-1.65, 3.4, -2.10);
      wardrobeSpot.target.position.set(-1.65, 1.22, -3.50);
      this.scene.add(wardrobeSpot);
      this.scene.add(wardrobeSpot.target);

      const vanitySpot = new THREE.SpotLight(0xFFF2DE, 0.38, 5.6, Math.PI / 4, 0.45, 1.2);
      vanitySpot.position.set(1.15, 3.5, -2.00);
      vanitySpot.target.position.set(1.15, 1.20, -2.85);
      this.scene.add(vanitySpot);
      this.scene.add(vanitySpot.target);

      // Studio Rear Light & Fill illuminating avatar back for crystal-clear mirror reflections
      const studioRearLight = new THREE.DirectionalLight(0xFFF2E0, 1.15);
      studioRearLight.name = 'Studio_RearLight';
      studioRearLight.position.set(1.15, 3.20, -2.85);
      studioRearLight.target.position.set(0, 1.10, 0);
      this.scene.add(studioRearLight);
      this.scene.add(studioRearLight.target);
      this.studioRearLight = studioRearLight;

      const studioRearFill = new THREE.DirectionalLight(0xEDE2D5, 0.65);
      studioRearFill.name = 'Studio_RearFill';
      studioRearFill.position.set(-1.10, 2.80, -2.60);
      studioRearFill.target.position.set(0, 1.05, 0);
      this.scene.add(studioRearFill);
      this.scene.add(studioRearFill.target);
      this.studioRearFill = studioRearFill;

      // Front-facing avatar light situated directly at the mirror plane to ensure vibrant clothing reflection
      const mirrorAvatarLight = new THREE.DirectionalLight(0xFFF4E6, 0.95);
      mirrorAvatarLight.name = 'Studio_MirrorAvatarLight';
      mirrorAvatarLight.position.set(1.15, 1.65, -2.75);
      mirrorAvatarLight.target.position.set(0, 1.15, 0);
      this.scene.add(mirrorAvatarLight);
      this.scene.add(mirrorAvatarLight.target);
      this.mirrorAvatarLight = mirrorAvatarLight;
    }

    /**
     * Architecture: Warm Cream Walls, Cream Polished Marble Floor,
     * Overhead Studio Softbox, Window Mullion Shadows, and Foreground Framing Foliage
     */
    buildRoomArchitecture() {
      // Delegate to modular 3D Studio Theme & Environment submodule if available
      if (typeof window !== 'undefined' && window.WoobiTheme && typeof window.WoobiTheme.createStudioTheme === 'function') {
        const themePreset = (window.WoobiTheme.THEME_PRESETS && window.WoobiTheme.THEME_PRESETS['luxury-cream'])
          ? 'luxury-cream'
          : 'luxury-cream';
        this.themeModel = window.WoobiTheme.createStudioTheme(this.scene, this.textures, themePreset, THREE);
        return;
      }

      // 1. European Oak Herringbone Parquet Floor with Tactile Relief
      const floorGeo = new THREE.PlaneGeometry(28, 28);
      const floorMat = new THREE.MeshStandardMaterial({
        map: this.textures.herringboneFloor || this.textures.champagneStone || null,
        bumpMap: this.textures.herringboneBump || this.textures.stoneBump || null,
        bumpScale: this.textures.herringboneFloor ? 0.005 : 0.003,
        roughness: 0.58,
        metalness: 0.02,
        color: this.textures.herringboneFloor ? 0xFFFFFF : 0xC49B67
      });
      this.fallbackFloorMat = floorMat;
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.001;
      floor.receiveShadow = true;
      floor.renderOrder = -1;
      floorMat.polygonOffset = true;
      floorMat.polygonOffsetFactor = 1;
      floorMat.polygonOffsetUnits = 1;
      this.scene.add(floor);

      // 2. Architectural Wall Material (Smooth Parisian Atelier Plaster)
      this.fallbackWallMat = new THREE.MeshStandardMaterial({
        map: this.textures.sandPlaster || null,
        bumpMap: this.textures.wallBump || this.textures.stoneBump || null,
        bumpScale: 0.0020,
        color: 0xF7F2EA, // Smooth warm cream plaster
        roughness: 0.88,
        metalness: 0.01,
        side: THREE.BackSide
      });
      const wallMat = this.fallbackWallMat;
      const wallGeo = new THREE.CylinderGeometry(12.0, 12.0, 8.0, isMobileDevice ? 24 : 48, 1, true, -Math.PI * 0.45, Math.PI * 0.9);
      const backWall = new THREE.Mesh(wallGeo, wallMat);
      backWall.position.set(0, 4.0, 7.0);
      backWall.rotation.y = Math.PI; // Orient curved wall behind avatar towards negative Z
      backWall.receiveShadow = false; // Prevents directional shadow frustum from cutting off horizontally across the curved back wall
      this.scene.add(backWall);

      // Opposing Front Architectural Wall (Completes 360° Room Enclosure for Mirror Reflections)
      const frontWallGeo = new THREE.CylinderGeometry(12.0, 12.0, 8.0, isMobileDevice ? 24 : 48, 1, true, -Math.PI * 0.55, Math.PI * 1.1);
      const frontWall = new THREE.Mesh(frontWallGeo, wallMat);
      frontWall.position.set(0, 4.0, 7.0);
      frontWall.receiveShadow = false;
      this.scene.add(frontWall);

      // Architectural Studio Ceiling
      const ceilingGeo = new THREE.CircleGeometry(12.0, isMobileDevice ? 24 : 48);
      const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xF5EFEB, roughness: 0.96, side: THREE.BackSide });
      const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.set(0, 8.0, 7.0);
      this.scene.add(ceiling);

      // Architectural Baseboard Skirting
      const baseboardGeo = new THREE.CylinderGeometry(11.96, 11.96, 0.22, isMobileDevice ? 32 : 64, 1, true);
      const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x362518, roughness: 0.5, side: THREE.BackSide });
      const baseboard = new THREE.Mesh(baseboardGeo, baseboardMat);
      baseboard.position.set(0, 0.11, 7.0);
      this.scene.add(baseboard);

      // 3. Diagonal Window Mullion Sunlight Shadow Projected on Wall/Floor
      const windowShadowGroup = new THREE.Group();
      windowShadowGroup.position.set(1.4, 2.1, -1.8);
      windowShadowGroup.rotation.set(-0.25, 0.45, -0.2);
      windowShadowGroup.visible = false; // Hidden to remove window glare projection from wall and mirror

      const shadowBarMat = new THREE.MeshBasicMaterial({
        color: 0x3D2B1E, // Deep espresso contrast accent (#3D2B1E)
        transparent: true,
        opacity: 0.10
      });
      // Window frame panes
      for (let w = 0; w < 4; w++) {
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.58), shadowBarMat);
        pane.position.set((w % 2 === 0 ? -0.22 : 0.22), (w < 2 ? 0.32 : -0.32), 0);
        windowShadowGroup.add(pane);
      }
      this.scene.add(windowShadowGroup);

      // 4. Overhead Studio Softbox Light Fixture on Arm (Top Left matching reference)
      const studioLightGroup = new THREE.Group();
      studioLightGroup.position.set(-2.15, 2.95, 1.10);
      studioLightGroup.rotation.set(0.38, 0.46, -0.24);

      const softboxHousing = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.48, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x1A1816, roughness: 0.55 })
      );
      studioLightGroup.add(softboxHousing);

      const diffuser = new THREE.Mesh(
        new THREE.PlaneGeometry(0.31, 0.45),
        new THREE.MeshBasicMaterial({ color: 0xFFFDF8 })
      );
      diffuser.position.set(0, 0, 0.112);
      studioLightGroup.add(diffuser);

      const softboxGlow = new THREE.PointLight(0xFFF9EE, 0.90, 3.8);
      softboxGlow.position.set(0, 0, 0.36);
      studioLightGroup.add(softboxGlow);
      if (!isMobileDevice) {
        const softboxGlow = new THREE.PointLight(0xFFF9EE, 0.90, 3.8);
        softboxGlow.position.set(0, 0, 0.36);
        studioLightGroup.add(softboxGlow);
      }

      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.38, 12),
        new THREE.MeshStandardMaterial({ color: 0x2A2724, metalness: 0.6, roughness: 0.4 })
      );
      arm.rotation.x = Math.PI / 2;
      arm.position.set(0, 0.12, -0.24);
      studioLightGroup.add(arm);

      this.scene.add(studioLightGroup);

      // 5. Cinematic Foreground Framing Foliage (Bottom Left Camera View)
      // Hidden to eliminate dark strip artifacts on floor when zooming out fully
      const fgFoliageGroup = new THREE.Group();
      fgFoliageGroup.position.set(-1.85, 0.15, 2.40);
      fgFoliageGroup.visible = false;

      const fgLeafMat = new THREE.MeshStandardMaterial({
        color: 0x2A4526,
        roughness: 0.48,
        metalness: 0.05
      });
      for (let l = 0; l < 4; l++) {
        const fgLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), fgLeafMat);
        fgLeaf.scale.set(1.6, 0.18, 0.85);
        fgLeaf.rotation.set(-0.3 + l * 0.2, 0.5 + l * 0.3, -0.4);
        fgLeaf.position.set(l * 0.08, l * 0.12, -l * 0.06);
        fgLeaf.visible = false;
        fgFoliageGroup.add(fgLeaf);
      }
      this.scene.add(fgFoliageGroup);

      // Freeze static architectural elements to eliminate per-frame scene graph traversal overhead
      [floor, backWall, frontWall, ceiling, baseboard, windowShadowGroup, studioLightGroup, fgFoliageGroup].forEach(o => this.freezeStaticObject(o));
    }

    /**
     * Freezes transformation matrices on immutable scene objects to bypass recursive Three.js recalculations
     */
    freezeStaticObject(obj) {
      if (!obj) return;
      obj.matrixAutoUpdate = false;
      if (typeof obj.updateMatrix === 'function') obj.updateMatrix();
      if (typeof obj.traverse === 'function') {
        obj.traverse((child) => {
          child.matrixAutoUpdate = false;
          if (typeof child.updateMatrix === 'function') child.updateMatrix();
        });
      }
    }

    /**
     * Circular Woven Bouclé Wool Rug directly beneath Avatar
     * Powered by extracted Stage module: modules/3d-studio/stage/StageModel.js
     */
    buildWovenRug() {
      if (typeof window !== 'undefined' && window.WoobiStage && typeof window.WoobiStage.createStage === 'function') {
        this.stageModel = window.WoobiStage.createStage(this.scene, this.textures, THREE);
        this.stageGroup = this.stageModel.group;
        this.freezeStaticObject(this.stageGroup);
        return;
      }

      // Procedural fallback if module has not loaded
      const rugGroup = new THREE.Group();
      rugGroup.position.set(0, 0, 0);
      rugGroup.scale.set(0.88, 1.0, 0.88);

      // 1. Deep ground contact shadow disc
      const shadowGeo = new THREE.CircleGeometry(1.65, isMobileDevice ? 32 : 64);
      const shadowMat = new THREE.MeshBasicMaterial({ color: 0x22180F, transparent: true, opacity: 0.30 });
      const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.001;
      shadowDisc.renderOrder = 1;
      rugGroup.add(shadowDisc);

      // 1.5. Large Plush White Shaggy Bouclé Circular Rug (Ground level beneath dais)
      const shagGeo = new THREE.CylinderGeometry(1.50, 1.515, 0.012, isMobileDevice ? 32 : 64);
      const shagMat = new THREE.MeshStandardMaterial({
        map: this.textures.shagRug || null,
        bumpMap: this.textures.shagRugBump || this.textures.stoneBump || null,
        bumpScale: 0.018,
        roughness: 0.94,
        metalness: 0.0,
        color: 0xF7F3EC,
        transparent: false
      });
      const shagRug = new THREE.Mesh(shagGeo, shagMat);
      shagRug.position.y = 0.006;
      shagRug.receiveShadow = true;
      rugGroup.add(shagRug);
      this.fallbackShagMesh = shagRug;

      const rugRadius = 0.95;
      const rugThickness = 0.080;
      const rugGeo = new THREE.CylinderGeometry(rugRadius, rugRadius + 0.012, rugThickness, isMobileDevice ? 32 : 64);
      const rugMat = new THREE.MeshStandardMaterial({
        map: this.textures.champagneStone || this.textures.wovenRug,
        bumpMap: this.textures.stoneBump || null,
        bumpScale: 0.012,
        roughness: 0.70,
        metalness: 0.02,
        color: 0xD2BEA0
      });

      // Complete concentric architectural base circle beneath dais
      const baseCircle = new THREE.Mesh(
        new THREE.CylinderGeometry(1.12, 1.132, 0.008, isMobileDevice ? 32 : 64),
        rugMat
      );
      baseCircle.position.set(0, 0.003, 0);
      baseCircle.renderOrder = 2;
      baseCircle.receiveShadow = true;
      rugGroup.add(baseCircle);
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.y = rugThickness / 2;
      rug.receiveShadow = true;
      rug.castShadow = true;
      rugGroup.add(rug);

      const trimGeo = new THREE.TorusGeometry(rugRadius + 0.004, 0.012, isMobileDevice ? 8 : 16, isMobileDevice ? 32 : 64);
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xCBB18D, roughness: 0.78 });
      const rimTrim = new THREE.Mesh(trimGeo, trimMat);
      rimTrim.rotation.x = Math.PI / 2;
      rimTrim.position.y = rugThickness;
      rugGroup.add(rimTrim);

      this.scene.add(rugGroup);
      this.stageGroup = rugGroup;
      this.freezeStaticObject(rugGroup);
    }

    /**
     * LEFT-SIDE LUXURY BUILT-IN NATURAL OAK WARDROBE
     * Powered by extracted Wardrobe module: modules/3d-studio/wardrobe/WardrobeModel.js
     */
    buildWardrobeFurniture() {
      const wardrobeGroup = new THREE.Group();
      wardrobeGroup.name = 'woobi_wardrobe_root';
      // Positioned to the left of the screen / left of mannequin with angled perspective
      wardrobeGroup.position.set(-1.30, 0, -2.85);
      wardrobeGroup.rotation.y = 0.28;
      this.wardrobeGroup = wardrobeGroup;

      const height = 3.65;

      // Raycastable Bounding Box for Touch & Click Interaction (sized for grand boutique wardrobe)
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(2.60, height, 1.10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.set(0, height / 2, 0);
      hitBox.userData = { interactiveType: 'wardrobe', name: 'Beige Boutique Wardrobe' };
      wardrobeGroup.add(hitBox);
      this.interactiveObjects.push(hitBox);

      // Model interface for studio interaction handlers
      this.wardrobeModel = {
        group: wardrobeGroup,
        doorsOpen: false,
        openDoors: () => { this.wardrobeModel.doorsOpen = true; },
        closeDoors: () => { this.wardrobeModel.doorsOpen = false; }
      };

      // 1. Prepare Raycastable Bounding Box & Interactive wardrobe structure (authentically powered by 3D GLB model)
      const WardrobeClass = (typeof Wardrobe3D !== 'undefined') ? Wardrobe3D : (typeof window !== 'undefined' ? window.Wardrobe3D : null);
      if (WardrobeClass) {
        try {
          const wardrobeInstance = new WardrobeClass({ enableLights: !isMobileDevice, width: 2.60, height: 3.65, depth: 0.80 });
          this.wardrobeInstance = wardrobeInstance;
          if (wardrobeInstance.group) {
            wardrobeInstance.group.visible = true; // Instant appearance: no 2-3s void while GLB decodes
            wardrobeGroup.add(wardrobeInstance.group);
          }
        } catch (e) {
          console.warn('Wardrobe setup warning:', e);
        }
      }

      // 2. Load PR #42 Authentic 3D Wardrobe GLB with Draco Compression & Beige Aesthetic
      if (typeof THREE.GLTFLoader !== 'undefined') {
        const gltfLoader = new THREE.GLTFLoader();

        // Configure DRACOLoader for compressed GLB geometry
        const DracoClass = THREE.DRACOLoader || (typeof window !== 'undefined' ? (window.THREE?.DRACOLoader || window.DRACOLoader) : null);
        if (DracoClass) {
          try {
            const draco = new DracoClass();
            draco.setDecoderPath('libs/draco/gltf/');
            if (typeof draco.preload === 'function') draco.preload();
            gltfLoader.setDRACOLoader(draco);
          } catch (e) {
            console.warn('[Studio3D] DRACOLoader setup error:', e);
          }
        }

        // Configure MeshoptDecoder if available
        const Meshopt = (typeof MeshoptDecoder !== 'undefined') ? MeshoptDecoder : (typeof window !== 'undefined' ? window.MeshoptDecoder : null);
        if (Meshopt && typeof gltfLoader.setMeshoptDecoder === 'function') {
          gltfLoader.setMeshoptDecoder(Meshopt);
        }

        const wardrobePaths = [
          'wardrobe.glb',
          'wardrobe-revised-compressed.glb',
          '3D- Wardrobe by Astra/wardrobe.glb'
        ];

        const onWardrobeLoad = (gltf) => {
          const model = gltf.scene;

          // Orient front opening towards room interior (+Z in Three.js coordinates)
          model.rotation.y = -Math.PI / 2;

          // Scale uniformly preserving original proportions to grand 3.65m height
          const targetHeight = 3.65;
          let scaleFactor = 3.70;
          try {
            if (THREE.Box3) {
              const bbox = new THREE.Box3().setFromObject(model);
              const rawHeight = bbox.max.y - bbox.min.y;
              if (rawHeight > 0.05) {
                scaleFactor = targetHeight / rawHeight;
              }
            }
          } catch (e) { }
          model.scale.set(scaleFactor, scaleFactor, scaleFactor);

          // Align base flush on floor
          try {
            if (THREE.Box3) {
              const scaledBbox = new THREE.Box3().setFromObject(model);
              model.position.set(0, -scaledBbox.min.y, 0);
            } else {
              model.position.set(0, 1.80, 0);
            }
          } catch (e) {
            model.position.set(0, 1.80, 0);
          }

          // Apply PR #42 authentic Beige aesthetic styling & internal warm shelf lights
          if (typeof AstraWardrobeStyling !== 'undefined') {
            AstraWardrobeStyling.applyMaterials(model);
          } else if (typeof window !== 'undefined' && window.AstraWardrobeStyling) {
            window.AstraWardrobeStyling.applyMaterials(model);
          }

          // Transition from placeholder to authentic 3D GLB model
          if (this.wardrobeInstance && this.wardrobeInstance.group) {
            wardrobeGroup.remove(this.wardrobeInstance.group);
            this.wardrobeInstance = null;
          }

          // Smoothly retire procedural placeholder when authentic GLB arrives
          if (this.wardrobeInstance && this.wardrobeInstance.group) {
            this.wardrobeInstance.group.visible = false;
            if (wardrobeGroup.children.includes(this.wardrobeInstance.group)) {
              wardrobeGroup.remove(this.wardrobeInstance.group);
            }
          }
          wardrobeGroup.add(model);
          this.wardrobeGLB = model;
          this._markReady('wardrobe');
          console.log('Studio3D: PR #42 3D Wardrobe successfully loaded with Draco & Beige Aesthetic.');
        };

        const tryLoadNext = (idx) => {
          if (idx >= wardrobePaths.length) {
            this._markReady('wardrobe');
            return;
          }
          gltfLoader.load(
            wardrobePaths[idx],
            onWardrobeLoad,
            undefined,
            () => tryLoadNext(idx + 1)
          );
        };

        tryLoadNext(0);
      }

      this.scene.add(wardrobeGroup);
      return wardrobeGroup;
    }

    /**
     * RIGHT-SIDE DRESSING VANITY & ARCHED MIRROR
     * Rebuilt with rich details matching Target Reference:
     * Large arched mirror with continuous glowing 360° warm LED rim,
     * white Calacatta marble console with golden brass legs,
     * glass perfume bottles, makeup brushes, skincare containers,
     * baby's breath floral arrangement, and round cream bouclé stool with brass rim
     */
    getBoutiqueMirrorMaterial(THREE) {
      if (!this._cachedBoutiqueMirrorMaterial) {
        let mirrorTex = null;
        try {
          if (typeof document !== 'undefined') {
            const canvas = document.createElement('canvas');
            canvas.width = 512;
            canvas.height = 1024;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              // 1. Parisian Champagne Silvered Studio Gradient
              const grad = ctx.createLinearGradient(0, 0, 512, 1024);
              grad.addColorStop(0.0, '#FFFFFF');
              grad.addColorStop(0.12, '#FBF7F0');
              grad.addColorStop(0.35, '#EFE6D9');
              grad.addColorStop(0.65, '#E5D8C6');
              grad.addColorStop(1.0, '#D9C8B2');
              ctx.fillStyle = grad;
              ctx.fillRect(0, 0, 512, 1024);

              // 2. Diffused Warm Studio Ambient Glow (Warm 3000K spotlight wash)
              const spotGrad = ctx.createRadialGradient(256, 360, 15, 256, 360, 240);
              spotGrad.addColorStop(0.0, 'rgba(255, 252, 242, 0.75)');
              spotGrad.addColorStop(0.45, 'rgba(250, 240, 222, 0.40)');
              spotGrad.addColorStop(1.0, 'rgba(240, 230, 210, 0.0)');
              ctx.fillStyle = spotGrad;
              ctx.fillRect(0, 0, 512, 1024);

              // 3. Subtle Room Depth / Stage Floor Reflection Vignette
              const roomGrad = ctx.createLinearGradient(0, 480, 0, 1024);
              roomGrad.addColorStop(0.0, 'rgba(225, 210, 195, 0.0)');
              roomGrad.addColorStop(1.0, 'rgba(195, 178, 160, 0.35)');
              ctx.fillStyle = roomGrad;
              ctx.fillRect(0, 480, 512, 544);

              // 4. Elegant High-End Beveled Edge Shimmer
              const edgeGrad = ctx.createLinearGradient(0, 0, 512, 0);
              edgeGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.55)');
              edgeGrad.addColorStop(0.06, 'rgba(255, 255, 255, 0.0)');
              edgeGrad.addColorStop(0.94, 'rgba(255, 255, 255, 0.0)');
              edgeGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.35)');
              ctx.fillStyle = edgeGrad;
              ctx.fillRect(0, 0, 512, 1024);

              mirrorTex = new THREE.CanvasTexture(canvas);
              mirrorTex.generateMipmaps = true;
              mirrorTex.minFilter = THREE.LinearMipmapLinearFilter;
            }
          }
        } catch (e) { }

        if (mirrorTex) {
          this._cachedBoutiqueMirrorMaterial = new THREE.MeshBasicMaterial({
            map: mirrorTex,
            toneMapped: false
          });
        } else {
          this._cachedBoutiqueMirrorMaterial = new THREE.MeshStandardMaterial({
            color: 0xFAF4EB,
            emissive: 0xEDE2D2,
            emissiveIntensity: 0.55,
            roughness: 0.18,
            metalness: 0.08
          });
        }
      }
      return this._cachedBoutiqueMirrorMaterial;
    }

    /**
     * DRESSING VANITY & ILLUMINATED GROOMING MIRROR
     * Powered by extracted Mirror & Vanity module: modules/3d-studio/mirror-vanity/VanityModel.js
     */
    buildDressingVanity() {
      if (typeof window !== 'undefined' && window.WoobiVanity && typeof window.WoobiVanity.createVanity === 'function') {
        this.vanityModel = window.WoobiVanity.createVanity(this.scene, this.textures, THREE, {
          position: { x: 1.15, y: 0, z: -2.85 },
          rotationY: -0.28,
          preferProcedural: true
        });
        this.vanityGroup = this.vanityModel.group;
        this.mirrorGlassMesh = this.vanityModel.mirrorGlassMesh;
        if (Array.isArray(this.vanityModel.interactiveObjects)) {
          this.vanityModel.interactiveObjects.forEach(obj => this.interactiveObjects.push(obj));
        }
        return;
      }

      const vanityGroup = new THREE.Group();
      vanityGroup.name = 'woobi_vanity_root';
      vanityGroup.position.set(1.15, 0, -2.85);
      vanityGroup.rotation.y = -0.28; // Angled gracefully towards stage
      this.vanityGroup = vanityGroup;

      // Continuous 3000K warm halo radiance radiating from the arched grooming mirror
      const vanityHaloLight = new THREE.PointLight(0xFFE2B8, 2.0, 4.0);
      vanityHaloLight.position.set(0, 1.45, 0.28);
      vanityGroup.add(vanityHaloLight);

      if (!isMobileDevice) {
        // Angled warm boutique spotlight washing over the Calacatta marble table and cosmetics
        const vanityTableSpot = new THREE.SpotLight(0xFFF2DC, 1.8, 3.5, Math.PI / 4, 0.45, 1.0);
        vanityTableSpot.position.set(0, 2.15, 0.45);
        vanityTableSpot.target.position.set(0, 0.82, 0);
        vanityGroup.add(vanityTableSpot);
        vanityGroup.add(vanityTableSpot.target);
      }

      const brassMat = new THREE.MeshStandardMaterial({
        color: COLOR_PALETTE.warmBrass || 0xD8BD8A,
        metalness: 0.88,
        roughness: 0.22
      });

      // 1. Italian Calacatta Gold Polished Marble Tabletop with Bullnose Lip & Cashmere Apron
      const tableHeight = 0.82;
      const tableWidth = 1.15;
      const tableDepth = 0.46;

      const marbleMat = new THREE.MeshStandardMaterial({
        map: this.textures.calacatta || this.textures.champagneStone || null,
        bumpMap: this.textures.stoneBump || null,
        bumpScale: 0.003,
        roughness: 0.18,
        metalness: 0.04,
        color: 0xFAF7F2
      });
      const topSlab = new THREE.Mesh(new THREE.BoxGeometry(tableWidth, 0.065, tableDepth), marbleMat);
      topSlab.position.set(0, tableHeight, 0);
      topSlab.castShadow = true;
      topSlab.receiveShadow = true;
      vanityGroup.add(topSlab);

      // Bevelled Marble Bullnose Lip
      const marbleLip = new THREE.Mesh(new THREE.BoxGeometry(tableWidth + 0.02, 0.014, tableDepth + 0.02), marbleMat);
      marbleLip.position.set(0, tableHeight + 0.025, 0);
      marbleLip.castShadow = true;
      vanityGroup.add(marbleLip);

      // Cashmere Cream Vanity Apron
      const apronMat = new THREE.MeshStandardMaterial({
        color: 0xEDE7DF,
        roughness: 0.38,
        metalness: 0.04
      });
      const apron = new THREE.Mesh(new THREE.BoxGeometry(tableWidth - 0.08, 0.048, tableDepth - 0.06), apronMat);
      apron.position.set(0, tableHeight - 0.040, 0);
      apron.castShadow = true;
      vanityGroup.add(apron);

      // Recessed Brushed Champagne Brass Reveal Groove
      const reveal = new THREE.Mesh(new THREE.BoxGeometry(tableWidth - 0.04, 0.008, tableDepth - 0.03), brassMat);
      reveal.position.set(0, tableHeight - 0.016, 0);
      vanityGroup.add(reveal);

      // Minimalist Champagne Brass Drawer Knobs
      const knobGeo = new THREE.SphereGeometry(0.010, 16, 16);
      [-0.24, 0.24].forEach(kx => {
        const knob = new THREE.Mesh(knobGeo, brassMat);
        knob.position.set(kx, tableHeight - 0.040, tableDepth / 2 - 0.022);
        vanityGroup.add(knob);
      });

      // Architectural Curved Pedestals (Sculptural Champagne Satin Brass Bases)
      const pedestalX = [-(tableWidth / 2 - 0.15), (tableWidth / 2 - 0.15)];
      const pillarHeight = tableHeight - 0.07;
      const pillarGeo = new THREE.CylinderGeometry(0.038, 0.038, pillarHeight, 32);
      const plinthGeo = new THREE.BoxGeometry(0.12, 0.024, tableDepth - 0.12);
      const archRailGeo = new THREE.TorusGeometry(0.11, 0.018, 16, 32, Math.PI);

      pedestalX.forEach(px => {
        const frontPillar = new THREE.Mesh(pillarGeo, brassMat);
        frontPillar.position.set(px, pillarHeight / 2 + 0.012, tableDepth / 2 - 0.11);
        frontPillar.castShadow = true;
        vanityGroup.add(frontPillar);

        const rearPillar = new THREE.Mesh(pillarGeo, brassMat);
        rearPillar.position.set(px, pillarHeight / 2 + 0.012, -tableDepth / 2 + 0.11);
        rearPillar.castShadow = true;
        vanityGroup.add(rearPillar);

        const archRail = new THREE.Mesh(archRailGeo, brassMat);
        archRail.rotation.y = Math.PI / 2;
        archRail.position.set(px, pillarHeight - 0.04, 0);
        vanityGroup.add(archRail);

        const plinth = new THREE.Mesh(plinthGeo, brassMat);
        plinth.position.set(px, 0.012, 0);
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        vanityGroup.add(plinth);
      });

      // 2. GRAND ARCHITECTURAL FRENCH ATELIER GROOMING MIRROR
      const mirrorGroup = new THREE.Group();
      mirrorGroup.position.set(0, tableHeight + 0.032, -tableDepth / 2 + 0.045);

      const archR = 0.44;
      const straightH = 1.05; // Grand increased mirror height per user request

      // A. Single Unified Seamless Arched Mirror Glass Surface
      let mirrorGlassGeo;
      if (THREE && typeof THREE.ShapeGeometry !== 'undefined' && typeof THREE.Shape !== 'undefined') {
        const shape = new THREE.Shape();
        shape.moveTo(-archR, 0);
        shape.lineTo(archR, 0);
        shape.lineTo(archR, straightH);
        shape.absarc(0, straightH, archR, 0, Math.PI, false);
        shape.lineTo(-archR, 0);
        mirrorGlassGeo = new THREE.ShapeGeometry(shape, 64);

        if (THREE.BufferAttribute && mirrorGlassGeo.attributes && mirrorGlassGeo.attributes.position) {
          const pos = mirrorGlassGeo.attributes.position;
          const uvs = new Float32Array(pos.count * 2);
          const spanX = archR * 2;
          const spanY = straightH + archR;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            uvs[i * 2] = 1.0 - ((x + archR) / spanX); // Optical horizontal mirror reflection flip
            uvs[i * 2 + 1] = y / spanY;
          }
          mirrorGlassGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        }
      } else {
        mirrorGlassGeo = new THREE.CircleGeometry(archR, 64);
      }

      const mirrorMat = this.getBoutiqueMirrorMaterial(THREE);
      this.mirrorGlassMesh = new THREE.Mesh(mirrorGlassGeo, mirrorMat);
      this.mirrorGlassMesh.position.set(0, 0, 0.002);
      this.mirrorGlassMesh.userData = { forcePlanarUV: true };
      mirrorGroup.add(this.mirrorGlassMesh);

      // B. Architectural French Atelier Sculpted Champagne Brass Mirror Frame
      const polishedGoldMat = new THREE.MeshStandardMaterial({
        color: 0xE2C48E, // High-specular Parisian brushed gold
        metalness: 0.92,
        roughness: 0.14
      });

      const frameOuterR = archR + 0.034; // Generous 34mm luxurious rim face
      const frameDepth = 0.038; // 38mm deep architectural casing

      if (THREE && typeof THREE.ExtrudeGeometry !== 'undefined' && typeof THREE.Shape !== 'undefined') {
        // 1. Seamless Monolithic Primary Beveled Frame Chassis
        const frameShape = new THREE.Shape();
        frameShape.moveTo(-frameOuterR, 0);
        frameShape.lineTo(frameOuterR, 0);
        frameShape.lineTo(frameOuterR, straightH);
        frameShape.absarc(0, straightH, frameOuterR, 0, Math.PI, false);
        frameShape.lineTo(-frameOuterR, 0);

        const frameHole = new THREE.Path();
        frameHole.moveTo(-archR, 0);
        frameHole.lineTo(archR, 0);
        frameHole.lineTo(archR, straightH);
        frameHole.absarc(0, straightH, archR, 0, Math.PI, false);
        frameHole.lineTo(-archR, 0);
        frameShape.holes.push(frameHole);

        const mainFrameGeo = new THREE.ExtrudeGeometry(frameShape, {
          depth: frameDepth,
          bevelEnabled: true,
          bevelSegments: 4,
          steps: 1,
          bevelSize: 0.007,
          bevelThickness: 0.007
        });
        const mainFrame = new THREE.Mesh(mainFrameGeo, brassMat);
        mainFrame.position.set(0, 0, -frameDepth / 2);
        mainFrame.castShadow = true;
        mirrorGroup.add(mainFrame);

        // 2. Secondary Jewelers Stepped Bezel (Inner Specular Brass Step)
        const bezelOuterR = archR + 0.010;
        const bezelShape = new THREE.Shape();
        bezelShape.moveTo(-bezelOuterR, 0);
        bezelShape.lineTo(bezelOuterR, 0);
        bezelShape.lineTo(bezelOuterR, straightH);
        bezelShape.absarc(0, straightH, bezelOuterR, 0, Math.PI, false);
        bezelShape.lineTo(-bezelOuterR, 0);

        const bezelHole = new THREE.Path();
        bezelHole.moveTo(-archR, 0);
        bezelHole.lineTo(archR, 0);
        bezelHole.lineTo(archR, straightH);
        bezelHole.absarc(0, straightH, archR, 0, Math.PI, false);
        bezelHole.lineTo(-archR, 0);
        bezelShape.holes.push(bezelHole);

        const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
          depth: 0.014,
          bevelEnabled: true,
          bevelSegments: 2,
          bevelSize: 0.002,
          bevelThickness: 0.002
        });
        const bezelMesh = new THREE.Mesh(bezelGeo, polishedGoldMat);
        bezelMesh.position.set(0, 0, 0.004);
        mirrorGroup.add(bezelMesh);
      } else {
        const frameArc = new THREE.Mesh(new THREE.TorusGeometry(frameOuterR - 0.012, 0.016, 16, 64, Math.PI), brassMat);
        frameArc.position.set(0, straightH, 0);
        mirrorGroup.add(frameArc);

        [-archR - 0.018, archR + 0.018].forEach(fx => {
          const sideFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, straightH, 16), brassMat);
          sideFrame.position.set(fx, straightH / 2, 0);
          mirrorGroup.add(sideFrame);
        });

        const frameBottom = new THREE.Mesh(new THREE.BoxGeometry((frameOuterR + 0.02) * 2, 0.024, 0.042), brassMat);
        frameBottom.position.set(0, 0.012, 0);
        mirrorGroup.add(frameBottom);
      }

      // 3. Grounding Base Threshold Rail (Flush on Calacatta Marble Console)
      const baseRail = new THREE.Mesh(new THREE.BoxGeometry((frameOuterR + 0.022) * 2, 0.022, frameDepth + 0.018), brassMat);
      baseRail.position.set(0, 0.011, 0.004);
      baseRail.castShadow = true;
      mirrorGroup.add(baseRail);

      // 4. Parisian Architectural Apex Crown Crest (Exterior Frame Ornament - Strictly Above Arch, Never on Glass)
      const crestGroup = new THREE.Group();
      crestGroup.position.set(0, straightH + frameOuterR + 0.004, 0.006);

      const crestPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.020, 0.026), brassMat);
      crestPedestal.castShadow = true;
      crestGroup.add(crestPedestal);

      [-0.046, 0.046].forEach((cx, idx) => {
        const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 12, 24, Math.PI * 0.9), polishedGoldMat);
        scroll.position.set(cx, 0.012, 0);
        scroll.rotation.z = idx === 0 ? Math.PI / 4 : -Math.PI / 4;
        crestGroup.add(scroll);
      });

      const finialCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.014, 0.008, 16), polishedGoldMat);
      finialCollar.position.set(0, 0.014, 0);
      crestGroup.add(finialCollar);

      const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.018, 20, 20), polishedGoldMat);
      finialOrb.position.set(0, 0.034, 0);
      crestGroup.add(finialOrb);

      const finialSpireGeo = (typeof THREE.ConeGeometry !== 'undefined')
        ? new THREE.ConeGeometry(0.008, 0.022, 16)
        : new THREE.CylinderGeometry(0.002, 0.008, 0.022, 16);
      const finialSpire = new THREE.Mesh(finialSpireGeo, polishedGoldMat);
      finialSpire.position.set(0, 0.056, 0);
      crestGroup.add(finialSpire);

      mirrorGroup.add(crestGroup);

      // C. Continuous Warm 3000K LED Radiance Halo Ring (Recessed Behind Frame Perimeter)
      const ledGlowMat = new THREE.MeshBasicMaterial({ color: 0xFFECD4 });
      const haloArc = new THREE.Mesh(new THREE.TorusGeometry(frameOuterR + 0.002, 0.008, 16, 64, Math.PI), ledGlowMat);
      haloArc.position.set(0, straightH, -0.016);
      mirrorGroup.add(haloArc);

      [-frameOuterR - 0.002, frameOuterR + 0.002].forEach(hx => {
        const sideHalo = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, straightH, 16), ledGlowMat);
        sideHalo.position.set(hx, straightH / 2, -0.016);
        mirrorGroup.add(sideHalo);
      });

      // D. Clean, Unobstructed Grand Arched Mirror Surface per user request (no internal mullion grids, filigree or glass design)

      // F. Tabletop Solid Brass Pedestal Clamps with Knurled Thumbscrews
      const clampBaseGeo = new THREE.BoxGeometry(0.046, 0.042, 0.052);
      const clampScrewGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.018, 20);
      [-frameOuterR - 0.008, frameOuterR + 0.008].forEach(bx => {
        const bracket = new THREE.Mesh(clampBaseGeo, brassMat);
        bracket.position.set(bx, 0.021, 0.014);
        bracket.castShadow = true;
        mirrorGroup.add(bracket);

        const thumbscrew = new THREE.Mesh(clampScrewGeo, polishedGoldMat);
        thumbscrew.rotation.z = Math.PI / 2;
        thumbscrew.position.set(bx + (bx > 0 ? 0.022 : -0.022), 0.021, 0.014);
        mirrorGroup.add(thumbscrew);
      });

      // H. Protective Walnut Backing Panel
      const mirrorBackMat = new THREE.MeshStandardMaterial({ color: 0x2A241E, roughness: 0.6 });
      const backRect = new THREE.Mesh(new THREE.BoxGeometry(frameOuterR * 2 + 0.01, straightH, 0.014), mirrorBackMat);
      backRect.position.set(0, straightH / 2, -frameDepth / 2 - 0.004);
      mirrorGroup.add(backRect);

      const backArc = new THREE.Mesh(new THREE.CircleGeometry(frameOuterR + 0.005, 64, 0, Math.PI), mirrorBackMat);
      backArc.position.set(0, straightH, -frameDepth / 2 - 0.004);
      mirrorGroup.add(backArc);

      // I. Classic Parisian Horlogerie Wall Clock Mounted at Height Between Wardrobe and Mirror (Matching User Target)
      const clockGroup = this.buildClassicWallClock(brassMat, polishedGoldMat);
      clockGroup.position.set(0.35, 3.00, -2.95);
      clockGroup.rotation.set(0, 0, 0);
      this.scene.add(clockGroup);
      this.clockGroup = clockGroup;

      // Warm continuous radiance light from the mirror ring
      const mirrorGlowLight = new THREE.PointLight(0xFFE8BE, 1.4, 3.2);
      mirrorGlowLight.position.set(0, straightH * 0.75, 0.25);
      mirrorGroup.add(mirrorGlowLight);
      // Warm continuous radiance light from the mirror ring (Desktop/High-End)
      if (!isMobileDevice) {
        const mirrorGlowLight = new THREE.PointLight(0xFFE8BE, 1.4, 3.2);
        mirrorGlowLight.position.set(0, straightH * 0.75, 0.25);
        mirrorGroup.add(mirrorGlowLight);
      }

      vanityGroup.add(mirrorGroup);

      // 3. TABLETOP LUXURY COSMETICS & FLORAL ARRANGEMENT
      // Clear Glass Perfume Bottles with Gold & Black Atomizers
      const perfumeGroup = new THREE.Group();
      perfumeGroup.position.set(0.24, tableHeight + 0.035, 0.05);

      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        roughness: 0.08,
        metalness: 0.15,
        transparent: true,
        opacity: 0.75
      });
      const amberGlassMat = new THREE.MeshStandardMaterial({
        color: 0xC88546,
        roughness: 0.12,
        metalness: 0.20,
        transparent: true,
        opacity: 0.85
      });

      // Perfume 1: Tall Faceted Flacon
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.080, 0.044), glassMat);
      p1.position.set(0, 0.040, 0);
      perfumeGroup.add(p1);
      const p1Cap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.024, 16), brassMat);
      p1Cap.position.set(0, 0.092, 0);
      perfumeGroup.add(p1Cap);

      // Perfume 2: Round Amber Bottle
      const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.065, 16), amberGlassMat);
      p2.position.set(0.065, 0.032, 0.02);
      perfumeGroup.add(p2);
      const p2Cap = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 12), new THREE.MeshStandardMaterial({ color: 0x1A1816 }));
      p2Cap.position.set(0.065, 0.070, 0.02);
      perfumeGroup.add(p2Cap);

      vanityGroup.add(perfumeGroup);

      // Ceramic Makeup Brush Holder & Brushes
      const brushHolder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.024, 0.075, 16),
        new THREE.MeshStandardMaterial({ color: 0x2A2622, roughness: 0.40 })
      );
      brushHolder.position.set(0.12, tableHeight + 0.070, 0.08);
      vanityGroup.add(brushHolder);

      // Makeup brushes
      for (let b = 0; b < 4; b++) {
        const brush = new THREE.Mesh(
          new THREE.CylinderGeometry(0.002, 0.002, 0.11, 8),
          brassMat
        );
        brush.rotation.set(0.12 * Math.sin(b * 1.5), 0, 0.12 * Math.cos(b * 1.5));
        brush.position.set(0.12 + Math.sin(b) * 0.008, tableHeight + 0.11, 0.08 + Math.cos(b) * 0.008);
        vanityGroup.add(brush);
      }

      // Clear Glass Vase with Delicate White Baby's Breath Flowers
      const vaseGroup = new THREE.Group();
      vaseGroup.position.set(-0.28, tableHeight + 0.035, 0.04);

      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.15, 20), glassMat);
      vase.position.y = 0.075;
      vaseGroup.add(vase);

      // Delicate botanical stems and white blossom clusters
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x485840, roughness: 0.65 });
      const bloomMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.85 });

      for (let s = 0; s < 6; s++) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.24, 8), stemMat);
        const ang = s * 1.05;
        stem.rotation.set(0.18 * Math.cos(ang), 0, 0.18 * Math.sin(ang));
        stem.position.set(Math.cos(ang) * 0.015, 0.16, Math.sin(ang) * 0.015);
        vaseGroup.add(stem);

        // White flower blossoms
        for (let fl = 0; fl < 4; fl++) {
          const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), bloomMat);
          blossom.position.set(
            Math.cos(ang) * 0.04 + (fl - 2) * 0.015,
            0.26 + fl * 0.018,
            Math.sin(ang) * 0.04 + (fl % 2 === 0 ? 0.01 : -0.01)
          );
          vaseGroup.add(blossom);
        }
      }
      vanityGroup.add(vaseGroup);

      // 4. Stool / Cushion beneath table removed per user request: "remove the cussion benath the table"

      // Raycastable Bounding Box
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(tableWidth + 0.2, 1.8, tableDepth + 0.5),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.set(0, 1.0, 0.1);
      hitBox.userData = { interactiveType: 'vanity', name: 'Arched Vanity & Grooming Mirror' };
      vanityGroup.add(hitBox);
      this.interactiveObjects.push(hitBox);

      // Attempt authentic Woobi Vanity GLB loading with DRACOLoader & Mirror Reflection Pipeline
      if (typeof THREE.GLTFLoader !== 'undefined') {
        const gltfLoader = new THREE.GLTFLoader();

        const DracoClass = THREE.DRACOLoader || (typeof window !== 'undefined' ? (window.THREE?.DRACOLoader || window.DRACOLoader) : null);
        if (DracoClass) {
          try {
            const draco = new DracoClass();
            draco.setDecoderPath('libs/draco/gltf/');
            if (typeof draco.preload === 'function') draco.preload();
            gltfLoader.setDRACOLoader(draco);
          } catch (e) { }
        }

        const vanityPaths = [
          'woobi_vanity.glb',
          'seren_vanity.glb',
          '3D - Mirror and stuffs/woobi_vanity.glb'
        ];

        const tryLoadGLB = (idx) => {
          if (idx >= vanityPaths.length) return;
          gltfLoader.load(vanityPaths[idx], (gltf) => {
            const model = gltf.scene;

            // Align base of legs and ottoman flush on floor (Y = 0)
            let yOffset = 0.365;
            try {
              if (THREE.Box3) {
                const bbox = new THREE.Box3().setFromObject(model);
                if (!isNaN(bbox.min.y)) yOffset = -bbox.min.y;
              }
            } catch (e) { }
            model.position.set(0, yOffset, 0);

            // Subtle scale for luxurious presence
            model.scale.set(1.08, 1.08, 1.08);

            model.traverse((child) => {
              if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                child.frustumCulled = false;
                // Disable morph targets on mobile to prevent geometry explosion
                if (isMobileDevice && child.geometry) {
                  child.geometry.morphAttributes = {};
                  child.geometry.morphTargetsRelative = false;
                  if (child.morphTargetInfluences) child.morphTargetInfluences = [];
                }

                const name = (child.name || '').toLowerCase();

                // 1. True Reflective Mirror Surface with Planar UV Coordinates
                if (name === 'mirror_surface' || name.includes('mirror_surface')) {
                  if (child.geometry && !child.geometry.attributes?.uv && child.geometry.attributes?.position && THREE.BufferAttribute) {
                    const pos = child.geometry.attributes.position;
                    if (typeof child.geometry.computeBoundingBox === 'function') {
                      child.geometry.computeBoundingBox();
                    }
                    const bb = child.geometry.boundingBox;
                    const minX = bb ? bb.min.x : -0.505;
                    const maxX = bb ? bb.max.x : 0.505;
                    const minY = bb ? bb.min.y : 0;
                    const maxY = bb ? bb.max.y : 1.625;
                    const spanX = (maxX - minX) || 1.0;
                    const spanY = (maxY - minY) || 1.0;

                    const uvs = new Float32Array(pos.count * 2);
                    for (let i = 0; i < pos.count; i++) {
                      const x = pos.getX(i);
                      const y = pos.getY(i);
                      // Horizontal flip for true optical planar mirror reflection
                      uvs[i * 2] = 1.0 - ((x - minX) / spanX);
                      uvs[i * 2 + 1] = (y - minY) / spanY;
                    }
                    child.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
                  }

                  if (this.mirrorRenderTarget && this.mirrorRenderTarget.texture) {
                    child.material = new THREE.MeshBasicMaterial({
                      map: this.mirrorRenderTarget.texture,
                      toneMapped: false
                    });
                  } else {
                    child.material = this.getBoutiqueMirrorMaterial(THREE);
                  }
                  this.mirrorGlassMesh = child;
                } else if (name.includes('illuminated_edge') || name.includes('led')) {
                  // Warm 3000K diffused LED halo ring
                  child.material = new THREE.MeshStandardMaterial({
                    color: 0xFFF0D4,
                    emissive: 0xFFDE9E,
                    emissiveIntensity: 3.2,
                    roughness: 0.20
                  });
                } else if (name.includes('mirror_frame')) {
                  // Brushed champagne brass arched frame
                  child.material = new THREE.MeshStandardMaterial({
                    color: 0xD4B886,
                    metalness: 0.88,
                    roughness: 0.22
                  });
                } else if (name.includes('vanity_top') || name.includes('marble')) {
                  // Calacatta Gold marble tabletop with polished specular reflection
                  if (child.material) {
                    child.material.roughness = 0.22;
                    child.material.metalness = 0.04;
                    child.material.needsUpdate = true;
                  }
                } else if (name.includes('bench') || name.includes('stool') || name.includes('cushion') || name.includes('ottoman')) {
                  // Cushion/stool removed per user request: "remove the cussion benath the table"
                  child.visible = false;
                } else if (name.includes('glass') || name.includes('perfume_glass')) {
                  // Crystal clear perfume and floral vase glass
                  child.material = new THREE.MeshStandardMaterial({
                    color: 0xFFFFFF,
                    roughness: 0.08,
                    metalness: 0.12,
                    transparent: true,
                    opacity: 0.75
                  });
                }
              }
            });

            topSlab.visible = false;
            mirrorGroup.visible = false;
            perfumeGroup.visible = false;
            brushHolder.visible = false;
            vaseGroup.visible = false;
            vanityGroup.add(model);
            console.log('Studio3D: High-Fidelity 3D Dressing Vanity & Arched Illuminated Mirror GLB loaded successfully.');
          }, undefined, () => tryLoadGLB(idx + 1));
        };
        tryLoadGLB(0);
      }

      this.scene.add(vanityGroup);
      this.freezeStaticObject(vanityGroup);
    }

    /**
     * Builds an authentic classic Parisian horlogerie wall clock mounted at elevated height between the wardrobe and mirror.
     */
    buildClassicWallClock(arg1, arg2, arg3, arg4) {
      let brassMat = arg1;
      let polishedGoldMat = arg2;
      if (typeof arg1 === 'number') {
        brassMat = arg3;
        polishedGoldMat = arg4;
      }
      const clockGroup = new THREE.Group();
      clockGroup.name = 'studio_classic_wall_clock';
      clockGroup.position.set(0, 0, 0);

      const proceduralClockGroup = new THREE.Group();
      proceduralClockGroup.name = 'studio_procedural_clock';
      proceduralClockGroup.visible = false; // Strictly hidden so only authentic GLB clock is ever displayed
      clockGroup.add(proceduralClockGroup);

      const clockR = 0.32; // 64cm diameter classic station wall clock

      // 1. Deep Antique Dark Walnut Wooden Outer Casing (High polygon smoothness)
      const casingGeo = new THREE.CylinderGeometry(clockR + 0.024, clockR + 0.024, 0.046, 96);
      const casingMat = new THREE.MeshStandardMaterial({ color: 0x2A1E14, roughness: 0.65 });
      const casing = new THREE.Mesh(casingGeo, casingMat);
      casing.rotation.x = Math.PI / 2;
      casing.position.set(0, 0, -0.012);
      casing.castShadow = true;
      proceduralClockGroup.add(casing);

      // 2. Stepped Beveled Champagne Brass Outer Bezel Ring (96 segments for silky smooth curvature)
      const outerBezelGeo = new THREE.TorusGeometry(clockR + 0.010, 0.018, 24, 96);
      const outerBezel = new THREE.Mesh(outerBezelGeo, brassMat);
      outerBezel.position.set(0, 0, 0.006);
      outerBezel.castShadow = true;
      proceduralClockGroup.add(outerBezel);

      // 3. Inner Polished Gilded Bezel Ring
      const innerBezelGeo = new THREE.TorusGeometry(clockR - 0.018, 0.010, 24, 96);
      const innerBezel = new THREE.Mesh(innerBezelGeo, polishedGoldMat);
      innerBezel.position.set(0, 0, 0.012);
      proceduralClockGroup.add(innerBezel);

      // 4. Dial Face (Ultra-High-Definition Porcelain Enamel with Bold Roman Numerals & Railway Ticks)
      const clockDialTexture = this.createStudioClockDialTexture();
      const dialMat = new THREE.MeshStandardMaterial({
        map: clockDialTexture,
        color: clockDialTexture ? 0xFFFFFF : 0xFAF8F2,
        roughness: 0.28,
        metalness: 0.02
      });
      const dialGeo = new THREE.CircleGeometry(clockR - 0.020, 96);
      const dial = new THREE.Mesh(dialGeo, dialMat);
      dial.position.set(0, 0, 0.014);
      dial.receiveShadow = true;
      proceduralClockGroup.add(dial);

      // 5. Central Brass Pinion Hub
      const pinionGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.016, 24);
      const pinion = new THREE.Mesh(pinionGeo, polishedGoldMat);
      pinion.rotation.x = Math.PI / 2;
      pinion.position.set(0, 0, 0.028);
      proceduralClockGroup.add(pinion);

      // 6. Classical Breguet Blued-Steel Hour & Minute Hands (Bold and Crisp)
      const steelMat = new THREE.MeshStandardMaterial({
        color: 0x0A0B0E, // Antique blued charcoal steel
        roughness: 0.24,
        metalness: 0.90
      });

      // Hour Hand
      const hourHandGroup = new THREE.Group();
      hourHandGroup.position.set(0, 0, 0.020);
      const hourShaft = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.115, 0.004), steelMat);
      hourShaft.position.set(0, 0.058, 0);
      hourHandGroup.add(hourShaft);

      const hourMoon = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 12, 24), steelMat);
      hourMoon.position.set(0, 0.096, 0);
      hourHandGroup.add(hourMoon);

      const hourPointerGeo = (typeof THREE.ConeGeometry !== 'undefined')
        ? new THREE.ConeGeometry(0.006, 0.024, 12)
        : new THREE.CylinderGeometry(0.001, 0.006, 0.024, 12);
      const hourPointer = new THREE.Mesh(hourPointerGeo, steelMat);
      hourPointer.position.set(0, 0.126, 0);
      hourHandGroup.add(hourPointer);
      proceduralClockGroup.add(hourHandGroup);

      // Minute Hand
      const minuteHandGroup = new THREE.Group();
      minuteHandGroup.position.set(0, 0, 0.024);
      const minShaft = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.180, 0.004), steelMat);
      minShaft.position.set(0, 0.090, 0);
      minuteHandGroup.add(minShaft);

      const minMoon = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0035, 12, 24), steelMat);
      minMoon.position.set(0, 0.160, 0);
      minuteHandGroup.add(minMoon);

      const minPointerGeo = (typeof THREE.ConeGeometry !== 'undefined')
        ? new THREE.ConeGeometry(0.0045, 0.030, 12)
        : new THREE.CylinderGeometry(0.001, 0.0045, 0.030, 12);
      const minPointer = new THREE.Mesh(minPointerGeo, steelMat);
      minPointer.position.set(0, 0.194, 0);
      minuteHandGroup.add(minPointer);
      proceduralClockGroup.add(minuteHandGroup);

      // Slender Golden Second Hand with Counterweight
      const secondHandGroup = new THREE.Group();
      secondHandGroup.position.set(0, 0, 0.028);
      const secShaft = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.220, 0.002), polishedGoldMat);
      secShaft.position.set(0, 0.075, 0);
      secondHandGroup.add(secShaft);

      const secDisc = new THREE.Mesh(new THREE.CircleGeometry(0.012, 24), polishedGoldMat);
      secDisc.position.set(0, -0.035, 0);
      secondHandGroup.add(secDisc);
      proceduralClockGroup.add(secondHandGroup);

      // 7. Protective Convex Glossy Crystal Glass Lens (Zero cloudiness to ensure maximum dial contrast)
      const lensMat = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        roughness: 0.02,
        metalness: 0.10,
        transparent: true,
        opacity: 0.02
      });
      const lens = new THREE.Mesh(new THREE.CircleGeometry(clockR - 0.014, 96), lensMat);
      lens.position.set(0, 0, 0.032);
      proceduralClockGroup.add(lens);

      // 8. Classical Forged Brass Wall Hanging Loop & Wall Anchor Rosette
      const hangerBase = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.028, 0.024), brassMat);
      hangerBase.position.set(0, clockR + 0.026, 0.004);
      proceduralClockGroup.add(hangerBase);

      const hangerRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.007, 20, 48), polishedGoldMat);
      hangerRing.position.set(0, clockR + 0.068, 0.004);
      proceduralClockGroup.add(hangerRing);

      const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 32), brassMat);
      rosette.rotation.x = Math.PI / 2;
      rosette.position.set(0, clockR + 0.104, -0.006);
      proceduralClockGroup.add(rosette);

      // 9. Dedicated Clock Highlight Lighting
      if (!isMobileDevice && typeof THREE.PointLight !== 'undefined') {
        const clockPointLight = new THREE.PointLight(0xFFFBF2, 0.65, 3.5);
        clockPointLight.position.set(0, 0, 0.45);
        clockGroup.add(clockPointLight);
      }

      this.studioClockHands = {
        hourHand: hourHandGroup,
        minuteHand: minuteHandGroup,
        secondHand: secondHandGroup
      };

      this.updateStudioClock();

      // Asynchronously load the authentic user-provided 3D Clock model
      if (typeof THREE.GLTFLoader !== 'undefined') {
        const gltfLoader = new THREE.GLTFLoader();
        const clockPaths = [
          'clock.glb',
          'Clock/clock.glb',
          'assets/clock.glb'
        ];
        const tryLoadClock = (idx) => {
          if (idx >= clockPaths.length) return;
          gltfLoader.load(clockPaths[idx], (gltf) => {
            const clockGLB = gltf.scene;
            clockGLB.name = 'studio_clock_glb';
            let scaleFactor = 1.0;
            if (typeof THREE.Box3 !== 'undefined') {
              const box = new THREE.Box3().setFromObject(clockGLB);
              const size = box.getSize(new THREE.Vector3());
              const maxDim = Math.max(size.x, size.y);
              if (maxDim > 2.0) {
                scaleFactor = 0.65 / maxDim;
              }
            }
            clockGLB.scale.set(scaleFactor, scaleFactor, scaleFactor);
            clockGLB.position.set(0, 0, 0.010);

            let glbHour = null;
            let glbMinute = null;
            let glbSecond = null;

            clockGLB.traverse((child) => {
              if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                if (child.material) {
                  if (child.material.map) {
                    child.material.map.anisotropy = 16;
                    child.material.map.generateMipmaps = true;
                    if (THREE.LinearMipmapLinearFilter) child.material.map.minFilter = THREE.LinearMipmapLinearFilter;
                    if (THREE.LinearFilter) child.material.map.magFilter = THREE.LinearFilter;
                    child.material.map.needsUpdate = true;
                  }
                  if (child.material.bumpMap) {
                    child.material.bumpMap.anisotropy = 16;
                  }
                  if (child.material.color) {
                    child.material.color.setHex(0xFFFFFF);
                  }
                  child.material.roughness = Math.min(child.material.roughness || 0.5, 0.45);
                }
                const name = (child.name || '').toLowerCase();
                if (name === 'hour_hand' || name.includes('hour_hand')) {
                  glbHour = child;
                } else if (name === 'minute_hand' || name.includes('minute_hand')) {
                  glbMinute = child;
                } else if (name === 'second_hand' || name.includes('second_hand')) {
                  glbSecond = child;
                } else if (name.includes('glass')) {
                  // Hide cloudy glass mesh so the 4K dial face and hands are 100% crystal clear
                  child.visible = false;
                }
              }
            });

            if (glbHour || glbMinute || glbSecond) {
              this.studioClockHands = {
                hourHand: glbHour || hourHandGroup,
                minuteHand: glbMinute || minuteHandGroup,
                secondHand: glbSecond || secondHandGroup
              };
              proceduralClockGroup.visible = false;
              this.updateStudioClock();
            }

            clockGroup.add(clockGLB);
          }, undefined, () => tryLoadClock(idx + 1));
        };
        tryLoadClock(0);
      }

      return clockGroup;
    }

    /**
     * Generates an ultra-high-definition (2048x2048) porcelain enamel clock dial
     * with razor-sharp high-contrast Roman numerals, bold railroad minute track,
     * and gilded accents, optimized with anisotropic filtering for crystal clarity at any distance.
     */
    createStudioClockDialTexture() {
      if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return null;
      }
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 2048;
        canvas.height = 2048;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        const cx = 1024;
        const cy = 1024;
        const r = 984;

        // 1. Pure Porcelain Enamel Face with subtle luxury warm perimeter shading
        const grad = ctx.createRadialGradient(cx, cy, 100, cx, cy, r);
        grad.addColorStop(0.0, '#FFFFFF');
        grad.addColorStop(0.72, '#FCFAF5');
        grad.addColorStop(0.92, '#F4EFE6');
        grad.addColorStop(1.0, '#E8E1D2');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // 2. Concentric Chapter Rings & Gilded Bezel Accents
        // Outer Polished Champagne Gold Ring
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.arc(cx, cy, 960, 0, Math.PI * 2);
        ctx.stroke();

        // Primary Outer Railway Track Border (Bold Deep Jet Black)
        ctx.strokeStyle = '#050505';
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.arc(cx, cy, 936, 0, Math.PI * 2);
        ctx.stroke();

        // Inner Railway Track Border
        ctx.lineWidth = 14;
        ctx.strokeStyle = '#181614';
        ctx.beginPath();
        ctx.arc(cx, cy, 846, 0, Math.PI * 2);
        ctx.stroke();

        // Decorative Inner Gilded Chapter Circle
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#C5A059';
        ctx.beginPath();
        ctx.arc(cx, cy, 560, 0, Math.PI * 2);
        ctx.stroke();

        // 3. 60-Minute Railroad Track Ticks
        for (let m = 0; m < 60; m++) {
          const angle = (m * Math.PI) / 30;
          const isHour = (m % 5 === 0);
          const innerDist = isHour ? 846 : 886;
          const outerDist = 936;

          ctx.strokeStyle = isHour ? '#000000' : '#453E37';
          ctx.lineWidth = isHour ? 26 : 9;

          ctx.beginPath();
          ctx.moveTo(cx + Math.sin(angle) * innerDist, cy - Math.cos(angle) * innerDist);
          ctx.lineTo(cx + Math.sin(angle) * outerDist, cy - Math.cos(angle) * outerDist);
          ctx.stroke();

          // Polished Gold Hour Marker Beads
          if (isHour) {
            const beadDist = 806;
            const bx = cx + Math.sin(angle) * beadDist;
            const by = cy - Math.cos(angle) * beadDist;

            ctx.fillStyle = '#D4AF37';
            ctx.beginPath();
            ctx.arc(bx, by, 16, 0, Math.PI * 2);
            ctx.fill();

            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#8C6C20';
            ctx.stroke();
          }
        }

        // 4. Ultra-Crisp High-Contrast Serif Roman Numerals
        const romanNumerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 156px "Times New Roman", "DejaVu Serif", "Noto Serif", Georgia, serif';
        ctx.fillStyle = '#020202';
        ctx.strokeStyle = '#020202';
        ctx.lineWidth = 6;

        for (let h = 0; h < 12; h++) {
          const angle = (h * Math.PI) / 6;
          const textDist = 676;
          const tx = cx + Math.sin(angle) * textDist;
          const ty = cy - Math.cos(angle) * textDist;
          ctx.strokeText(romanNumerals[h], tx, ty);
          ctx.fillText(romanNumerals[h], tx, ty);
        }

        // 5. Vintage Haute Horlogerie Inscription
        ctx.fillStyle = '#0F0E0C';
        ctx.font = 'bold 68px "Times New Roman", "DejaVu Serif", Georgia, serif';
        ctx.fillText('S É R È N', cx, cy - 250);

        ctx.fillStyle = '#5C4E42';
        ctx.font = 'italic 600 40px "Times New Roman", Georgia, serif';
        ctx.fillText('Horlogerie d\'Atelier', cx, cy - 192);

        ctx.fillStyle = '#6E6053';
        ctx.font = 'bold 36px "Times New Roman", Georgia, serif';
        ctx.fillText('PARIS • 1889', cx, cy + 225);

        ctx.fillStyle = '#D4AF37';
        ctx.font = 'bold 44px serif';
        ctx.fillText('✦', cx, cy + 276);

        if (THREE && typeof THREE.CanvasTexture !== 'undefined') {
          const tex = new THREE.CanvasTexture(canvas);
          tex.anisotropy = 16;
          tex.generateMipmaps = true;
          if (THREE.LinearMipmapLinearFilter) tex.minFilter = THREE.LinearMipmapLinearFilter;
          if (THREE.LinearFilter) tex.magFilter = THREE.LinearFilter;
          if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
          tex.needsUpdate = true;
          return tex;
        }
      } catch (e) {
        console.warn('Studio3D: Canvas clock texture fallback active:', e);
      }
      return null;
    }

    /**
     * Updates studio fallback clock hands with real local time.
     */
    updateStudioClock() {
      if (!this.studioClockHands) return;
      const now = new Date();
      const hrs = (now.getHours() % 12) + now.getMinutes() / 60;
      const mins = now.getMinutes() + now.getSeconds() / 60;
      const secs = now.getSeconds() + now.getMilliseconds() / 1000;

      if (this.studioClockHands.hourHand) {
        this.studioClockHands.hourHand.rotation.z = -hrs * (Math.PI / 6);
      }
      if (this.studioClockHands.minuteHand) {
        this.studioClockHands.minuteHand.rotation.z = -mins * (Math.PI / 30);
      }
      if (this.studioClockHands.secondHand) {
        this.studioClockHands.secondHand.rotation.z = -secs * (Math.PI / 30);
      }
    }

    /**
     * Sets up tactile raycasting hit zones for mannequin body regions:
     * - Accessories (Head / Neck / Hat / Glasses): Y >= 1.40
     * - Tops (Neck to Hip / Torso / Arms): 0.80 <= Y < 1.40
     * - Bottoms (Hip to Ankles / Legs / Pants): 0.22 <= Y < 0.80
     * - Shoes (Feet / Footwear / Sneakers): Y < 0.22
     */
    setupMannequinBodyPartHitBoxes() {
      if (!this.avatarRoot || this.mannequinHitZonesSetup) return;
      this.mannequinHitZonesSetup = true;

      const zones = [
        { zone: 'accessories', y: 1.60, height: 0.40, radius: 0.38, name: 'Accessories & Details' },
        { zone: 'tops', y: 1.10, height: 0.58, radius: 0.46, name: 'Tops (Neck to Hip)' },
        { zone: 'bottoms', y: 0.52, height: 0.58, radius: 0.42, name: 'Bottoms (Hip to Ankle)' },
        { zone: 'shoes', y: 0.08, height: 0.24, radius: 0.38, name: 'Shoes & Footwear' }
      ];

      zones.forEach(cfg => {
        const geom = new THREE.CylinderGeometry(cfg.radius, cfg.radius, cfg.height, 16);
        const mat = new THREE.MeshBasicMaterial({ visible: false, wireframe: false });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(0, cfg.y, 0);
        mesh.name = `hitbox_${cfg.zone}`;
        mesh.userData = {
          interactiveType: 'mannequin_zone',
          zone: cfg.zone,
          name: cfg.name
        };
        this.avatarRoot.add(mesh);
        this.interactiveObjects.push(mesh);
      });
    }

    /**
     * HIGH-FIDELITY STYLIZED FEMALE CHARACTER SCULPT
     * Faithfully matching Target Reference:
     * Stylized anime/Disney beauty proportions, expressive almond eyes with catchlights,
     * sculpted high bun updo with wisps, delicate nose, satin lips, soft blush,
     * ribbed off-white halter crop tank top, high-waisted wide-leg fluid sand trousers,
     * minimalist chunky white platform sneakers, and idle breathing + blinking animation
     */
    buildHumanoidAvatar() {
      // Delegate to modular 3D Studio Avatar submodule if available
      if (typeof window !== 'undefined' && window.WoobiAvatar && typeof window.WoobiAvatar.createAvatar === 'function') {
        this.avatarModel = window.WoobiAvatar.createAvatar(this.scene, this.textures, THREE);
        this.avatarController = new window.WoobiAvatar.AvatarController(this.avatarModel);
        this.avatarRoot = this.avatarModel.avatarRoot;
        this.sculptedAvatarGroup = this.avatarModel.sculptedAvatarGroup;
        this.headGroup = this.avatarModel.rig ? this.avatarModel.rig.headGroup : null;
        this.chestGroup = this.avatarModel.rig ? this.avatarModel.rig.chestGroup : null;
        this.eyelids = this.avatarModel.rig ? this.avatarModel.rig.eyelids : [];
        this.skinMaterials = this.avatarModel.materials ? this.avatarModel.materials.skinMaterials : [];
        this.hairMaterials = this.avatarModel.materials ? this.avatarModel.materials.hairMaterials : [];
        this.activeAvatarType = this.avatarModel.activeAvatarType;
        return;
      }

      this.avatarRoot = new THREE.Group();
      this.avatarRoot.position.set(0, 0.080, 0); // Grounded on elevated 8cm stage dais

      this.sculptedAvatarGroup = new THREE.Group();
      this.sculptedAvatarGroup.visible = false; // Strictly hidden so only authentic GLTF mannequin is displayed
      this.avatarRoot.add(this.sculptedAvatarGroup);

      this.skinMaterials = [];
      this.hairMaterials = [];

      // Primary Radiant Warm Ivory Skin Material
      const skinMat = new THREE.MeshStandardMaterial({
        color: 0xF3D5C6,
        roughness: 0.38,
        metalness: 0.02
      });
      this.skinMaterials.push(skinMat);

      // Rich Espresso Brown Hair Material
      const hairMat = new THREE.MeshStandardMaterial({
        color: 0x1E120A,
        roughness: 0.28,
        metalness: 0.04
      });
      this.hairMaterials.push(hairMat);

      const lipMat = new THREE.MeshStandardMaterial({
        color: 0xCE6F66, // Satin rosy lip finish
        roughness: 0.24,
        metalness: 0.02
      });
      const blushMat = new THREE.MeshStandardMaterial({
        color: 0xDE8B80,
        roughness: 0.55,
        transparent: true,
        opacity: 0.35
      });

      // 1. HEAD & FACIAL ANATOMY (Stylized Beauty with expressive almond eyes)
      this.headGroup = new THREE.Group();
      this.headGroup.position.set(0, 1.54, 0);

      // Smooth Head / Cranium
      const craniumGeo = new THREE.SphereGeometry(0.096, 32, 32);
      craniumGeo.scale(0.88, 1.15, 0.95);
      const cranium = new THREE.Mesh(craniumGeo, skinMat);
      cranium.castShadow = true;
      this.headGroup.add(cranium);

      // Tapered chin
      const chin = new THREE.Mesh(new THREE.SphereGeometry(0.032, 20, 20), skinMat);
      chin.scale.set(0.9, 0.8, 0.9);
      chin.position.set(0, -0.072, 0.038);
      this.headGroup.add(chin);

      // Soft blushing cheeks
      [-1, 1].forEach((side) => {
        const blush = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), blushMat);
        blush.scale.set(1.2, 0.6, 0.3);
        blush.position.set(side * 0.048, -0.015, 0.076);
        this.headGroup.add(blush);
      });

      // Expressive Almond Eyes: Sclera, Iris, Pupil, Catchlight Glint & Eyelashes
      const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xFAF8F5 });
      const irisMat = new THREE.MeshStandardMaterial({ color: 0x2A190E, roughness: 0.22 });
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0A0604 });
      const glintMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
      const lashMat = new THREE.MeshBasicMaterial({ color: 0x1A100A });
      const browMat = new THREE.MeshBasicMaterial({ color: 0x24160E });
      this.hairMaterials.push(browMat);

      this.eyelids = [];

      [-1, 1].forEach((side) => {
        const eyeX = side * 0.032;

        const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0098, 16, 12), eyeWhiteMat);
        sclera.scale.set(1.28, 0.70, 0.5);
        sclera.position.set(eyeX, 0.015, 0.082);
        this.headGroup.add(sclera);

        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0058, 12, 12), irisMat);
        iris.scale.set(1.0, 1.0, 0.3);
        iris.position.set(eyeX, 0.015, 0.086);
        this.headGroup.add(iris);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0030, 8, 8), pupilMat);
        pupil.position.set(eyeX, 0.015, 0.088);
        this.headGroup.add(pupil);

        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0015, 6, 6), glintMat);
        glint.position.set(eyeX + 0.0018, 0.017, 0.089);
        this.headGroup.add(glint);

        // Dynamic Eyelid for Natural Blinking Animation
        const eyelid = new THREE.Mesh(new THREE.SphereGeometry(0.0102, 16, 10), skinMat);
        eyelid.scale.set(1.30, 0.02, 0.52);
        eyelid.position.set(eyeX, 0.022, 0.084);
        this.headGroup.add(eyelid);
        this.eyelids.push(eyelid);

        // Curved upper lashes
        const lash = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.026, 8), lashMat);
        lash.rotation.z = Math.PI / 2 + side * 0.15;
        lash.position.set(eyeX, 0.022, 0.084);
        this.headGroup.add(lash);

        // Arched Natural Brows
        const brow = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0014, 0.035, 8), browMat);
        brow.rotation.z = side * 0.16;
        brow.position.set(eyeX, 0.036, 0.082);
        this.headGroup.add(brow);

        // Ears with subtle gold hoops
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.020, 12, 12), skinMat);
        ear.scale.set(0.35, 1.15, 0.65);
        ear.position.set(side * 0.088, 0.008, -0.005);
        this.headGroup.add(ear);

        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0025, 8, 16), new THREE.MeshStandardMaterial({ color: COLOR_PALETTE.warmBrass, metalness: 0.9, roughness: 0.2 }));
        hoop.position.set(side * 0.090, -0.010, -0.005);
        this.headGroup.add(hoop);
      });

      // Contoured Nose
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.010, 0.038, 12), skinMat);
      bridge.position.set(0, -0.006, 0.089);
      bridge.rotation.x = -0.16;
      this.headGroup.add(bridge);

      const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 12), skinMat);
      noseTip.scale.set(0.9, 0.75, 1.0);
      noseTip.position.set(0, -0.024, 0.093);
      this.headGroup.add(noseTip);

      // Satin Rosy Lips with Cupid's Bow
      const upperLip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), lipMat);
      upperLip.scale.set(1.5, 0.45, 0.6);
      upperLip.position.set(0, -0.048, 0.084);
      this.headGroup.add(upperLip);

      const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), lipMat);
      lowerLip.scale.set(1.4, 0.55, 0.7);
      lowerLip.position.set(0, -0.058, 0.082);
      this.headGroup.add(lowerLip);

      // 2. SIGNATURE HIGH BUN UPDO WITH FACE-FRAMING WISPS (Matching Reference)
      this.buildHairstyles(hairMat);

      this.sculptedAvatarGroup.add(this.headGroup);

      // 3. SLENDER NECK & ANATOMICAL CLAVICLES
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.14, 24), skinMat);
      neck.position.set(0, 1.41, 0);
      this.sculptedAvatarGroup.add(neck);

      // 4. TORSO: CHEST & MIDRIFF (With Subtle Breathing Movement)
      this.chestGroup = new THREE.Group();
      this.chestGroup.position.set(0, 1.22, 0);

      // 5. WEARABLE OUTFIT: Athletic Soft Rose-Pink Top with Tactile Depth
      const tankMat = new THREE.MeshStandardMaterial({
        map: this.textures.ribbedKnit,
        bumpMap: this.textures.ribbedKnit,
        bumpScale: 0.0025,
        color: COLOR_PALETTE.jacketPink,
        roughness: 0.68,
        metalness: 0.02
      });

      // High-neck sleeveless crop top body
      const tankTop = new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.104, 0.22, 32), tankMat);
      tankTop.castShadow = true;
      this.chestGroup.add(tankTop);

      // High-neck collar rim
      const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.045, 24), tankMat);
      neckCollar.position.set(0, 0.12, 0);
      this.chestGroup.add(neckCollar);

      this.sculptedAvatarGroup.add(this.chestGroup);

      // Exposed Midriff
      const midriff = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.110, 0.14, 32), skinMat);
      midriff.position.set(0, 1.06, 0);
      this.sculptedAvatarGroup.add(midriff);

      // 6. ARMS & HANDS WITH NATURAL RESTING FINGERS
      [-1, 1].forEach((side) => {
        const armGroup = new THREE.Group();
        armGroup.position.set(side * 0.168, 1.31, 0);

        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 16), skinMat);
        armGroup.add(shoulder);

        const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.027, 0.26, 20), skinMat);
        upperArm.position.set(0, -0.13, 0);
        upperArm.rotation.z = side * 0.05;
        upperArm.castShadow = true;
        armGroup.add(upperArm);

        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.26, 20), skinMat);
        forearm.position.set(side * 0.010, -0.37, 0);
        forearm.rotation.z = side * -0.03;
        forearm.castShadow = true;
        armGroup.add(forearm);

        // Sculpted Hand with 5 Distinct Curved Fingers
        const hand = new THREE.Group();
        hand.position.set(side * 0.015, -0.52, 0);

        const palm = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.042, 0.014), skinMat);
        hand.add(palm);

        const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.0040, 0.0032, 0.026, 8), skinMat);
        thumb.rotation.z = side * -0.42;
        thumb.position.set(side * -0.013, 0.004, 0.004);
        hand.add(thumb);

        for (let f = 0; f < 4; f++) {
          const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0026, 0.036 - f * 0.003, 8), skinMat);
          finger.position.set(side * (0.008 - f * 0.005), -0.035, 0);
          hand.add(finger);
        }
        armGroup.add(hand);

        this.sculptedAvatarGroup.add(armGroup);
      });

      // 7. HIGH-WAISTED SLEEK BLACK ATHLETIC CONTOUR LEGGINGS / TROUSERS
      const trouserMat = new THREE.MeshStandardMaterial({
        map: this.textures.linenWeave,
        bumpMap: this.textures.linenWeave,
        bumpScale: 0.0020,
        color: COLOR_PALETTE.leggingsBlack,
        roughness: 0.72,
        metalness: 0.01
      });

      // High-rise waistband with front pleats
      const waistHips = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.136, 0.18, 32), trouserMat);
      waistHips.position.set(0, 0.95, 0);
      waistHips.castShadow = true;
      this.sculptedAvatarGroup.add(waistHips);

      // Belt loops & center front button
      const button = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.006, 12), trouserMat);
      button.rotation.x = Math.PI / 2;
      button.position.set(0, 1.01, 0.115);
      this.sculptedAvatarGroup.add(button);

      // Fluid Wide Legs with Front Creases and Natural Fashion Stance
      [-1, 1].forEach((side) => {
        const legGroup = new THREE.Group();
        legGroup.position.set(side * 0.088, 0.86, 0);
        legGroup.rotation.y = side * -0.06;

        // Fluid wide-leg cylinder draping naturally to shoe level
        const pantLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.098, 0.78, 28), trouserMat);
        pantLeg.position.y = -0.39;
        pantLeg.castShadow = true;
        legGroup.add(pantLeg);

        // Vertical front tailored crease line
        const crease = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.76, 0.004), trouserMat);
        crease.position.set(0, -0.39, 0.088);
        legGroup.add(crease);

        this.sculptedAvatarGroup.add(legGroup);
      });

      // 8. MINIMALIST CHUNKY WHITE PLATFORM SNEAKERS WITH NATURAL OUTWARD TOE FLARE
      const sneakerMat = new THREE.MeshStandardMaterial({
        color: COLOR_PALETTE.sneakersWhite,
        roughness: 0.28,
        metalness: 0.02
      });
      const soleMat = new THREE.MeshStandardMaterial({
        color: 0xEDE8DF,
        roughness: 0.58
      });

      [-1, 1].forEach((side) => {
        const sneaker = new THREE.Group();
        sneaker.position.set(side * 0.092, 0.018, 0.032);
        sneaker.rotation.y = side * -0.10;

        // Chunky Platform Rubber Sole with Tread
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.036, 0.22), soleMat);
        sole.position.y = 0.018;
        sole.castShadow = true;
        sneaker.add(sole);

        // Contoured White Leather Upper & Toe Cap
        const upper = new THREE.Mesh(new THREE.SphereGeometry(0.040, 16, 16), sneakerMat);
        upper.scale.set(1.0, 0.85, 1.9);
        upper.position.set(0, 0.046, 0.01);
        upper.castShadow = true;
        sneaker.add(upper);

        // Padded Tongue & Laces
        const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.040, 0.06), sneakerMat);
        tongue.position.set(0, 0.062, -0.01);
        tongue.rotation.x = -0.3;
        sneaker.add(tongue);

        this.sculptedAvatarGroup.add(sneaker);
      });

      // 9. LOCALIZED HIGH-FIDELITY FOOT CONTACT SHADOWS DIRECTLY ON STAGE DAIS
      [-1, 1].forEach((side) => {
        const shadowGeo = new THREE.CircleGeometry(0.062, 32);
        const shadowMat = new THREE.MeshBasicMaterial({
          color: 0x1A140E,
          transparent: true,
          opacity: 0.42,
          depthWrite: false
        });
        const footShadow = new THREE.Mesh(shadowGeo, shadowMat);
        footShadow.rotation.x = -Math.PI / 2;
        footShadow.rotation.z = side * 0.10;
        footShadow.scale.set(0.70, 1.55, 1.0);
        footShadow.position.set(side * 0.092, 0.001, 0.032);
        this.avatarRoot.add(footShadow);
      });

      // Enable complete self-shadowing and contact shadow reception across all avatar anatomical and garment meshes
      this.avatarRoot.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      this.scene.add(this.avatarRoot);
    }

    /**
     * Builds detailed Hairstyle Options (Updo Bun, Sleek Bob, Soft Waves, Short Crop)
     */
    buildHairstyles(hairMat) {
      // 1. SIGNATURE HIGH BUN UPDO (Reference Image Match)
      const bunGroup = new THREE.Group();

      // Scalp base volume
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 24), hairMat);
      crown.scale.set(0.92, 1.16, 0.96);
      crown.position.set(0, 0.02, -0.012);
      crown.castShadow = true;
      bunGroup.add(crown);

      // High Sculpted Bun on top-back
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 20), hairMat);
      bun.scale.set(1.0, 0.9, 0.9);
      bun.position.set(0, 0.125, -0.035);
      bun.castShadow = true;
      bunGroup.add(bun);

      // Hair tie wrap
      const hairTie = new THREE.Mesh(
        new THREE.TorusGeometry(0.045, 0.008, 8, 24),
        new THREE.MeshStandardMaterial({ color: 0x140E0A })
      );
      hairTie.rotation.x = Math.PI / 2;
      hairTie.position.set(0, 0.095, -0.035);
      bunGroup.add(hairTie);

      // Face-framing side wisps and tendrils
      [-1, 1].forEach((side) => {
        const wisp = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.002, 0.14, 8), hairMat);
        wisp.rotation.z = side * 0.12;
        wisp.position.set(side * 0.082, -0.02, 0.03);
        bunGroup.add(wisp);
      });

      this.hairStyles.bun = bunGroup;
      this.headGroup.add(bunGroup);
    }

    /**
     * Asynchronously loads Rigged Avatar GLB (Ready Player Me or custom model)
     * Replaces procedural meshes with genuine rigged 3D character if available
     */
    loadRiggedAvatarGLB() {
      if (this.avatarModel && typeof this.avatarModel.loadRiggedAvatarGLB === 'function') {
        this.avatarModel.loadRiggedAvatarGLB(
          (model, url) => {
            console.log('Studio3D: Rigged 3D avatar loaded successfully from', url);
            this.gltfAvatarGroup = this.avatarModel.gltfAvatarGroup;
            this.activeAvatarType = this.avatarModel.activeAvatarType;
            if (this.gltfAvatarGroup) {
              this.gltfAvatarGroup.traverse((c) => {
                if (c.isMesh) c.frustumCulled = false;
              });
            }
            if (this.features && typeof this.features.setAvatarModel === 'function') {
              this.features.setAvatarModel(this.avatarModel);
            }
            if (this.sculptedAvatarGroup) {
              this.sculptedAvatarGroup.visible = false;
              this.sculptedAvatarGroup.traverse((c) => { c.visible = false; });
              if (this.avatarRoot && this.avatarRoot.children.includes(this.sculptedAvatarGroup)) {
                this.avatarRoot.remove(this.sculptedAvatarGroup);
              }
            }
            if (typeof this.buildAnatomicalFeatures === 'function') {
              this.buildAnatomicalFeatures(this.avatarConfig.gender || 'female');
            }
            if (typeof this.updateBodyMeshScale === 'function') {
              this.updateBodyMeshScale();
            }
            this._markReady('avatar');
          },
          (err) => {
            console.log('Studio3D: Using high-definition sculpted avatar.');
            if (typeof this.buildAnatomicalFeatures === 'function') {
              this.buildAnatomicalFeatures(this.avatarConfig.gender || 'female');
            }
            if (typeof this.updateBodyMeshScale === 'function') {
              this.updateBodyMeshScale();
            }
            this._markReady('avatar');
          }
        );
        return;
      }

      if (typeof THREE.GLTFLoader === 'undefined') {
        this._markReady('avatar');
        return;
      }

      const loader = new THREE.GLTFLoader();
      if (typeof MeshoptDecoder !== 'undefined') {
        loader.setMeshoptDecoder(MeshoptDecoder);
      } else if (typeof window !== 'undefined' && window.MeshoptDecoder) {
        loader.setMeshoptDecoder(window.MeshoptDecoder);
      }
      const modelUrls = [
        '3D - Mannequin By Astra/Final Male and Female mannique Outputs/Femal_Mannique.glb',
        'avatar_female.glb',
        'assets/models/avatar_female.glb',
        'seren_avatar.glb'
      ];

      const tryLoad = (index) => {
        if (index >= modelUrls.length) {
          this._markReady('avatar');
          return;
        }
        const rawUrl = modelUrls[index];
        const url = rawUrl + (rawUrl.includes('?') ? '&' : '?') + 'v=20261125_fast_butter_v6';

        loader.load(
          url,
          (gltf) => {
            console.log('Studio3D: Rigged 3D avatar loaded successfully from', url);
            const model = gltf.scene;

            // 1. Calculate raw model bounding box and dimensions
            const rawBox = new THREE.Box3().setFromObject(model);
            const rawSize = new THREE.Vector3();
            rawBox.getSize(rawSize);

            // 2. Proportional runway scaling:
            // Standard female runway mannequin is ~1.75m, male is ~1.85m.
            // If the model was exported in 1m normalized box (e.g. height ~1.0m), scale to 1.75m.
            let targetScale = 0.96;
            if (rawSize.y > 0.4 && rawSize.y < 1.3) {
              targetScale = (1.75 / rawSize.y) * 0.96;
            } else if (rawSize.y > 2.2) {
              targetScale = (1.85 / rawSize.y) * 0.96;
            }
            model.scale.set(targetScale, targetScale, targetScale);

            // 3. Ground the mannequin feet cleanly at Y = 0 on the stage dais, and center X and Z
            const scaledBox = new THREE.Box3().setFromObject(model);
            const groundOffsetY = -scaledBox.min.y;
            const centerOffsetX = -(scaledBox.min.x + scaledBox.max.x) / 2;
            const centerOffsetZ = -(scaledBox.min.z + scaledBox.max.z) / 2;

            model.position.set(centerOffsetX, groundOffsetY, centerOffsetZ);
            model.userData.groundOffsetY = groundOffsetY;
            model.userData.centerOffsetX = centerOffsetX;
            model.userData.centerOffsetZ = centerOffsetZ;
            model.userData.targetScale = targetScale;

            // Traverse and apply luxury reference styling
            model.traverse((child) => {
              if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                child.frustumCulled = false;
                // Disable morph targets on mobile to prevent geometry explosion
                if (isMobileDevice && child.geometry) {
                  child.geometry.morphAttributes = {};
                  child.geometry.morphTargetsRelative = false;
                  if (child.morphTargetInfluences) child.morphTargetInfluences = [];
                }

                // Ensure smooth vertex normals exist for flawless PBR lighting
                if (child.geometry && (!child.geometry.attributes.normal || child.geometry.attributes.normal.count === 0)) {
                  child.geometry.computeVertexNormals();
                  if (child.material) {
                    if (Array.isArray(child.material)) child.material.forEach(m => { m.flatShading = false; m.needsUpdate = true; });
                    else { child.material.flatShading = false; child.material.needsUpdate = true; }
                  }
                }

                if (child.material && !child.material._isIsolated) {
                  if (Array.isArray(child.material)) {
                    child.material = child.material.map(m => m.clone());
                    child.material.forEach(m => { m._isIsolated = true; });
                  } else {
                    child.material = child.material.clone();
                    child.material._isIsolated = true;
                  }
                }

                const mats = Array.isArray(child.material) ? child.material : (child.material ? [child.material] : []);
                const hasTextureMap = mats.some(m => m && (m.map?.isTexture || m.map));

                mats.forEach((mat) => {
                  if (!mat) return;
                  mat.roughnessMap = null;
                  mat.metalnessMap = null;
                  if ('clearcoat' in mat) mat.clearcoat = 0;
                  mat.roughness = 0.85;
                  mat.metalness = 0.0;
                  if (mat.map) {
                    mat.color = new THREE.Color(0xFFFFFF);
                  }
                });

                // Preserve full vibrant contrast of embedded textures; only assign procedural tones when untextured
                if (hasTextureMap) {
                  // Retain original baked clothing and skin textures from avatar GLB
                } else if (child.name.includes('Hair')) {
                  mats.forEach((mat) => {
                    mat.color = new THREE.Color(COLOR_PALETTE.honeyOak).multiplyScalar(0.2);
                    mat.roughness = 0.78;
                    this.hairMaterials.push(mat);
                  });
                } else if (child.name.includes('Head') || child.name.includes('Body')) {
                  mats.forEach((mat) => {
                    mat.color = new THREE.Color(0xF3D5C6);
                    mat.roughness = 0.82;
                    this.skinMaterials.push(mat);
                  });
                } else if (child.name.includes('Top') || child.name.includes('Shirt')) {
                  mats.forEach((mat) => {
                    mat.color = new THREE.Color(COLOR_PALETTE.cropTankIvory);
                    mat.roughness = 0.85;
                  });
                } else if (child.name.includes('Bottom') || child.name.includes('Pants')) {
                  mats.forEach((mat) => {
                    mat.color = new THREE.Color(COLOR_PALETTE.trousersSand);
                    mat.roughness = 0.88;
                  });
                } else if (child.name.includes('Footwear') || child.name.includes('Shoes')) {
                  mats.forEach((mat) => {
                    mat.color = new THREE.Color(COLOR_PALETTE.sneakersWhite);
                    mat.roughness = 0.72;
                  });
                }
              }
            });

            // Smoothly replace sculpted fallback with the rigged model
            this.gltfAvatarGroup = model;
            this.avatarRoot.add(this.gltfAvatarGroup);
            if (this.sculptedAvatarGroup) {
              this.sculptedAvatarGroup.visible = false;
              this.sculptedAvatarGroup.traverse((c) => { c.visible = false; });
              if (this.avatarRoot && this.avatarRoot.children.includes(this.sculptedAvatarGroup)) {
                this.avatarRoot.remove(this.sculptedAvatarGroup);
              }
            }
            this.activeAvatarType = 'glb';
            this.buildAnatomicalFeatures(this.avatarConfig.gender || 'female');
            this.updateBodyMeshScale();
            this._markReady('avatar');
          },
          undefined,
          (err) => {
            console.log(`Studio3D: Model ${url} not found or blocked, trying next candidate...`);
            tryLoad(index + 1);
          }
        );
      };

      tryLoad(0);
    }

    /**
     * Switch between Female and Male Mannequin Models
     */
    setMannequinGender(gender, callback) {
      if (this.avatarModel && typeof this.avatarModel.setMannequinGender === 'function') {
        return this.avatarModel.setMannequinGender(gender, (model) => {
          this.gltfAvatarGroup = this.avatarModel.gltfAvatarGroup;
          this.activeAvatarType = this.avatarModel.activeAvatarType;
          if (this.features && this.features.tryOn && typeof this.features.tryOn.applyCurrentOutfitToAvatar === 'function') {
            this.features.tryOn.applyCurrentOutfitToAvatar();
          }
          if (callback) callback(model);
        });
      }
      if (this.avatarController && typeof this.avatarController.setGenderPresentation === 'function') {
        this.avatarController.setGenderPresentation(gender);
        if (this.features && this.features.tryOn && typeof this.features.tryOn.applyCurrentOutfitToAvatar === 'function') {
          this.features.tryOn.applyCurrentOutfitToAvatar();
        }
      }
    }

    /**
     * Setups Real-time Mirror Camera & Render Target
     */
    setupMirrorRenderPipeline() {
      try {
        if (this.vanityModel && this.vanityModel.reflection && this.vanityModel.reflection.renderTarget) {
          this.mirrorRenderTarget = this.vanityModel.reflection.renderTarget;
          this.mirrorCamera = this.vanityModel.reflection.mirrorCamera;
          const targetMesh = (this.vanityModel && this.vanityModel.mirrorGlassMesh) ? this.vanityModel.mirrorGlassMesh : this.mirrorGlassMesh;
          if (targetMesh && this.vanityModel.reflection.bindMirrorMesh) {
            this.vanityModel.reflection.bindMirrorMesh(targetMesh, THREE);
          }
          if (this.vanityModel.lowerMirrorGlassMesh && this.vanityModel.reflection.bindMirrorMesh) {
            this.vanityModel.reflection.bindMirrorMesh(this.vanityModel.lowerMirrorGlassMesh, THREE);
          }
          return;
        }

        const activeMesh = this.mirrorGlassMesh;
        const mirrorRes = isMobileDevice ? 512 : 1024;
        if (typeof window !== 'undefined' && window.WoobiVanity && window.WoobiVanity.MirrorReflection && activeMesh) {
          this.standaloneReflection = new window.WoobiVanity.MirrorReflection({ resolution: mirrorRes });
          this.standaloneReflection.init(THREE, this.scene, activeMesh);
          this.mirrorRenderTarget = this.standaloneReflection.renderTarget;
          this.mirrorCamera = this.standaloneReflection.mirrorCamera;
          return;
        }

        const renderFormat = (typeof THREE.RGBAFormat !== 'undefined') ? THREE.RGBAFormat : (THREE.RGBFormat || 1022);
        this.mirrorRenderTarget = new THREE.WebGLRenderTarget(mirrorRes, mirrorRes, {
          format: renderFormat,
          generateMipmaps: false,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter
        });

        this.mirrorCamera = new THREE.PerspectiveCamera(34, 0.62, 0.15, 40);
        this.mirrorCamera.position.set(1.15, 1.65, -2.80);
        this.mirrorCamera.lookAt(0, 1.15, 0);
        this.scene.add(this.mirrorCamera);

        if (this.mirrorGlassMesh) {
          if (this.mirrorRenderTarget && this.mirrorRenderTarget.texture) {
            this.mirrorGlassMesh.material = new THREE.MeshBasicMaterial({
              map: this.mirrorRenderTarget.texture,
              toneMapped: false
            });
          } else {
            this.mirrorGlassMesh.material = this.getBoutiqueMirrorMaterial(THREE);
          }
        }
        if (this.lowerMirrorGlassMesh && this.mirrorGlassMesh) {
          this.lowerMirrorGlassMesh.material = this.mirrorGlassMesh.material;
        }
      } catch (err) {
        console.warn('Studio3D: Mirror render target fallback active', err);
      }
    }

    /**
     * Mouse, Touch, Drag-to-Rotate & Zoom Handlers
     */
    setupInteractionHandlers() {
      const el = this.canvas;
      if (!el) return;

      if (this.cameraController) {
        // Interactions are managed cleanly by CameraController and detached upon destroy()
        return;
      }

      // Mouse Drag
      el.addEventListener('mousedown', (e) => {
        this.isPointerDown = true;
        this.hasDragged = false;
        this.pointerStartX = e.clientX;
        this.pointerStartY = e.clientY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.isPointerDown) return;
        const deltaX = e.clientX - this.lastPointerX;
        const deltaY = e.clientY - this.lastPointerY;

        if (Math.abs(deltaX) > 3 || Math.abs(deltaY) > 3) {
          this.hasDragged = true;
        }

        // Horizontal rotation around avatar (responsive, low-latency tracking)
        this.targetRotationY += deltaX * 0.016;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      });

      window.addEventListener('mouseup', (e) => {
        if (!this.isPointerDown) return;
        this.isPointerDown = false;
        if (!this.hasDragged) {
          this.handleCanvasClick(e.clientX, e.clientY);
        }
      });

      // Touch Drag & Pinch-to-Zoom
      el.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          this.isPointerDown = true;
          this.hasDragged = false;
          this.pointerStartX = e.touches[0].clientX;
          this.pointerStartY = e.touches[0].clientY;
          this.lastPointerX = e.touches[0].clientX;
          this.lastPointerY = e.touches[0].clientY;
          this.rotationVelocityY = 0;
        } else if (e.touches.length === 2) {
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          this.pinchStartDist = Math.hypot(dx, dy);
        }
      }, { passive: true });

      window.addEventListener('touchmove', (e) => {
        if (e.touches.length === 1 && this.isPointerDown) {
          const deltaX = e.touches[0].clientX - this.lastPointerX;
          const deltaY = e.touches[0].clientY - this.lastPointerY;

          if (Math.abs(deltaX) > 1 || Math.abs(deltaY) > 1) {
            this.hasDragged = true;
          }

          const rotStep = deltaX * 0.020;
          this.targetRotationY += rotStep;
          this.rotationVelocityY = rotStep;
          this.lastPointerX = e.touches[0].clientX;
          this.lastPointerY = e.touches[0].clientY;
        } else if (e.touches.length === 2) {
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          const dist = Math.hypot(dx, dy);
          const diff = dist - this.pinchStartDist;

          this.cameraZoomFactor = Math.max(0.7, Math.min(1.0, this.cameraZoomFactor - diff * 0.002));
          this.pinchStartDist = dist;
        }
      }, { passive: true });

      window.addEventListener('touchend', (e) => {
        if (!this.isPointerDown) return;
        this.isPointerDown = false;
        if (!this.hasDragged && e.changedTouches && e.changedTouches.length > 0) {
          this.handleCanvasClick(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
        }
      });

      // Mouse Wheel Zoom
      el.addEventListener('wheel', (e) => {
        e.preventDefault();
        const zoomDelta = e.deltaY * 0.001;
        this.cameraZoomFactor = Math.max(0.7, Math.min(1.0, this.cameraZoomFactor + zoomDelta));
      }, { passive: false });

      // Resize Listener
      window.addEventListener('resize', () => {
        this.onResize();
      });
    }

    /**
     * Intercepts pointerdown on 3D canvas: if touching a hanging garment, directly initiates drag
     */
    handlePointerDown(clientX, clientY) {
      if (!this.canvas || !this.camera || !this.scene || !this.raycaster || !this.mouse) return false;
      const rect = this.canvas.getBoundingClientRect();
      const relX = (clientX - rect.left) / (rect.width || 1);
      // Wardrobe is situated on the left (relX < 0.42). Skip heavy raycasting when touching mannequin or center stage
      if (relX > 0.42) return false;
      this.mouse.x = (relX * 2) - 1;
      this.mouse.y = -((clientY - rect.top) / (rect.height || 1)) * 2 + 1;
      this.raycaster.setFromCamera(this.mouse, this.camera);
      const intersects = this.raycaster.intersectObjects(this.interactiveObjects, true);
      for (const hit of intersects) {
        let candidate = hit.object;
        while (candidate && !candidate.userData?.interactiveType && candidate.parent) {
          candidate = candidate.parent;
        }
        if (candidate && candidate.userData?.interactiveType === 'wardrobe_garment') {
          if (window.app && typeof window.app.start3DGarmentDrag === 'function') {
            window.app.start3DGarmentDrag(candidate.userData, clientX, clientY);
            return true;
          }
        }
      }
      return false;
    }

    /**
     * Handles Raycast selection on wardrobe & vanity 3D objects
     */
    handleCanvasClick(clientX, clientY) {
      if (!this.canvas || !this.camera || !this.scene || !this.raycaster || !this.mouse) return;

      // 1. First priority: Check direct mannequin body zone hit (tops, bottoms, shoes, accessories)
      const mannequinZone = this.raycastMannequinZone(clientX, clientY);
      if (mannequinZone) {
        if (window.app && typeof window.app.openBodyPartWardrobeCard === 'function') {
          window.app.openBodyPartWardrobeCard(mannequinZone);
        }
        return;
      }

      // 2. Raycast camera controller interactive objects (wardrobe garments, mirrors, etc.)
      if (this.cameraController && typeof this.cameraController.raycastClick === 'function') {
        const hit = this.cameraController.raycastClick(clientX, clientY, this.canvas, this.interactiveObjects, (type, userData) => {
          if (type === 'wardrobe_garment') {
            const cat = userData?.category || 'top';
            const gId = userData?.garmentId || 'navy_shirt';
            this.equipGarment(cat, gId);
            this.setCameraState('STUDIO_OVERVIEW');
            if (window.app && typeof window.app.showToast === 'function') {
              window.app.showToast(`✦ ${userData?.name || 'Garment'} equipped on your mannequin! ♡`);
            }
            const sparkles = document.getElementById('serenSparkles');
            if (sparkles) {
              sparkles.classList.add('active');
              setTimeout(() => { sparkles.classList.remove('active'); }, 1400);
            }
            if (window.app && typeof window.app.start3DGarmentDrag === 'function') {
              window.app.start3DGarmentDrag(userData, clientX, clientY);
            }
            return;
          }
          if (type === 'mannequin_zone') {
            if (window.app && typeof window.app.openBodyPartWardrobeCard === 'function') {
              window.app.openBodyPartWardrobeCard(userData?.zone || 'tops');
            }
            return;
          }
          if (typeof this.onObjectClick === 'function') {
            this.onObjectClick(type, userData);
          } else if (window.app && typeof window.app.serenInteract === 'function') {
            window.app.serenInteract(type, userData);
          }
        });
        if (hit) return;
      }

      if (chosenObj && chosenObj.userData.interactiveType) {
        const type = chosenObj.userData.interactiveType;
        if (type === 'wardrobe_garment') {
          const cat = chosenObj.userData.category || 'top';
          const gId = chosenObj.userData.garmentId || 'navy_shirt';
          this.equipGarment(cat, gId);
          this.setCameraState('STUDIO_OVERVIEW');
          if (window.app && typeof window.app.showToast === 'function') {
            window.app.showToast(`✦ ${chosenObj.userData.name || 'Garment'} equipped on your mannequin! ♡`);
          }
          const sparkles = document.getElementById('serenSparkles');
          if (sparkles) {
            sparkles.classList.add('active');
            setTimeout(() => { sparkles.classList.remove('active'); }, 1400);
          }
          if (window.app && typeof window.app.start3DGarmentDrag === 'function') {
            window.app.start3DGarmentDrag(chosenObj.userData, clientX, clientY);
          }
          return;
        }
        if (type === 'mannequin_zone') {
          if (window.app && typeof window.app.openBodyPartWardrobeCard === 'function') {
            window.app.openBodyPartWardrobeCard(chosenObj.userData?.zone || 'tops');
          }
          return;
        }
        if (typeof this.onObjectClick === 'function') {
          this.onObjectClick(type, chosenObj.userData);
        } else if (window.app && typeof window.app.serenInteract === 'function') {
          window.app.serenInteract(type, chosenObj.userData);
        }
      }

      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.mouse, this.camera);
      const intersects = this.raycaster.intersectObjects(this.interactiveObjects, true);

      if (intersects.length > 0) {
        let chosenObj = null;
        for (const hit of intersects) {
          let candidate = hit.object;
          while (candidate && !candidate.userData?.interactiveType && candidate.parent) {
            candidate = candidate.parent;
          }
          if (candidate && candidate.userData?.interactiveType === 'wardrobe_garment') {
            chosenObj = candidate;
            break;
          }
        }
        if (!chosenObj) {
          let first = intersects[0].object;
          while (first && !first.userData?.interactiveType && first.parent) {
            first = first.parent;
          }
          chosenObj = first;
        }

        if (chosenObj && chosenObj.userData?.interactiveType) {
          const type = chosenObj.userData.interactiveType;
          if (type === 'wardrobe_garment') {
            const cat = chosenObj.userData.category || 'top';
            const gId = chosenObj.userData.garmentId || 'navy_shirt';
            this.equipGarment(cat, gId);
            this.setCameraState('STUDIO_OVERVIEW');
            if (window.app && typeof window.app.showToast === 'function') {
              window.app.showToast(`✦ ${chosenObj.userData.name || 'Garment'} equipped on your mannequin! ♡`);
            }
            const sparkles = document.getElementById('serenSparkles');
            if (sparkles) {
              sparkles.classList.add('active');
              setTimeout(() => { sparkles.classList.remove('active'); }, 1400);
            }
            if (window.app && typeof window.app.start3DGarmentDrag === 'function') {
              window.app.start3DGarmentDrag(chosenObj.userData, clientX, clientY);
            }
            return;
          }
          if (type === 'mannequin_zone') {
            if (window.app && typeof window.app.openBodyPartWardrobeCard === 'function') {
              window.app.openBodyPartWardrobeCard(chosenObj.userData?.zone || 'tops');
            }
            return;
          }
          if (typeof this.onObjectClick === 'function') {
            this.onObjectClick(type, chosenObj.userData);
          } else if (window.app && typeof window.app.serenInteract === 'function') {
            window.app.serenInteract(type, chosenObj.userData);
          }
        }
      }
    }

    /**
     * Raycast directly to test if a click hits a mannequin body zone
     */
    raycastMannequinZone(clientX, clientY) {
      if (!this.canvas || !this.camera || !this.raycaster) return null;
      const rect = this.canvas.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
        return null;
      }
      const mouse = new THREE.Vector2(
        ((clientX - rect.left) / (rect.width || 1)) * 2 - 1,
        -((clientY - rect.top) / (rect.height || 1)) * 2 + 1
      );
      this.raycaster.setFromCamera(mouse, this.camera);

      // 1. First priority: Raycast explicit mannequin zone hitboxes
      const hitboxes = (this.interactiveObjects || []).filter(o => o && o.userData?.interactiveType === 'mannequin_zone');
      if (hitboxes.length > 0) {
        const hits = this.raycaster.intersectObjects(hitboxes, true);
        if (hits.length > 0) {
          return hits[0].object.userData?.zone || 'tops';
        }
      }

      // 2. Direct avatar mesh raycast (GLTF model, clothing meshes, sculpted meshes)
      // Always read the live gltfAvatarGroup from avatarModel since it may be updated after gender switch
      const liveGltf = (this.avatarModel && this.avatarModel.gltfAvatarGroup) || this.gltfAvatarGroup;
      const avatarTarget = this.avatarRoot || liveGltf || this.sculptedAvatarGroup;
      if (avatarTarget) {
        const avatarHits = this.raycaster.intersectObjects([avatarTarget], true);
        if (avatarHits.length > 0) {
          for (const hit of avatarHits) {
            let candidate = hit.object;
            const cName = candidate.name || '';
            if (cName.includes('Top') || cName.includes('Shirt') || cName.includes('Sweater')) return 'tops';
            if (cName.includes('Bottom') || cName.includes('Pants') || cName.includes('Skirt') || cName.includes('Trousers')) return 'bottoms';
            if (cName.includes('Footwear') || cName.includes('Shoes') || cName.includes('Sneaker') || cName.includes('Sole')) return 'shoes';
            if (cName.includes('Head') || cName.includes('Hair') || cName.includes('Eye')) return 'accessories';
            while (candidate && !candidate.userData?.interactiveType && candidate.parent && candidate !== avatarTarget) {
              candidate = candidate.parent;
            }
            if (candidate?.userData?.interactiveType === 'mannequin_zone') {
              return candidate.userData.zone || 'tops';
            }
          }
          const hitPt = avatarHits[0].point;
          const localY = this.avatarRoot ? this.avatarRoot.worldToLocal(hitPt.clone()).y : hitPt.y;
          if (localY >= 1.40) return 'accessories';
          if (localY >= 0.80) return 'tops';
          if (localY >= 0.22) return 'bottoms';
          return 'shoes';
        }
      }
      return null;
    }

    /**
     * Sets Camera Viewpoint Preset with smooth interpolation
     */
    setCameraState(stateName) {
      if (this.cameraController && typeof this.cameraController.setCameraPreset === 'function') {
        const ok = this.cameraController.setCameraPreset(stateName);
        if (ok) {
          this.currentCameraState = stateName;
          return;
        }
      }
      const states = this.cameraStates || CAMERA_STATES;
      if (states && states[stateName]) {
        this.currentCameraState = stateName;
        if (this.targetCameraPos && states[stateName].position) {
          this.targetCameraPos.copy(states[stateName].position);
        }
        if (this.targetCameraLookAt && states[stateName].target) {
          this.targetCameraLookAt.copy(states[stateName].target);
        }
      }
    }

    /**
     * Avatar Customization API: Skin Tone
     */
    setSkinTone(hex) {
      this.avatarConfig.skinTone = hex;
      if (this.avatarController && typeof this.avatarController.setSkinTone === 'function') {
        this.avatarController.setSkinTone(hex);
        return;
      }
      const col = new THREE.Color(hex);
      this.skinMaterials.forEach(mat => {
        if (mat) {
          mat.color.copy(col);
          mat.needsUpdate = true;
        }
      });
      this.savePreferences();
    }

    /**
     * Avatar Customization API: Hair Color
     */
    setHairColor(hex) {
      this.avatarConfig.hairColor = hex;
      if (this.avatarController && typeof this.avatarController.setHairColor === 'function') {
        this.avatarController.setHairColor(hex);
        return;
      }
      const col = new THREE.Color(hex);
      this.hairMaterials.forEach(mat => {
        if (mat) {
          mat.color.copy(col);
          mat.needsUpdate = true;
        }
      });
      this.savePreferences();
    }

    /**
     * Avatar Customization API: Hairstyle
     */
    setHairstyle(styleName) {
      this.avatarConfig.hairStyle = styleName;
      if (this.avatarController && typeof this.avatarController.setHairstyle === 'function') {
        this.avatarController.setHairstyle(styleName);
        return;
      }
      this.savePreferences();
    }

    /**
     * Avatar Customization API: Body Proportions & Silhouette
     */
    setBodyProportions(preset) {
      this.avatarConfig.proportions = preset;
      if (this.avatarController && typeof this.avatarController.setBodyProportions === 'function') {
        this.avatarController.setBodyProportions(preset);
      }
      this.updateBodyMeshScale();
      this.savePreferences();
    }

    /**
     * Avatar Customization API: Body Fat & Composition Adjustment
     * Adjusts body cross-sectional girth (X & Z) smoothly while maintaining elevation
     */
    setBodyFat(val) {
      const num = Math.max(0, Math.min(100, parseFloat(val) || 0));
      this.avatarConfig.bodyFat = num;
      if (this.avatarController && typeof this.avatarController.setBodyComposition === 'function') {
        this.avatarController.setBodyComposition({ bodyFat: num });
      }
      this.updateBodyMeshScale();
      this.savePreferences();
      return num;
    }

    setWaistDefinition(val) {
      const num = Math.max(0, Math.min(100, parseFloat(val) || 0));
      this.avatarConfig.waistDefinition = num;
      if (this.avatarController && typeof this.avatarController.setBodyComposition === 'function') {
        this.avatarController.setBodyComposition({ waistDefinition: num });
      }
      this.updateBodyMeshScale();
      this.savePreferences();
      return num;
    }

    updateBodyMeshScale() {
      const isMale = (this.avatarConfig.gender === 'masculine' || this.avatarConfig.gender === 'male');
      const anatomy = this.avatarConfig.anatomy ? (isMale ? this.avatarConfig.anatomy.male : this.avatarConfig.anatomy.female) : null;

      const baseHeight = isMale ? 1.80 : 1.70;
      const baseWeight = isMale ? 78 : 58;
      const height = (anatomy && typeof anatomy.height === 'number') ? anatomy.height : baseHeight;
      const weight = (anatomy && typeof anatomy.weight === 'number') ? anatomy.weight : baseWeight;

      const scaleY = height / baseHeight;
      const scaleXZ = Math.sqrt(weight / (baseWeight * Math.max(0.5, scaleY)));

      const preset = this.avatarConfig.proportions || (isMale ? 'athletic' : 'slim_fit');
      let baseScaleX = 1.0;
      let baseScaleY = 1.0;
      let baseScaleZ = 1.0;

      switch (preset) {
        case 'slim_fit':
          baseScaleX = 0.92;
          baseScaleY = 1.02;
          baseScaleZ = 0.90;
          break;
        case 'petite':
          baseScaleX = 0.94;
          baseScaleY = 0.94;
          baseScaleZ = 0.94;
          break;
        case 'tall':
          baseScaleX = 0.98;
          baseScaleY = 1.06;
          baseScaleZ = 0.98;
          break;
        case 'athletic':
          baseScaleX = 1.05;
          baseScaleY = 1.02;
          baseScaleZ = 1.04;
          break;
        case 'curvy':
          baseScaleX = 1.08;
          baseScaleY = 1.00;
          baseScaleZ = 1.08;
          break;
        default:
          baseScaleX = 1.00;
          baseScaleY = 1.00;
          baseScaleZ = 1.00;
      }

      const fat = typeof this.avatarConfig.bodyFat === 'number' ? this.avatarConfig.bodyFat : (isMale ? 20 : 25);
      const fatMultiplier = 0.88 + (fat / 100) * 0.32;

      const waist = (anatomy && typeof anatomy.waist === 'number')
        ? anatomy.waist
        : (typeof this.avatarConfig.waistDefinition === 'number' ? this.avatarConfig.waistDefinition : 70);
      const waistMultiplier = isMale ? 1.0 : (1.08 - (waist / 100) * 0.16);

      const finalScaleX = baseScaleX * scaleXZ * fatMultiplier;
      const finalScaleZ = baseScaleZ * scaleXZ * fatMultiplier;
      const finalScaleY = baseScaleY * scaleY;

      if (this.avatarRoot) {
        this.avatarRoot.scale.set(finalScaleX, finalScaleY, finalScaleZ);
        this.avatarRoot.position.y = 0.080;
      }

      if (this.gltfAvatarGroup) {
        const offsetY = this.gltfAvatarGroup.userData?.groundOffsetY || 0;
        const offsetX = this.gltfAvatarGroup.userData?.centerOffsetX || 0;
        const offsetZ = this.gltfAvatarGroup.userData?.centerOffsetZ || 0;
        this.gltfAvatarGroup.position.set(offsetX, offsetY, offsetZ);
      }

      this.updateAnatomy();
    }

    /**
     * Avatar Customization API: Gender Presentation (Swaps Female / Male Mannequin)
     */
    setGenderPresentation(gender) {
      const isMale = (gender === 'masculine' || gender === 'male');
      const targetGender = isMale ? 'male' : 'female';
      this.avatarConfig.gender = targetGender;

      if (isMale) {
        this.loadMannequin('male');
        this.setBodyProportions('athletic');
      } else {
        this.loadMannequin('female');
        this.setBodyProportions('slim_fit');
      }

      if (this.avatarController && typeof this.avatarController.setGenderPresentation === 'function') {
        this.avatarController.setGenderPresentation(gender);
      }

      this.buildAnatomicalFeatures(targetGender);
      this.updateBodyMeshScale();
      this.savePreferences();
    }

    /**
     * Model Display Mode: Stylized Avatar vs. Astra Tailoring Mannequin
     */
    setModelType(type) {
      this.avatarConfig.modelType = type;
      if (type === 'mannequin_female' || type === 'female_mannequin') {
        this.loadMannequin('female');
      } else if (type === 'mannequin_male' || type === 'male_mannequin') {
        this.loadMannequin('male');
      } else {
        // Return to standard avatar
        if (this.gltfAvatarGroup && this.avatarRoot) {
          this.avatarRoot.remove(this.gltfAvatarGroup);
          this.gltfAvatarGroup = null;
        }
        if (this.sculptedAvatarGroup) {
          this.sculptedAvatarGroup.visible = true;
        }
        this.activeAvatarType = 'sculpted';
        this.avatarConfig.modelType = 'avatar';
        this.loadRiggedAvatarGLB();
        this.buildAnatomicalFeatures(this.avatarConfig.gender || 'female');
        this.savePreferences();
      }
    }

    /**
     * Smoothly rotates the active avatar/mannequin to an exact target yaw angle (in radians)
     */
    setAvatarRotation(rad) {
      this.targetRotationY = Number(rad) || 0;
    }

    /**
     * Creates matching warm porcelain PBR material for seamless anatomical blending
     */
    createPorcelainAnatomyMaterial() {
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(0xD9CDBC), // Warm Ivory matching Astra
        roughness: 0.74,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      });

      if (this.gltfAvatarGroup) {
        this.gltfAvatarGroup.traverse((child) => {
          if (child.isMesh && child.material && !child.material.map) {
            mat.color.copy(child.material.color);
            mat.roughness = child.material.roughness;
            mat.metalness = child.material.metalness;
          }
        });
      }
      return mat;
    }

    /**
     * Ensures clean, properly fitted basic underwear presentation
     * Male: plain boxer briefs
     * Female: full-coverage briefs & matching bra
     */
    buildMannequinUndergarments(targetGender = 'female') {
      if (!this.gltfAvatarGroup) return;

      const isMale = (targetGender === 'male' || targetGender === 'masculine');

      // Style and configure undergarment meshes with realistic PBR fabric material
      const fabricColor = new THREE.Color(0x222428); // Refined neutral matte charcoal
      this.gltfAvatarGroup.traverse((child) => {
        if (child.isMesh && (child.name === 'Woobi_Female_Brassiere' || child.name === 'Woobi_Female_Briefs' || child.name === 'Woobi_Male_Underwear')) {
          child.visible = true;
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            // Clone material if not already cloned to isolate undergarment styling from body/clothing
            if (Array.isArray(child.material)) {
              child.material = child.material.map((mat) => {
                const cloned = mat.isClonedUnderwear ? mat : mat.clone();
                cloned.isClonedUnderwear = true;
                cloned.color.copy(fabricColor);
                cloned.roughness = 0.78;
                cloned.metalness = 0.0;
                return cloned;
              });
            } else {
              if (!child.material.isClonedUnderwear) {
                child.material = child.material.clone();
                child.material.isClonedUnderwear = true;
              }
              child.material.color.copy(fabricColor);
              child.material.roughness = 0.78;
              child.material.metalness = 0.0;
            }
          }
        }
      });
    }

    /**
     * Builds and attaches natural features.
     * Mannequins natively feature understated, graceful, natural contours.
     * Guarantees zero unnatural muscle bumps, zero crude additions, and zero z-fighting.
     */
    buildAnatomicalFeatures(gender = 'female') {
      const isMale = (gender === 'male' || gender === 'masculine');
      const targetGender = isMale ? 'male' : 'female';

      // Clean up previous anatomical group to guarantee zero extraneous objects
      if (this.anatomicalGroup) {
        if (this.avatarRoot) {
          this.avatarRoot.remove(this.anatomicalGroup);
        }
        this.anatomicalGroup.traverse((child) => {
          if (child.isMesh) {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
              if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
              else child.material.dispose();
            }
          }
        });
        this.anatomicalGroup = null;
        this.anatomicalMeshes = {};
      }

      this.buildMannequinUndergarments(targetGender);
      this.updateAnatomy();
    }

    /**
     * Guarantees that the 3D mannequin mesh remains smooth, natural, and pristine.
     * Preserves imported photorealistic GLTF mannequin meshes without procedural vertex deformation.
     */
    applyAnatomicalVertexMorphs() {
      // Photorealistic imported GLTF mannequins must retain their pristine mesh geometry.
      // Proportions and organic silhouette adjustments are handled via updateBodyMeshScale().
      return;
    }

    /**
     * Synchronizes natural mannequin geometry and proportions
     */
    updateAnatomy() {
      this.applyAnatomicalVertexMorphs();
    }

    /**
     * Sets specific sizing parameters (height, weight, waist) and updates whole-body scaling
     */
    setAnatomy(key, val, gender = null) {
      const g = gender || (this.avatarConfig.gender === 'masculine' || this.avatarConfig.gender === 'male' ? 'male' : 'female');
      if (!this.avatarConfig.anatomy) {
        this.avatarConfig.anatomy = {
          female: { waist: 70, height: 1.70, weight: 58 },
          male: { waist: 70, height: 1.80, weight: 78 }
        };
      }
      if (!this.avatarConfig.anatomy[g]) {
        this.avatarConfig.anatomy[g] = {};
      }
      this.avatarConfig.anatomy[g][key] = parseFloat(val);
      this.updateAnatomy();
      this.updateBodyMeshScale();
      try {
        localStorage.removeItem('seren_avatar_prefs');
        localStorage.removeItem('seren_avatar_prefs_v2');
      } catch (_) { }
      this.savePreferences();
    }

    /**
     * Resets avatar anatomy, proportions, and body shape to pristine natural mannequin shape
     */
    resetAnatomyToNormal() {
      const isMale = (this.avatarConfig.gender === 'masculine' || this.avatarConfig.gender === 'male');
      this.avatarConfig.anatomy = {
        female: { waist: 70, height: 1.70, weight: 58 },
        male: { waist: 70, height: 1.80, weight: 78 }
      };
      this.avatarConfig.proportions = isMale ? 'athletic' : 'slim_fit';
      this.avatarConfig.bodyFat = isMale ? 20 : 25;
      this.avatarConfig.waistDefinition = 70;

      this.updateAnatomy();
      this.updateBodyMeshScale();
      try {
        localStorage.removeItem('seren_avatar_prefs');
        localStorage.removeItem('seren_avatar_prefs_v2');
        localStorage.removeItem('seren_avatar_prefs_v3');
      } catch (_) { }
      this.savePreferences();
    }

    /**
     * Loads Astra Mannequin (Female or Male)
     */
    loadMannequin(gender = 'female') {
      if (typeof THREE.GLTFLoader === 'undefined') return;

      const isMale = (gender === 'male' || gender === 'masculine');
      const targetGender = isMale ? 'male' : 'female';
      this.avatarConfig.gender = targetGender;

      const loader = new THREE.GLTFLoader();
      const urls = isMale
        ? [
          '3D - Mannequin By Astra/Final Male and Female mannique Outputs/Male_Mannique.glb',
          'avatar_male.glb',
          'assets/models/avatar_male.glb'
        ]
        : [
          '3D - Mannequin By Astra/Final Male and Female mannique Outputs/Femal_Mannique.glb',
          'avatar_female.glb',
          'assets/models/avatar_female.glb',
          'seren_avatar.glb'
        ];

      const tryLoad = (idx) => {
        if (idx >= urls.length) return;
        const rawUrl = urls[idx];
        const url = rawUrl + (rawUrl.includes('?') ? '&' : '?') + 'v=20261125_fast_butter_v6';
        loader.load(
          url,
          (gltf) => {
            console.log(`Studio3D: Astra ${targetGender} mannequin loaded successfully from`, url);
            const model = gltf.scene;

            // Remove existing gltfAvatarGroup if present
            if (this.gltfAvatarGroup && this.avatarRoot) {
              this.avatarRoot.remove(this.gltfAvatarGroup);
            }

            // 1. Calculate raw model bounding box and dimensions
            const rawBox = new THREE.Box3().setFromObject(model);
            const rawSize = new THREE.Vector3();
            rawBox.getSize(rawSize);

            // 2. Proportional runway scaling:
            // Standard female runway mannequin is ~1.75m, male is ~1.85m.
            let targetScale = 0.96;
            if (rawSize.y > 0.4 && rawSize.y < 1.3) {
              targetScale = (1.75 / rawSize.y) * 0.96;
            } else if (rawSize.y > 2.2) {
              targetScale = (1.85 / rawSize.y) * 0.96;
            }
            model.scale.set(targetScale, targetScale, targetScale);

            // 3. Ground the mannequin feet cleanly at Y = 0 on the stage dais, and center X and Z
            const scaledBox = new THREE.Box3().setFromObject(model);
            const groundOffsetY = -scaledBox.min.y;
            const centerOffsetX = -(scaledBox.min.x + scaledBox.max.x) / 2;
            const centerOffsetZ = -(scaledBox.min.z + scaledBox.max.z) / 2;

            model.position.set(centerOffsetX, groundOffsetY, centerOffsetZ);
            model.userData.groundOffsetY = groundOffsetY;
            model.userData.centerOffsetX = centerOffsetX;
            model.userData.centerOffsetZ = centerOffsetZ;
            model.userData.targetScale = targetScale;

            model.traverse((child) => {
              if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                child.frustumCulled = false;
                // Disable morph targets on mobile to prevent geometry explosion
                if (isMobileDevice && child.geometry) {
                  child.geometry.morphAttributes = {};
                  child.geometry.morphTargetsRelative = false;
                  if (child.morphTargetInfluences) child.morphTargetInfluences = [];
                }

                // Ensure smooth vertex normals exist for flawless PBR lighting
                if (child.geometry && (!child.geometry.attributes.normal || child.geometry.attributes.normal.count === 0)) {
                  child.geometry.computeVertexNormals();
                  if (child.material) {
                    if (Array.isArray(child.material)) child.material.forEach(m => { m.flatShading = false; m.needsUpdate = true; });
                    else { child.material.flatShading = false; child.material.needsUpdate = true; }
                  }
                }
                if (child.material && !child.material._isIsolated) {
                  if (Array.isArray(child.material)) {
                    child.material = child.material.map(m => m.clone());
                    child.material.forEach(m => { m._isIsolated = true; });
                  } else {
                    child.material = child.material.clone();
                    child.material._isIsolated = true;
                  }
                }
                const mats = Array.isArray(child.material) ? child.material : (child.material ? [child.material] : []);
                mats.forEach((mat) => {
                  if (!mat) return;
                  if (mat.map) mat.color = new THREE.Color(0xFFFFFF);
                  mat.roughness = 0.85;
                  mat.metalness = 0.0;
                });
              }
            });

            this.gltfAvatarGroup = model;
            if (this.avatarRoot) {
              this.avatarRoot.add(this.gltfAvatarGroup);
            }
            if (this.avatarModel) {
              this.avatarModel.gltfAvatarGroup = model;
              if (this.avatarModel.animations && typeof this.avatarModel.animations.setGLTFModel === 'function') {
                this.avatarModel.animations.setGLTFModel(this.gltfAvatarGroup);
              }
            }
            if (this.sculptedAvatarGroup) {
              this.sculptedAvatarGroup.visible = false;
            }
            this.activeAvatarType = 'mannequin';
            this.avatarConfig.modelType = `mannequin_${targetGender}`;

            // Build distinct anatomical contours
            this.buildAnatomicalFeatures(targetGender);

            this.updateBodyMeshScale();
            this.savePreferences();

            if (this.features && this.features.tryOn && typeof this.features.tryOn.applyCurrentOutfitToAvatar === 'function') {
              this.features.tryOn.applyCurrentOutfitToAvatar();
            }
          },
          undefined,
          () => tryLoad(idx + 1)
        );
      };

      tryLoad(0);
    }

    /**
     * Avatar Customization API: Toggle Accessories
     */
    toggleAccessory(name, isActive) {
      if (!this.avatarConfig.accessories) this.avatarConfig.accessories = {};
      this.avatarConfig.accessories[name] = isActive;
      if (this.avatarController && typeof this.avatarController.toggleAccessory === 'function') {
        this.avatarController.toggleAccessory(name, isActive);
        return;
      }
      this.savePreferences();
    }

    /**
     * Applies complete avatar configuration
     */
    applyAvatarConfig(cfg) {
      if (!cfg) return;
      if (this.avatarController && typeof this.avatarController.applyAvatarConfig === 'function') {
        this.avatarController.applyAvatarConfig(cfg);
        this.avatarConfig = Object.assign(this.avatarConfig, this.avatarController.avatarConfig);
        return;
      }
      if (cfg.skinTone) this.setSkinTone(cfg.skinTone);
      if (cfg.hairColor) this.setHairColor(cfg.hairColor);
      if (cfg.proportions) this.setBodyProportions(cfg.proportions);
      if (cfg.gender) this.setGenderPresentation(cfg.gender);
    }

    /**
     * Load & Save Preferences via localStorage
     */
    loadSavedPreferences() {
      try {
        const saved = localStorage.getItem('seren_avatar_prefs_v4');
        if (saved) {
          const parsed = JSON.parse(saved);
          this.avatarConfig = Object.assign(this.avatarConfig, parsed);
          this.updateBodyMeshScale();
        }
      } catch (e) {
        console.warn('Studio3D: Could not read avatar prefs from storage', e);
      }
    }

    savePreferences() {
      try {
        localStorage.setItem('seren_avatar_prefs_v4', JSON.stringify(this.avatarConfig));
      } catch (e) {
        console.warn('Studio3D: Could not persist avatar prefs', e);
      }
    }

    /**
     * Initializes 3D Studio Features Module
     */
    initStudioFeatures() {
      if (typeof window !== 'undefined' && window.WoobiStudioFeatures && typeof window.WoobiStudioFeatures.createStudioFeatures === 'function') {
        this.features = window.WoobiStudioFeatures.createStudioFeatures(this);
        if (this.features && this.avatarModel) {
          this.features.setAvatarModel(this.avatarModel);
        }
      }
    }

    /**
     * Equips Garments on Avatar
     */
    equipGarment(category, id, options = {}) {
      this.activeGarments = this.activeGarments || {};
      this.activeGarments[category] = id;
      if (!this.features) {
        this.initStudioFeatures();
      }
      if (this.features && this.avatarModel && (!this.features.avatarModel || this.features.avatarModel !== this.avatarModel)) {
        this.features.setAvatarModel(this.avatarModel);
      }
      if (this.features && this.features.tryOn && typeof this.features.tryOn.equipGarment === 'function') {
        return this.features.tryOn.equipGarment(category, id, options);
      }
      console.log(`Studio3D: Equipped [${category}] -> [${id}]`);
    }

    /**
     * Triggers High Fashion Pose on Avatar
     */
    triggerPose(poseName, durationMs = 600) {
      if (this.features && this.features.animations && typeof this.features.animations.triggerPose === 'function') {
        return this.features.animations.triggerPose(poseName, durationMs);
      }
      console.log(`Studio3D: Triggered pose [${poseName}]`);
    }

    /**
     * Applies User Face Likeness via Free Hybrid Method 2 & 3
     * (Parametric 3D Head Morphing + Seamless UV Texture Synthesis)
     * @param {HTMLImageElement|HTMLCanvasElement|ImageData} imageSource
     * @param {Object} options
     */
    applyUserFace(imageSource, options = {}) {
      if (!this.personalizedAvatarManager) {
        const ManagerClass = (typeof PersonalizedAvatarManager !== 'undefined')
          ? PersonalizedAvatarManager
          : (typeof window !== 'undefined'
            ? (window.PersonalizedAvatarManager ||
              (window.WoobiAvatar && window.WoobiAvatar.PersonalizedAvatarManager) ||
              null)
            : null);
        if (ManagerClass) {
          this.personalizedAvatarManager = new ManagerClass(this);
        }
      }
      if (this.personalizedAvatarManager) {
        options.imageSource = imageSource;
        this.personalizedAvatarManager.lastImageSource = imageSource;
        // UV texture synthesis only — no 3D faceplate overlay (eliminates giant blob artifact)
        const processed = this.personalizedAvatarManager.processFaceImage(imageSource, options.selectedFaceIndex || 0);
        this.personalizedAvatarManager.activeBiometrics = processed.biometrics;
        this.personalizedAvatarManager.activeSkinTone = processed.skinTone;
        // Remove any previously mounted 3D head mesh
        this.personalizedAvatarManager.removePersonalizedHead();
        // Apply hair/eyelash styling from replaceMannequinHead without mounting the 3D plane
        this.personalizedAvatarManager._applyHairAndSkinStyling(options);
        // Composite user face directly into body mesh UV texture
        const success = this.personalizedAvatarManager.synthesizeFaceTexture(imageSource, processed.biometrics, options);
        if (success) {
          this.personalizedAvatarManager.isPersonalized = true;
          return true;
        }
      }

      if (!this.userFaceEngine) {
        const EngineClass = (typeof UserFaceMeshEngine !== 'undefined')
          ? UserFaceMeshEngine
          : (typeof window !== 'undefined'
            ? (window.UserFaceMeshEngine ||
              (window.WoobiAvatarCustomizer && window.WoobiAvatarCustomizer.UserFaceMeshEngine) ||
              (window.WoobiStudioFeatures && window.WoobiStudioFeatures.customizer && window.WoobiStudioFeatures.customizer.UserFaceMeshEngine) ||
              null)
            : null);
        if (EngineClass) {
          this.userFaceEngine = new EngineClass(this);
        }
      }
      if (this.userFaceEngine) {
        return this.userFaceEngine.applyUserFace(imageSource, options);
      }
      return false;
    }

    /**
     * Resets 3D Mannequin Face and Head Geometry to Pristine Default
     */
    resetUserFace() {
      let reset = false;
      if (this.personalizedAvatarManager) {
        reset = this.personalizedAvatarManager.resetToDefaultAvatar() || reset;
      }
      if (this.userFaceEngine) {
        reset = this.userFaceEngine.resetToDefault() || reset;
      }
      return reset;
    }

    /**
     * Window / Container Resize Handler
     */
    onResize() {
      if (!this.container || !this.renderer || !this.camera) return;
      const rect = this.container.getBoundingClientRect();
      const width = Math.round(rect.width || this.container.clientWidth || 390);
      const height = Math.round(rect.height || this.container.clientHeight || 750);

      // Debounce negligible resize fluctuations on mobile to prevent WebGL backbuffer thrashing
      if (this._lastWidth === width && this._lastHeight === height) return;
      this._lastWidth = width;
      this._lastHeight = height;

      if (this.cameraController && typeof this.cameraController.resize === 'function') {
        this.cameraController.resize(width, height);
      } else {
        const aspect = width / height;
        this.camera.aspect = aspect;
        const isPortrait = aspect < 0.75;
        const baseFov = isPortrait ?
          this.cameraStates[this.currentCameraState].fovPortrait :
          this.cameraStates[this.currentCameraState].fovLandscape;

        this.camera.fov = Math.max(this.minFov, Math.min(this.maxFov, baseFov * this.cameraZoomFactor));
        this.camera.updateProjectionMatrix();
      }

      this.renderer.setSize(width, height, false);
      const maxPr = isMobileDevice ? 1.25 : 2.0;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPr));
    }

    /**
     * Keep a prepared studio idle while the welcome dialog still covers it.
     */
    setRenderingPaused(paused) {
      this.renderingPaused = paused;
      if (paused) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      } else if (this.isInitialized && !this.animationFrameId) {
        this.clock.getDelta();
        this.animate();
      }
    }

    /**
     * Main Animation & Render Loop
     */
    animate() {
      this.animationFrameId = null;
      if (this.renderingPaused) return;
      this.animationFrameId = requestAnimationFrame(this.animate);

      // Adaptive mobile throttle: full 60fps during interaction, 30fps only when idle
      if (isMobileDevice) {
        const isInteracting = this.isPointerDown || Math.abs(this.rotationVelocityY || 0) > 0.0004;
        if (!isInteracting) {
          this._mobileFrameSkip = (this._mobileFrameSkip || 0) + 1;
          if (this._mobileFrameSkip % 2 !== 0) return;
        }
      }

      const delta = this.clock.getDelta();
      const time = this.clock.getElapsedTime();

      // Adaptive Mobile GPU Optimization: Throttle shadow recalculation to save fill-rate & battery
      // Mobile GPU Optimization: Freeze dynamic shadow calculation during animation for 60 FPS
      if (isMobileDevice && this.renderer.shadowMap) {
        this.renderer.shadowMap.autoUpdate = false;
      }

      // 0. Stabilized Mannequin Rotation (Natural fluid deceleration, zero lag)
      if (Math.abs(this.rotationVelocityY || 0) > 0.0005 && !this.isPointerDown) {
        this.targetRotationY += this.rotationVelocityY;
        this.rotationVelocityY *= 0.82; // Natural, fluid momentum deceleration
        if (Math.abs(this.rotationVelocityY) < 0.0004) this.rotationVelocityY = 0;
      } else if (!this.isPointerDown) {
        this.rotationVelocityY = 0;
      }

      // 1. Smooth Avatar Rotation Damping & Animations
      if (this.avatarModel && typeof this.avatarModel.update === 'function') {
        if (this.avatarController) {
          this.avatarController.setTargetRotation(this.targetRotationY);
        }
        if (this.avatarModel.animations && this.gltfAvatarGroup && typeof this.avatarModel.animations.setGLTFModel === 'function') {
          this.avatarModel.animations.setGLTFModel(this.gltfAvatarGroup);
        }
        this.avatarModel.update(delta, time);
        if (this.features && typeof this.features.update === 'function') {
          this.features.update(delta, time);
        }
        if (this.avatarModel.animations) {
          this.avatarRotationY = this.avatarModel.animations.avatarRotationY;
        }
      } else {
        const lerpSpeed = 32.0;
        const factor = 1.0 - Math.exp(-lerpSpeed * Math.min(delta || 0.016, 0.1));
        this.avatarRotationY += (this.targetRotationY - this.avatarRotationY) * factor;
        if (this.avatarRoot) {
          this.avatarRoot.rotation.y = this.avatarRotationY;
        }

        // 2. Stable Atelier Mannequin Presence (Eliminates Dizzying Tilt/Swaying)
        const breath = isMobileDevice ? 0 : Math.sin(time * 1.4) * 0.0015;
        const swayZ = 0;
        const swayX = 0;
        const swayY = 0;

        if (this.chestGroup) {
          this.chestGroup.position.y = 1.22 + breath;
        }
        if (this.headGroup) {
          this.headGroup.position.y = 1.54 + breath * 0.5;
          this.headGroup.rotation.z = 0;
          this.headGroup.rotation.x = 0;
        }

        // Animate loaded GLTF human mannequin: Rock-solid poised stance
        if (this.gltfAvatarGroup) {
          this.gltfAvatarGroup.rotation.x = 0;
          this.gltfAvatarGroup.rotation.z = 0;
        }

        // 3. Natural Periodic Eyelid Blinking (disabled on mobile for perf)
        if (!isMobileDevice) this.blinkTimer += delta;
        if (this.blinkTimer > this.nextBlinkTime) {
          this.isBlinking = true;
          this.blinkProgress += delta * 12; // Quick blink motion
          if (this.blinkProgress >= Math.PI) {
            this.isBlinking = false;
            this.blinkProgress = 0;
            this.blinkTimer = 0;
            this.nextBlinkTime = 2.8 + Math.random() * 2.6; // Random interval
          }
        }

        if (this.eyelids && this.eyelids.length > 0) {
          const lidScaleY = this.isBlinking ? Math.sin(this.blinkProgress) * 0.72 : 0.02;
          this.eyelids.forEach(lid => {
            lid.scale.y = Math.max(0.02, lidScaleY);
          });
        }
      }

      // 4. Smooth Camera Transitions & FOV Damping
      if (this.cameraController && typeof this.cameraController.update === 'function') {
        this.cameraController.update(delta);
        this.cameraZoomFactor = this.cameraController.zoomFactor;
      } else {
        let effectivePos = this.targetCameraPos;
        if (this.cameraZoomFactor < 1.0 && this.targetCameraPos && this.currentCameraLookAt) {
          const zoomDelta = this.cameraZoomFactor - 1.0;
          const dollyOffset = zoomDelta * 3.5;
          const dx = this.targetCameraPos.x - this.currentCameraLookAt.x;
          const dy = this.targetCameraPos.y - this.currentCameraLookAt.y;
          const dz = this.targetCameraPos.z - this.currentCameraLookAt.z;
          const len = Math.hypot(dx, dy, dz) || 1.0;
          if (!this._tempEffectivePos && typeof THREE !== 'undefined') this._tempEffectivePos = new THREE.Vector3();
          if (this._tempEffectivePos) {
            this._tempEffectivePos.set(
              this.targetCameraPos.x + (dx / len) * dollyOffset,
              this.targetCameraPos.y + (dy / len) * dollyOffset,
              this.targetCameraPos.z + (dz / len) * dollyOffset
            );
            effectivePos = this._tempEffectivePos;
          }
        }
        const aspect = this.camera.aspect;
        const isPortrait = aspect < 0.75;
        let lookAtTarget = this.targetCameraLookAt;
        if (isPortrait && this.currentCameraState === 'STUDIO_OVERVIEW' && this.targetCameraLookAt) {
          // Compensate for mobile bottom navigation bar (80px), framing the mannequin completely from head to toe
          if (!this._tempLookAtTarget && typeof THREE !== 'undefined') this._tempLookAtTarget = new THREE.Vector3();
          if (this._tempLookAtTarget) {
            this._tempLookAtTarget.set(this.targetCameraLookAt.x, this.targetCameraLookAt.y - 0.16, this.targetCameraLookAt.z);
            lookAtTarget = this._tempLookAtTarget;
          }
        }
        // Fast, responsive camera tracking (Eliminates sluggish floating & motion blur)
        this.camera.position.lerp(effectivePos, 0.28);
        this.currentCameraLookAt.lerp(lookAtTarget, 0.28);
        this.camera.lookAt(this.currentCameraLookAt);

        // 5. Update FOV with responsive damping
        const baseFov = isPortrait ?
          this.cameraStates[this.currentCameraState].fovPortrait :
          this.cameraStates[this.currentCameraState].fovLandscape;
        const effectiveZoom = this.currentCameraState === 'STUDIO_OVERVIEW' ? Math.min(1.0, this.cameraZoomFactor) : this.cameraZoomFactor;
        const targetFov = Math.max(this.minFov, Math.min(this.maxFov, baseFov * effectiveZoom));
        this.camera.fov += (targetFov - this.camera.fov) * 0.28;
        this.camera.updateProjectionMatrix();
      }

      // 5.5. Real-time Classic Wall Clock Movement (Synchronized with Local Time)
      if (this.vanityModel && typeof this.vanityModel.updateClock === 'function') {
        this.vanityModel.updateClock();
      } else if (typeof this.updateStudioClock === 'function') {
        this.updateStudioClock();
      }

      // 6. Fluid Real-time Optical Planar Mirror Rendering (enabled on both desktop & mobile)
      this._mirrorFrameCount = (this._mirrorFrameCount || 0) + 1;
      const isReflectionsDisabled = (this.vanityModel && this.vanityModel.reflection && this.vanityModel.reflection.enabled === false);
      const mirrorInterval = isMobileDevice ? 2 : 1;
      const shouldRenderMirror = !isReflectionsDisabled && (this._mirrorFrameCount % mirrorInterval === 0);

      const activeMirrorMesh = (this.vanityModel && this.vanityModel.mirrorGlassMesh) ? this.vanityModel.mirrorGlassMesh : this.mirrorGlassMesh;
      if (shouldRenderMirror) {
        if (this.vanityModel && this.vanityModel.reflection) {
          this.vanityModel.reflection.update(this.renderer, this.scene, this.camera);
        } else if (this.standaloneReflection) {
          this.standaloneReflection.update(this.renderer, this.scene, this.camera);
        } else if (this.mirrorRenderTarget && this.mirrorCamera && activeMirrorMesh) {
          activeMirrorMesh.visible = false;
          if (this.lowerMirrorGlassMesh) this.lowerMirrorGlassMesh.visible = false;
          this.mirrorCamera.position.set(1.15, 1.65, -2.80);
          this.mirrorCamera.lookAt(0, 1.15, 0); // Looking towards avatar torso from mirror position
          this.mirrorCamera.fov = 34;
          this.mirrorCamera.near = 0.15;
          this.mirrorCamera.far = 40.0;
          if (typeof this.mirrorCamera.updateProjectionMatrix === 'function') {
            this.mirrorCamera.updateProjectionMatrix();
          }

          const currentRenderTarget = this.renderer.getRenderTarget ? this.renderer.getRenderTarget() : null;
          const currentShadowAutoUpdate = this.renderer.shadowMap ? this.renderer.shadowMap.autoUpdate : false;
          if (this.renderer.shadowMap) this.renderer.shadowMap.autoUpdate = false;

          this.renderer.setRenderTarget(this.mirrorRenderTarget);
          this.renderer.clear();
          this.renderer.render(this.scene, this.mirrorCamera);

          if (this.renderer.shadowMap) this.renderer.shadowMap.autoUpdate = currentShadowAutoUpdate;
          if (this.renderer.setRenderTarget) this.renderer.setRenderTarget(currentRenderTarget);

          activeMirrorMesh.visible = true;
          if (this.lowerMirrorGlassMesh) this.lowerMirrorGlassMesh.visible = true;
        }
      }

      // 7. Render Main Viewport
      this.renderer.render(this.scene, this.camera);
    }

    /**
     * Cleanup resources
     */
    destroy() {
      if (this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
      if (this.stageModel) {
        this.stageModel.dispose(this.scene);
      }
      if (this.wardrobeModel) {
        this.wardrobeModel.dispose(this.scene);
      }
      if (this.vanityModel) {
        this.vanityModel.dispose(this.scene);
      }
      if (this.standaloneReflection) {
        this.standaloneReflection.dispose();
        this.standaloneReflection = null;
      }
      if (this.avatarModel) {
        this.avatarModel.dispose(this.scene);
      }
      if (this.lightingModel) {
        this.lightingModel.dispose(this.scene);
      }
      if (this.themeModel) {
        this.themeModel.dispose(this.scene);
      }
      if (this.cameraController) {
        this.cameraController.dispose();
      }
      if (this.features && typeof this.features.dispose === 'function') {
        this.features.dispose();
        this.features = null;
      }
      if (this.renderer) {
        this.renderer.dispose();
        this.renderer = null;
      }
      this.isInitialized = false;
    }
  }

  return new Studio3DEngine();
}));

