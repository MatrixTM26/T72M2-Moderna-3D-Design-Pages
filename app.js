(function () {
    const canvas = document.getElementById("canvas");
    const partIndicator = document.getElementById("part-indicator");
    const partIndexEl = document.getElementById("part-index");
    const partNameEl = document.getElementById("part-name");
    const partSubEl = document.getElementById("part-sub");
    const progressBar = document.getElementById("progress-bar");
    const phaseDots = Array.from(document.querySelectorAll("#phase-dots .dot"));
    const btnZoomIn = document.getElementById("btn-zoom-in");
    const btnZoomOut = document.getElementById("btn-zoom-out");
    const btnReset = document.getElementById("btn-reset");

    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161b15);
    scene.fog = new THREE.FogExp2(0x1a2018, 0.011);

    const camera = new THREE.PerspectiveCamera(
        33,
        window.innerWidth / window.innerHeight,
        0.06,
        220
    );

    function buildStudioEnvMap() {
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x181918);
        const panels = [
            {
                pos: [0, 14, 0],
                rot: [Math.PI / 2, 0, 0],
                w: 30,
                h: 18,
                col: 0xf7f8f7
            },
            {
                pos: [14, 6, 10],
                rot: [0, -Math.PI * 0.72, 0],
                w: 18,
                h: 11,
                col: 0xdcdfdd
            },
            {
                pos: [-15, 5, -8],
                rot: [0, Math.PI * 0.35, 0],
                w: 22,
                h: 10,
                col: 0xb2b6b3
            },
            {
                pos: [0, -10, 0],
                rot: [-Math.PI / 2, 0, 0],
                w: 42,
                h: 42,
                col: 0x262926
            }
        ];
        for (const p of panels) {
            const m = new THREE.Mesh(
                new THREE.PlaneGeometry(p.w, p.h),
                new THREE.MeshBasicMaterial({
                    color: p.col,
                    side: THREE.DoubleSide
                })
            );
            m.position.set(p.pos[0], p.pos[1], p.pos[2]);
            m.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
            envScene.add(m);
        }
        const envRT = pmrem.fromScene(envScene, 0.035);
        scene.environment = envRT.texture;
        pmrem.dispose();
    }
    buildStudioEnvMap();

    function makeNoiseCanvas(size, base, spread, grit) {
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const ctx = c.getContext("2d");
        ctx.fillStyle = `rgb(${base},${base},${base})`;
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < grit; i++) {
            const x = Math.random() * size;
            const y = Math.random() * size;
            const w = 1.5 + Math.random() * 14;
            const h = 1.5 + Math.random() * 14;
            const v = Math.max(
                0,
                Math.min(255, Math.round(base + (Math.random() - 0.5) * spread))
            );
            ctx.fillStyle = `rgba(${v},${v},${v},${0.14 + Math.random() * 0.22})`;
            ctx.fillRect(x, y, w, h);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        return tex;
    }

    function makeArmorTexture() {
        const c = document.createElement("canvas");
        c.width = 1024;
        c.height = 1024;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#77855e";
        ctx.fillRect(0, 0, 1024, 1024);

        for (let i = 0; i < 36; i++) {
            const cx = Math.random() * 1024;
            const cy = Math.random() * 1024;
            const rx = 65 + Math.random() * 160;
            const ry = 45 + Math.random() * 120;
            const ang = Math.random() * Math.PI;
            const col =
                i % 3 === 0
                    ? "rgba(206,198,162,0.82)"
                    : i % 3 === 1
                      ? "rgba(86,98,64,0.72)"
                      : "rgba(110,124,84,0.6)";
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(ang);
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        for (let i = 0; i < 360; i++) {
            const v = Math.floor(40 + Math.random() * 75);
            ctx.fillStyle = `rgba(${v},${v + 6},${Math.max(0, v - 10)},${0.06 + Math.random() * 0.1})`;
            const s = 18 + Math.random() * 110;
            ctx.fillRect(
                Math.random() * 1024,
                Math.random() * 1024,
                s,
                s * (0.4 + Math.random() * 0.9)
            );
        }

        for (let i = 0; i < 4800; i++) {
            const dark = Math.random() > 0.45;
            ctx.fillStyle = dark
                ? "rgba(28,32,22,0.12)"
                : "rgba(218,214,190,0.09)";
            ctx.fillRect(
                Math.random() * 1024,
                Math.random() * 1024,
                1 + Math.random() * 5,
                1.5
            );
        }

        for (let i = 0; i < 24; i++) {
            const y = i * 42.6;
            ctx.fillStyle = "rgba(18,22,14,0.28)";
            ctx.fillRect(0, y, 1024, 1.5);
            ctx.fillStyle = "rgba(220,218,196,0.09)";
            ctx.fillRect(0, y + 1.5, 1024, 1);
        }
        for (let i = 0; i < 16; i++) {
            const x = i * 64;
            ctx.fillStyle = "rgba(18,22,14,0.2)";
            ctx.fillRect(x, 0, 1, 1024);
        }

        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 2);
        tex.anisotropy = 8;
        return tex;
    }

    function makeCastBumpTexture() {
        const c = document.createElement("canvas");
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "rgb(128,128,128)";
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 14000; i++) {
            const v = Math.floor(82 + Math.random() * 94);
            ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
            const r = 1 + Math.random() * 2.3;
            ctx.fillRect(Math.random() * 512, Math.random() * 512, r, r);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(4, 4);
        return tex;
    }

    function makeGrilleTexture() {
        const c = document.createElement("canvas");
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#060706";
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = "#6a6e6c";
        for (let x = 0; x < 256; x += 6) {
            ctx.fillRect(x, 0, 2.2, 256);
        }
        ctx.fillStyle = "#2d302e";
        for (let y = 0; y < 256; y += 10) {
            ctx.fillRect(0, y, 256, 2.2);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2.5, 1.5);
        tex.anisotropy = 6;
        return tex;
    }

    function makeGroundTexture() {
        const c = document.createElement("canvas");
        c.width = 1024;
        c.height = 1024;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#1a2a15";
        ctx.fillRect(0, 0, 1024, 1024);

        for (let i = 0; i < 4800; i++) {
            const r = 13 + Math.floor(Math.random() * 22);
            const g = 28 + Math.floor(Math.random() * 44);
            const b = 11 + Math.floor(Math.random() * 19);
            ctx.fillStyle = `rgba(${r},${g},${b},${0.18 + Math.random() * 0.28})`;
            const s = 5 + Math.random() * 38;
            ctx.fillRect(
                Math.random() * 1024,
                Math.random() * 1024,
                s,
                s * (0.4 + Math.random() * 0.8)
            );
        }
        for (let i = 0; i < 12000; i++) {
            const bright = Math.random() > 0.42;
            ctx.fillStyle = bright
                ? "rgba(64,98,48,0.28)"
                : "rgba(10,18,8,0.34)";
            ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 4);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(18, 18);
        tex.anisotropy = 8;
        return tex;
    }

    function makeContactShadowTexture() {
        const c = document.createElement("canvas");
        c.width = 256;
        c.height = 512;
        const ctx = c.getContext("2d");
        ctx.clearRect(0, 0, 256, 512);
        const grad = ctx.createRadialGradient(128, 256, 40, 128, 256, 220);
        grad.addColorStop(0, "rgba(0,0,0,0.68)");
        grad.addColorStop(0.6, "rgba(0,0,0,0.32)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 512);
        return new THREE.CanvasTexture(c);
    }

    function makeSmokeTexture() {
        const c = document.createElement("canvas");
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext("2d");
        const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
        grad.addColorStop(0, "rgba(244,246,244,0.95)");
        grad.addColorStop(0.4, "rgba(164,167,165,0.62)");
        grad.addColorStop(0.75, "rgba(92,94,92,0.22)");
        grad.addColorStop(1, "rgba(40,40,40,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    }

    function makeFireTexture() {
        const c = document.createElement("canvas");
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext("2d");
        const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
        grad.addColorStop(0, "rgba(255,252,220,1)");
        grad.addColorStop(0.26, "rgba(255,214,32,0.96)");
        grad.addColorStop(0.62, "rgba(235,54,8,0.8)");
        grad.addColorStop(1, "rgba(110,0,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    }

    const armorTex = makeArmorTexture();
    const bumpTex = makeNoiseCanvas(512, 128, 95, 5200);
    bumpTex.repeat.set(3, 3);
    const castBump = makeCastBumpTexture();
    const grilleTex = makeGrilleTexture();
    const groundTex = makeGroundTexture();
    const groundBump = makeNoiseCanvas(512, 128, 130, 7200);
    groundBump.repeat.set(18, 18);
    const smokeTex = makeSmokeTexture();
    const fireTex = makeFireTexture();

    const matArmor = new THREE.MeshStandardMaterial({
        color: 0xdce0cc,
        map: armorTex,
        bumpMap: bumpTex,
        bumpScale: 0.015,
        roughness: 0.6,
        metalness: 0.42
    });

    const matCastTurret = new THREE.MeshStandardMaterial({
        color: 0xcbd1bc,
        map: armorTex,
        bumpMap: castBump,
        bumpScale: 0.026,
        roughness: 0.66,
        metalness: 0.4
    });

    const matArmorDark = new THREE.MeshStandardMaterial({
        color: 0x6e755e,
        map: armorTex,
        bumpMap: bumpTex,
        bumpScale: 0.015,
        roughness: 0.68,
        metalness: 0.4
    });

    const matArmorLight = new THREE.MeshStandardMaterial({
        color: 0xb8be9f,
        map: armorTex,
        bumpMap: bumpTex,
        bumpScale: 0.012,
        roughness: 0.5,
        metalness: 0.54
    });

    const matERA = new THREE.MeshStandardMaterial({
        color: 0xe2e4cf,
        map: armorTex,
        bumpMap: bumpTex,
        bumpScale: 0.016,
        roughness: 0.56,
        metalness: 0.46
    });

    const matERACap = new THREE.MeshStandardMaterial({
        color: 0x1d2019,
        roughness: 0.74,
        metalness: 0.48
    });

    const matSteel = new THREE.MeshStandardMaterial({
        color: 0xb2b6b4,
        roughness: 0.28,
        metalness: 0.92
    });

    const matGun = new THREE.MeshStandardMaterial({
        color: 0x9aa382,
        map: armorTex,
        bumpMap: bumpTex,
        bumpScale: 0.012,
        roughness: 0.48,
        metalness: 0.58
    });

    const matAutocannon = new THREE.MeshStandardMaterial({
        color: 0x262827,
        bumpMap: bumpTex,
        bumpScale: 0.01,
        roughness: 0.38,
        metalness: 0.84
    });

    const matRubber = new THREE.MeshStandardMaterial({
        color: 0x121312,
        bumpMap: bumpTex,
        bumpScale: 0.008,
        roughness: 0.92,
        metalness: 0.06
    });

    const matTrack = new THREE.MeshStandardMaterial({
        color: 0x242625,
        bumpMap: castBump,
        bumpScale: 0.02,
        roughness: 0.64,
        metalness: 0.76
    });

    const matCanvas = new THREE.MeshStandardMaterial({
        color: 0x555856,
        bumpMap: castBump,
        bumpScale: 0.034,
        roughness: 0.94,
        metalness: 0.04
    });

    const matGrille = new THREE.MeshStandardMaterial({
        color: 0x767a78,
        map: grilleTex,
        bumpMap: grilleTex,
        bumpScale: 0.055,
        roughness: 0.56,
        metalness: 0.78
    });

    const matGlassBright = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xebefec,
        emissiveIntensity: 1.08,
        roughness: 0.08,
        metalness: 0.96
    });

    const matOpticDark = new THREE.MeshStandardMaterial({
        color: 0x090a09,
        roughness: 0.1,
        metalness: 0.96
    });

    const matBore = new THREE.MeshBasicMaterial({ color: 0x020202 });
    const matMuzzleHeat = new THREE.MeshBasicMaterial({
        color: 0xff5a12,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const hemiLight = new THREE.HemisphereLight(0xe8eee6, 0x283620, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e0, 2.05);
    keyLight.position.set(11, 16, 12);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 56;
    const sc = 11.5;
    keyLight.shadow.camera.left = -sc;
    keyLight.shadow.camera.right = sc;
    keyLight.shadow.camera.top = sc;
    keyLight.shadow.camera.bottom = -sc;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.025;
    keyLight.shadow.radius = 2.6;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf0f2f0, 1.15);
    rimLight.position.set(-14, 7, -12);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xb2b6b3, 0.5);
    fillLight.position.set(-10, 2.8, 10);
    scene.add(fillLight);

    const muzzleLight = new THREE.PointLight(0xffb422, 0, 34, 1.4);
    scene.add(muzzleLight);

    function terrainHeight(x, z) {
        const dist = Math.hypot(x, z);
        const flatMask = Math.min(1, Math.max(0, (dist - 4.6) / 12));
        const micro = Math.sin(x * 0.65) * Math.cos(z * 0.55) * 0.12;
        const waves =
            Math.sin(x * 0.14) * Math.cos(z * 0.11) * 0.78 +
            Math.sin(x * 0.055 + z * 0.075) * 1.65 +
            (dist > 18 ? Math.pow((dist - 18) * 0.065, 1.4) * 2.2 : 0);
        return (micro + waves) * flatMask;
    }

    const groundGeo = new THREE.PlaneGeometry(180, 180, 128, 128);
    groundGeo.rotateX(-Math.PI / 2);
    const gPos = groundGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
        const x = gPos.getX(i);
        const z = gPos.getZ(i);
        gPos.setY(i, terrainHeight(x, z));
    }
    groundGeo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
        color: 0x415f32,
        map: groundTex,
        bumpMap: groundBump,
        bumpScale: 0.12,
        roughness: 0.96,
        metalness: 0.03
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const rockMat = new THREE.MeshStandardMaterial({
        color: 0x2d322a,
        bumpMap: castBump,
        bumpScale: 0.08,
        roughness: 1.0,
        metalness: 0.0
    });
    const tuftMat = new THREE.MeshStandardMaterial({
        color: 0x24381c,
        roughness: 1.0,
        metalness: 0.0
    });
    for (let r = 0; r < 26; r++) {
        const ang = (r / 26) * Math.PI * 2 + (r % 3) * 0.14;
        const dist = 7.6 + ((r * 7.3) % 24);
        const rx = Math.cos(ang) * dist;
        const rz = Math.sin(ang) * dist;
        const ry = terrainHeight(rx, rz);
        const rs = 0.2 + (r % 4) * 0.1;
        const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(rs, 1),
            rockMat
        );
        rock.position.set(rx, ry + rs * 0.16, rz);
        rock.scale.set(
            1.25 + (r % 3) * 0.22,
            0.36 + (r % 2) * 0.14,
            1.05 + (r % 4) * 0.15
        );
        rock.rotation.set(r * 0.3, r * 0.9, r * 0.2);
        rock.castShadow = true;
        rock.receiveShadow = true;
        scene.add(rock);
    }
    for (let g = 0; g < 44; g++) {
        const ang = (g / 44) * Math.PI * 2 + (g % 5) * 0.08;
        const dist = 6.2 + ((g * 5.7) % 24);
        const gx = Math.cos(ang) * dist;
        const gz = Math.sin(ang) * dist;
        const gy = terrainHeight(gx, gz);
        const mound = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.18 + (g % 3) * 0.08, 0),
            tuftMat
        );
        mound.position.set(gx, gy + 0.04, gz);
        mound.scale.set(1.3, 0.35, 1.1);
        mound.rotation.y = g * 1.1;
        mound.castShadow = true;
        mound.receiveShadow = true;
        scene.add(mound);
    }

    const contactShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 8.2),
        new THREE.MeshBasicMaterial({
            map: makeContactShadowTexture(),
            transparent: true,
            depthWrite: false
        })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, 0.012, -0.05);
    scene.add(contactShadow);

    function addBox(parent, w, h, d, x, y, z, mat, rx, ry, rz) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        if (ry) m.rotation.y = ry;
        if (rz) m.rotation.z = rz;
        m.castShadow = true;
        m.receiveShadow = true;
        parent.add(m);
        return m;
    }

    function addCyl(parent, rt, rb, h, seg, x, y, z, mat, rx, ry, rz) {
        const m = new THREE.Mesh(
            new THREE.CylinderGeometry(rt, rb, h, seg),
            mat
        );
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        if (ry) m.rotation.y = ry;
        if (rz) m.rotation.z = rz;
        m.castShadow = true;
        m.receiveShadow = true;
        parent.add(m);
        return m;
    }

    function addBolt(parent, x, y, z, rx, ry, rz) {
        return addCyl(
            parent,
            0.015,
            0.015,
            0.026,
            6,
            x,
            y,
            z,
            matSteel,
            rx || 0,
            ry || 0,
            rz || 0
        );
    }

    function addBevelBox(parent, w, h, d, x, y, z, mat, r, bevel, rx, ry, rz) {
        const rad = Math.min(r || 0.03, w * 0.25, h * 0.25);
        const bv = bevel || 0.018;
        const hw = w * 0.5 - bv;
        const hh = h * 0.5 - bv;
        const sh = new THREE.Shape();
        sh.moveTo(-hw + rad, -hh);
        sh.lineTo(hw - rad, -hh);
        sh.quadraticCurveTo(hw, -hh, hw, -hh + rad);
        sh.lineTo(hw, hh - rad);
        sh.quadraticCurveTo(hw, hh, hw - rad, hh);
        sh.lineTo(-hw + rad, hh);
        sh.quadraticCurveTo(-hw, hh, -hw, hh - rad);
        sh.lineTo(-hw, -hh + rad);
        sh.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
        const geo = new THREE.ExtrudeGeometry(sh, {
            depth: Math.max(0.01, d - bv * 2),
            bevelEnabled: true,
            bevelThickness: bv,
            bevelSize: bv,
            bevelSegments: 2,
            curveSegments: 6
        });
        geo.center();
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        if (ry) m.rotation.y = ry;
        if (rz) m.rotation.z = rz;
        m.castShadow = true;
        m.receiveShadow = true;
        parent.add(m);
        return m;
    }

    const tankRoot = new THREE.Group();
    scene.add(tankRoot);

    const hullGroup = new THREE.Group();
    tankRoot.add(hullGroup);

    const eraGroup = new THREE.Group();
    tankRoot.add(eraGroup);

    const eraOffsets = [];
    function registerExplode(mesh, dx, dy, dz) {
        eraOffsets.push({
            mesh,
            base: mesh.position.clone(),
            delta: new THREE.Vector3(dx, dy, dz)
        });
    }

    const trackGroup = new THREE.Group();
    tankRoot.add(trackGroup);

    const turretPivot = new THREE.Group();
    turretPivot.position.set(0, 1.3, 0.22);
    tankRoot.add(turretPivot);

    const turretBodyGroup = new THREE.Group();
    turretPivot.add(turretBodyGroup);

    const turretEraGroup = new THREE.Group();
    turretPivot.add(turretEraGroup);

    const mainGunPivot = new THREE.Group();
    mainGunPivot.position.set(0, 0.2, 1.06);
    turretPivot.add(mainGunPivot);

    const mainGunRecoil = new THREE.Group();
    mainGunPivot.add(mainGunRecoil);

    const autocannonPivot = new THREE.Group();
    autocannonPivot.position.set(-0.98, 0.81, -0.52);
    turretPivot.add(autocannonPivot);

    const autocannonRecoil = new THREE.Group();
    autocannonPivot.add(autocannonRecoil);

    const opticsGroup = new THREE.Group();
    turretPivot.add(opticsGroup);

    addBox(hullGroup, 2.18, 0.54, 5.66, 0, 0.72, -0.04, matArmor);
    addBox(hullGroup, 2.18, 0.08, 5.36, 0, 0.44, -0.06, matArmorDark);
    addBox(hullGroup, 2.22, 0.42, 4.92, 0, 0.88, -0.18, matArmor);
    addBox(hullGroup, 2.18, 0.52, 0.22, 0, 0.72, -2.92, matArmor);
    for (const tz of [2.1, 1.24, 0.38, -0.48, -1.34, -2.2]) {
        addCyl(
            hullGroup,
            0.055,
            0.055,
            2.38,
            10,
            0,
            0.42,
            tz - 0.14,
            matArmorDark,
            0,
            0,
            Math.PI / 2
        );
    }
    addBox(hullGroup, 2.96, 0.2, 5.36, 0, 1.14, -0.28, matArmor);

    addBox(hullGroup, 2.18, 0.14, 1.72, 0, 1.0, 2.66, matArmor, 0.31);
    addBox(hullGroup, 2.18, 0.14, 1.08, 0, 0.68, 3.04, matArmor, -0.58);
    addBox(hullGroup, 2.14, 0.08, 0.42, 0, 0.46, 2.66, matArmorDark, -0.22);
    addBox(hullGroup, 2.26, 0.125, 0.075, 0, 0.85, 3.52, matRubber, -0.06);
    addBox(hullGroup, 2.28, 0.038, 0.12, 0, 0.915, 3.5, matArmorDark);
    addBox(hullGroup, 2.16, 0.03, 0.045, 0, 0.92, 3.56, matSteel);
    for (let sb = -3; sb <= 3; sb++) {
        addBox(
            hullGroup,
            0.04,
            0.1,
            0.034,
            sb * 0.32,
            0.85,
            3.56,
            matArmorDark,
            -0.06
        );
        addBolt(hullGroup, sb * 0.32, 0.89, 3.57, Math.PI / 2);
    }
    for (const side of [-1, 1]) {
        addBox(
            hullGroup,
            0.7,
            0.095,
            0.05,
            side * 1.46,
            0.8,
            3.38,
            matRubber,
            0.06,
            0
        );
        addBox(
            hullGroup,
            0.7,
            0.028,
            0.068,
            side * 1.46,
            0.85,
            3.37,
            matArmorLight,
            0.06,
            0
        );
        addBox(
            hullGroup,
            0.08,
            0.11,
            0.16,
            side * 1.12,
            0.84,
            3.44,
            matArmorDark
        );
    }

    const vShapeL = new THREE.Group();
    vShapeL.position.set(0, 1.14, 3.16);
    vShapeL.rotation.y = -0.5;
    addBox(vShapeL, 1.24, 0.1, 0.055, -0.62, 0.06, 0, matArmorLight, 0.36);
    hullGroup.add(vShapeL);

    const vShapeR = new THREE.Group();
    vShapeR.position.set(0, 1.14, 3.16);
    vShapeR.rotation.y = 0.5;
    addBox(vShapeR, 1.24, 0.1, 0.055, 0.62, 0.06, 0, matArmorLight, 0.36);
    hullGroup.add(vShapeR);

    addBox(hullGroup, 0.68, 0.08, 0.44, 0, 1.23, 2.06, matArmorDark);
    addBox(hullGroup, 0.54, 0.05, 0.32, 0, 1.26, 2.02, matArmor);
    for (let i = -1; i <= 1; i++) {
        addBox(
            hullGroup,
            0.14,
            0.055,
            0.05,
            i * 0.18,
            1.26,
            2.23,
            matOpticDark
        );
        addBox(
            hullGroup,
            0.16,
            0.022,
            0.075,
            i * 0.18,
            1.295,
            2.22,
            matArmorLight
        );
    }

    for (const side of [-1, 1]) {
        addBox(hullGroup, 0.1, 0.2, 0.28, side * 0.86, 0.78, 3.42, matSteel);
        addCyl(
            hullGroup,
            0.05,
            0.05,
            0.16,
            10,
            side * 0.86,
            0.74,
            3.52,
            matArmorDark,
            0,
            0,
            Math.PI / 2
        );

        const cableCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.86, 0.88, 3.44),
            new THREE.Vector3(side * 0.96, 1.14, 3.08),
            new THREE.Vector3(side * 1.14, 1.29, 2.38),
            new THREE.Vector3(side * 1.38, 1.34, 0.95)
        ]);
        const cable = new THREE.Mesh(
            new THREE.TubeGeometry(cableCurve, 22, 0.02, 8, false),
            matSteel
        );
        cable.castShadow = true;
        hullGroup.add(cable);

        const lampHousing = new THREE.Group();
        lampHousing.position.set(side * 0.98, 1.26, 2.86);
        addCyl(
            lampHousing,
            0.072,
            0.072,
            0.15,
            14,
            0,
            0,
            0,
            matArmorDark,
            Math.PI / 2
        );
        addCyl(
            lampHousing,
            0.055,
            0.055,
            0.03,
            14,
            0,
            0,
            0.08,
            matGlassBright,
            Math.PI / 2
        );
        addBox(lampHousing, 0.18, 0.02, 0.19, 0, 0.082, 0.02, matSteel);
        addBox(lampHousing, 0.02, 0.155, 0.19, -0.085, 0, 0.02, matSteel);
        addBox(lampHousing, 0.02, 0.155, 0.19, 0.085, 0, 0.02, matSteel);
        hullGroup.add(lampHousing);

        const fenderShape = new THREE.Shape();
        fenderShape.moveTo(0, 0);
        fenderShape.lineTo(0.58, 0);
        fenderShape.quadraticCurveTo(1.04, -0.02, 1.18, -0.44);
        fenderShape.lineTo(1.08, -0.49);
        fenderShape.quadraticCurveTo(0.95, -0.13, 0.56, -0.1);
        fenderShape.lineTo(0, -0.1);
        fenderShape.closePath();

        const fenderGeo = new THREE.ExtrudeGeometry(fenderShape, {
            depth: 0.7,
            bevelEnabled: true,
            bevelThickness: 0.016,
            bevelSize: 0.016,
            bevelSegments: 3,
            curveSegments: 32
        });
        fenderGeo.rotateY(-Math.PI / 2);
        const fender = new THREE.Mesh(fenderGeo, matArmor);
        fender.position.set(side * 1.46 + 0.35, 1.26, 2.22);
        fender.castShadow = true;
        fender.receiveShadow = true;
        hullGroup.add(fender);
        addBox(
            hullGroup,
            0.06,
            0.42,
            1.04,
            side * 1.11,
            1.03,
            2.74,
            matArmorDark
        );
        addBox(
            hullGroup,
            0.7,
            0.05,
            0.04,
            side * 1.46,
            0.76,
            3.39,
            matArmorDark
        );

        for (let r = 0; r < 5; r++) {
            addBox(
                hullGroup,
                0.024,
                0.026,
                0.54,
                side * (1.16 + r * 0.14),
                1.275,
                2.48,
                matArmorLight
            );
        }

        addBox(hullGroup, 0.66, 0.1, 4.92, side * 1.48, 1.21, -0.25, matArmor);
        addBox(
            hullGroup,
            0.58,
            0.09,
            1.34,
            side * 1.49,
            1.29,
            1.18,
            matArmorDark
        );
        addBox(
            hullGroup,
            0.58,
            0.085,
            1.68,
            side * 1.49,
            1.288,
            -0.78,
            matArmorDark
        );
        addBox(
            hullGroup,
            0.58,
            0.09,
            0.88,
            side * 1.49,
            1.29,
            -2.3,
            matArmorDark
        );
        for (let latch = 0; latch < 4; latch++) {
            addBox(
                hullGroup,
                0.055,
                0.055,
                0.036,
                side * 1.78,
                1.29,
                1.5 - latch * 1.12,
                matSteel
            );
        }

        const rearFenderShape = new THREE.Shape();
        rearFenderShape.moveTo(0, 0);
        rearFenderShape.lineTo(0.64, 0);
        rearFenderShape.quadraticCurveTo(0.86, -0.02, 0.96, -0.32);
        rearFenderShape.lineTo(0.84, -0.38);
        rearFenderShape.quadraticCurveTo(0.74, -0.14, 0.58, -0.11);
        rearFenderShape.lineTo(0, -0.11);
        rearFenderShape.closePath();

        const rearFenderGeo = new THREE.ExtrudeGeometry(rearFenderShape, {
            depth: 0.7,
            bevelEnabled: true,
            bevelThickness: 0.015,
            bevelSize: 0.015,
            bevelSegments: 2
        });
        rearFenderGeo.rotateY(Math.PI / 2);
        const rearFender = new THREE.Mesh(rearFenderGeo, matArmor);
        rearFender.position.set(side * 1.48 - 0.35, 1.3, -2.5);
        rearFender.castShadow = true;
        rearFender.receiveShadow = true;
        hullGroup.add(rearFender);

        for (let rr = 0; rr < 4; rr++) {
            addBox(
                hullGroup,
                0.025,
                0.028,
                0.58,
                side * (1.24 + rr * 0.16),
                1.31,
                -2.8,
                matArmorLight
            );
        }
        addBox(
            hullGroup,
            0.7,
            0.24,
            0.045,
            side * 1.48,
            0.88,
            -3.44,
            matRubber,
            -0.12
        );
        addBox(
            hullGroup,
            0.035,
            0.36,
            0.68,
            side * 1.83,
            1.12,
            -2.92,
            matArmorDark
        );
    }

    addBox(hullGroup, 2.3, 0.12, 1.72, 0, 1.33, -1.94, matArmorDark);
    addBox(hullGroup, 2.1, 0.08, 0.42, 0, 1.4, -1.26, matArmor);
    for (let lv = 0; lv < 12; lv++) {
        addBox(
            hullGroup,
            0.035,
            0.05,
            0.28,
            -0.88 + lv * 0.16,
            1.44,
            -1.26,
            matArmorDark,
            0,
            0,
            0.25
        );
    }
    addBox(hullGroup, 1.06, 0.09, 0.72, -0.58, 1.4, -1.86, matGrille);
    addBox(hullGroup, 1.06, 0.09, 0.72, 0.58, 1.4, -1.86, matGrille);
    for (let i = -1; i <= 1; i++) {
        addBox(
            hullGroup,
            0.04,
            0.1,
            0.72,
            i * 0.58,
            1.41,
            -1.86,
            matArmorLight
        );
    }
    for (const side of [-1, 1]) {
        addBox(hullGroup, 0.92, 0.06, 0.34, side * 0.52, 1.41, -2.46, matArmor);
        addBox(hullGroup, 0.14, 0.04, 0.03, side * 0.52, 1.45, -2.38, matSteel);
    }
    addBox(hullGroup, 0.3, 0.2, 0.98, 1.24, 1.22, -1.84, matArmorDark);
    addBox(hullGroup, 0.24, 0.06, 0.88, 1.24, 1.33, -1.84, matGrille);

    addBox(hullGroup, 2.18, 0.54, 0.24, 0, 0.92, -3.02, matArmorDark);
    addCyl(
        hullGroup,
        0.135,
        0.135,
        2.52,
        18,
        0,
        1.06,
        -3.22,
        matArmorDark,
        0,
        0,
        Math.PI / 2
    );
    addCyl(
        hullGroup,
        0.145,
        0.145,
        0.05,
        18,
        -0.78,
        1.06,
        -3.22,
        matSteel,
        0,
        0,
        Math.PI / 2
    );
    addCyl(
        hullGroup,
        0.145,
        0.145,
        0.05,
        18,
        0.78,
        1.06,
        -3.22,
        matSteel,
        0,
        0,
        Math.PI / 2
    );
    addBox(hullGroup, 2.54, 0.68, 0.05, 0, 0.71, -3.32, matCanvas, 0.11);
    for (let p = -3; p <= 3; p++) {
        addBox(
            hullGroup,
            0.04,
            0.68,
            0.07,
            p * 0.34,
            0.71,
            -3.33,
            matArmorDark,
            0.11
        );
    }
    addBox(hullGroup, 0.12, 0.18, 0.18, -0.76, 0.84, -3.14, matSteel);
    addBox(hullGroup, 0.12, 0.18, 0.18, 0.76, 0.84, -3.14, matSteel);

    function addERACassette(parent, w, h, d, x, y, z, rx, ry, rz, ex, ey, ez) {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        if (rx) g.rotation.x = rx;
        if (ry) g.rotation.y = ry;
        if (rz) g.rotation.z = rz;
        addBox(g, w, h, d, 0, 0, 0, matERA);
        addBox(
            g,
            w * 0.94,
            h * 0.16,
            d * 0.24,
            0,
            h * 0.34,
            d * 0.44,
            matERACap
        );
        addBox(
            g,
            w * 0.94,
            h * 0.14,
            d * 0.18,
            0,
            -h * 0.35,
            d * 0.44,
            matArmorDark
        );
        for (const bx of [-w * 0.34, 0, w * 0.34]) {
            addBolt(g, bx, 0, d * 0.51, Math.PI / 2);
        }
        parent.add(g);
        registerExplode(g, ex, ey, ez);
        return g;
    }

    for (let row = 0; row < 2; row++) {
        for (let col = -3; col <= 3; col++) {
            if (row === 1 && col === 0) continue;
            const x = col * 0.41;
            const z = 2.94 - row * 0.42 - Math.abs(col) * 0.025;
            const y = 1.05 + row * 0.135;
            addERACassette(
                eraGroup,
                0.365,
                0.08,
                0.35,
                x,
                y,
                z,
                0.31,
                0,
                0,
                col * 0.16,
                0.58 + row * 0.22,
                0.65
            );
        }
    }

    for (const side of [-1, 1]) {
        const eShape = new THREE.Shape();
        eShape.moveTo(0, 0);
        eShape.lineTo(0.04, 0);
        eShape.lineTo(0.5, 0.3);
        eShape.quadraticCurveTo(0.32, 0.6, 0, 0.715);
        eShape.closePath();
        const eGeo = new THREE.ExtrudeGeometry(eShape, {
            depth: 0.1,
            bevelEnabled: true,
            bevelThickness: 0.01,
            bevelSize: 0.01,
            bevelSegments: 3,
            curveSegments: 32
        });
        eGeo.rotateY(-Math.PI / 2);
        const eGroup = new THREE.Group();
        const eMesh = new THREE.Mesh(eGeo, matERA);
        eMesh.position.set(0.05, 0, 0);
        eMesh.castShadow = true;
        eMesh.receiveShadow = true;
        eGroup.add(eMesh);
        addBox(eGroup, 0.124, 0.022, 0.38, 0, 0.23, 0.19, matERACap);
        addBox(eGroup, 0.124, 0.022, 0.3, 0, 0.475, 0.15, matERACap);
        addBolt(eGroup, side * 0.064, 0.14, 0.14, 0, 0, Math.PI / 2);
        addBolt(eGroup, side * 0.064, 0.35, 0.16, 0, 0, Math.PI / 2);
        addBolt(eGroup, side * 0.064, 0.35, 0.3, 0, 0, Math.PI / 2);
        addBolt(eGroup, side * 0.064, 0.58, 0.11, 0, 0, Math.PI / 2);
        eGroup.position.set(side * 1.8, 0.53, 2.84);
        eGroup.rotation.z = side * 0.035;
        eraGroup.add(eGroup);
        registerExplode(eGroup, side * 1.02, 0.02, 0.22);

        for (let col = 1; col < 7; col++) {
            const z = 3.12 - col * 0.56;
            for (let row = 0; row < 3; row++) {
                const y = 0.64 + row * 0.245;
                addERACassette(
                    eraGroup,
                    0.115,
                    0.225,
                    0.52,
                    side * 1.8,
                    y,
                    z,
                    0,
                    0,
                    side * 0.035,
                    side * (0.98 + row * 0.22),
                    row * 0.1 - 0.08,
                    0.08 * (3 - col)
                );
            }
            addBox(
                eraGroup,
                0.035,
                0.72,
                0.03,
                side * 1.81,
                0.88,
                z - 0.275,
                matArmorDark
            );
        }
        addBox(
            eraGroup,
            0.035,
            0.66,
            0.03,
            side * 1.81,
            0.85,
            2.84,
            matArmorDark
        );

        const slatGroup = new THREE.Group();
        for (let bar = 0; bar < 6; bar++) {
            addBox(
                slatGroup,
                0.042,
                0.032,
                2.48,
                side * 1.85,
                0.62 + bar * 0.095,
                -1.72,
                matArmorLight
            );
        }
        for (let post = 0; post < 6; post++) {
            addBox(
                slatGroup,
                0.06,
                0.56,
                0.038,
                side * 1.82,
                0.86,
                -0.54 - post * 0.47,
                matArmorDark
            );
        }
        eraGroup.add(slatGroup);
        registerExplode(slatGroup, side * 1.18, 0.05, -0.22);
    }

    const spinningWheels = [];
    const wheelRadius = 0.36;
    const wheelZPositions = [2.1, 1.24, 0.38, -0.48, -1.34, -2.2];

    function createRoadWheel(side, zPos, idx) {
        const wg = new THREE.Group();
        wg.position.set(side * 1.38, wheelRadius + 0.055, zPos);

        for (const off of [-0.145, 0.145]) {
            const tire = new THREE.Mesh(
                new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.145, 32),
                matRubber
            );
            tire.rotation.z = Math.PI / 2;
            tire.position.x = off;
            tire.castShadow = true;
            tire.receiveShadow = true;
            wg.add(tire);

            const rimOuter = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    wheelRadius * 0.81,
                    wheelRadius * 0.81,
                    0.155,
                    28
                ),
                matArmor
            );
            rimOuter.rotation.z = Math.PI / 2;
            rimOuter.position.x = off;
            rimOuter.castShadow = true;
            wg.add(rimOuter);

            const dish = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    wheelRadius * 0.54,
                    wheelRadius * 0.68,
                    0.175,
                    20
                ),
                matArmorDark
            );
            dish.rotation.z = Math.PI / 2;
            dish.position.x = off;
            wg.add(dish);
        }

        for (let s = 0; s < 6; s++) {
            const a = (s / 6) * Math.PI * 2;
            const rib = new THREE.Mesh(
                new THREE.BoxGeometry(0.46, 0.068, 0.048),
                matArmorLight
            );
            rib.position.set(
                side * 0.015,
                Math.sin(a) * 0.185,
                Math.cos(a) * 0.185
            );
            rib.rotation.x = -a;
            wg.add(rib);

            const hole = new THREE.Mesh(
                new THREE.CylinderGeometry(0.046, 0.046, 0.45, 10),
                matOpticDark
            );
            hole.rotation.z = Math.PI / 2;
            hole.position.set(
                0,
                Math.sin(a + 0.52) * 0.19,
                Math.cos(a + 0.52) * 0.19
            );
            wg.add(hole);

            const bolt = new THREE.Mesh(
                new THREE.CylinderGeometry(0.014, 0.014, 0.48, 6),
                matSteel
            );
            bolt.rotation.z = Math.PI / 2;
            bolt.position.set(
                0,
                Math.sin(a + 0.52) * 0.255,
                Math.cos(a + 0.52) * 0.255
            );
            wg.add(bolt);
        }

        const hubBase = new THREE.Mesh(
            new THREE.CylinderGeometry(0.125, 0.135, 0.47, 16),
            matArmorDark
        );
        hubBase.rotation.z = Math.PI / 2;
        wg.add(hubBase);

        const hubCap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.085, 0.095, 0.51, 14),
            matSteel
        );
        hubCap.rotation.z = Math.PI / 2;
        wg.add(hubCap);

        addBox(
            trackGroup,
            0.22,
            0.11,
            0.36,
            side * 1.12,
            wheelRadius + 0.12,
            zPos - 0.14,
            matArmorDark,
            0.42
        );
        if (idx === 0 || idx === 1 || idx === 5) {
            addCyl(
                trackGroup,
                0.042,
                0.042,
                0.34,
                10,
                side * 1.06,
                0.56,
                zPos + 0.06,
                matSteel,
                0.32
            );
        }

        trackGroup.add(wg);
        spinningWheels.push({ group: wg, radius: wheelRadius });
    }

    function createSprocket(side) {
        const sg = new THREE.Group();
        sg.position.set(side * 1.38, 0.74, -2.88);
        for (const off of [-0.215, 0.215]) {
            const ring = new THREE.Mesh(
                new THREE.CylinderGeometry(0.325, 0.325, 0.055, 24),
                matArmor
            );
            ring.rotation.z = Math.PI / 2;
            ring.position.x = off;
            sg.add(ring);
            for (let t = 0; t < 14; t++) {
                const a = (t / 14) * Math.PI * 2;
                const tooth = new THREE.Mesh(
                    new THREE.BoxGeometry(0.055, 0.085, 0.048),
                    matSteel
                );
                tooth.position.set(
                    off,
                    Math.sin(a) * 0.345,
                    Math.cos(a) * 0.345
                );
                tooth.rotation.x = -a;
                sg.add(tooth);
            }
        }
        const core = new THREE.Mesh(
            new THREE.CylinderGeometry(0.185, 0.185, 0.48, 18),
            matArmorDark
        );
        core.rotation.z = Math.PI / 2;
        sg.add(core);
        const cap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.12, 0.52, 14),
            matSteel
        );
        cap.rotation.z = Math.PI / 2;
        sg.add(cap);
        trackGroup.add(sg);
        spinningWheels.push({ group: sg, radius: 0.345 });
    }

    function createIdler(side) {
        const ig = new THREE.Group();
        ig.position.set(side * 1.38, 0.79, 2.86);
        for (const off of [-0.14, 0.14]) {
            const rim = new THREE.Mesh(
                new THREE.CylinderGeometry(0.285, 0.285, 0.14, 24),
                matArmor
            );
            rim.rotation.z = Math.PI / 2;
            rim.position.x = off;
            ig.add(rim);
        }
        for (let s = 0; s < 5; s++) {
            const a = (s / 5) * Math.PI * 2;
            const spoke = new THREE.Mesh(
                new THREE.BoxGeometry(0.43, 0.052, 0.052),
                matArmorLight
            );
            spoke.position.set(0, Math.sin(a) * 0.145, Math.cos(a) * 0.145);
            spoke.rotation.x = -a;
            ig.add(spoke);
        }
        const hub = new THREE.Mesh(
            new THREE.CylinderGeometry(0.095, 0.095, 0.47, 14),
            matSteel
        );
        hub.rotation.z = Math.PI / 2;
        ig.add(hub);
        trackGroup.add(ig);
        spinningWheels.push({ group: ig, radius: 0.285 });
    }

    function createReturnRoller(side, zPos) {
        const rg = new THREE.Group();
        rg.position.set(side * 1.38, 1.0, zPos);
        const roll = new THREE.Mesh(
            new THREE.CylinderGeometry(0.09, 0.09, 0.34, 14),
            matRubber
        );
        roll.rotation.z = Math.PI / 2;
        rg.add(roll);
        const cap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.045, 0.38, 10),
            matSteel
        );
        cap.rotation.z = Math.PI / 2;
        rg.add(cap);
        trackGroup.add(rg);
        spinningWheels.push({ group: rg, radius: 0.09 });
    }

    const trackPoints = [
        new THREE.Vector3(0, 0.045, 2.15),
        new THREE.Vector3(0, 0.045, -2.25),
        new THREE.Vector3(0, 0.46, -3.14),
        new THREE.Vector3(0, 0.96, -3.18),
        new THREE.Vector3(0, 1.09, -2.65),
        new THREE.Vector3(0, 1.09, 2.65),
        new THREE.Vector3(0, 1.02, 3.13),
        new THREE.Vector3(0, 0.56, 3.16)
    ];
    const trackCurve = new THREE.CatmullRomCurve3(
        trackPoints,
        true,
        "catmullrom",
        0.3
    );
    const trackLinkCount = 82;
    const trackShoeGeo = new THREE.BoxGeometry(0.24, 0.056, 0.135);
    const trackPinGeo = new THREE.BoxGeometry(0.58, 0.032, 0.036);
    const trackHornGeo = new THREE.BoxGeometry(0.045, 0.085, 0.085);
    const trackPads = [];

    for (const side of [-1, 1]) {
        wheelZPositions.forEach((z, idx) => createRoadWheel(side, z, idx));
        createSprocket(side);
        createIdler(side);
        [-1.4, 0, 1.4].forEach(z => createReturnRoller(side, z));

        const sidePads = [];
        for (let i = 0; i < trackLinkCount; i++) {
            const link = new THREE.Group();
            const sL = new THREE.Mesh(trackShoeGeo, matTrack);
            sL.position.x = -0.15;
            sL.castShadow = true;
            sL.receiveShadow = true;
            link.add(sL);
            const sR = new THREE.Mesh(trackShoeGeo, matTrack);
            sR.position.x = 0.15;
            sR.castShadow = true;
            sR.receiveShadow = true;
            link.add(sR);
            const pin = new THREE.Mesh(trackPinGeo, matSteel);
            pin.position.z = 0.07;
            link.add(pin);
            const horn = new THREE.Mesh(trackHornGeo, matSteel);
            horn.position.set(0, -0.06, 0);
            link.add(horn);
            link.position.x = side * 1.38;
            trackGroup.add(link);
            sidePads.push({ mesh: link, t: i / trackLinkCount, side });
        }
        trackPads.push(sidePads);
    }

    function updateTracks(offset) {
        const tmpPos = new THREE.Vector3();
        const tmpTan = new THREE.Vector3();
        for (const sidePads of trackPads) {
            for (const pad of sidePads) {
                const u = (((pad.t + offset) % 1) + 1) % 1;
                trackCurve.getPointAt(u, tmpPos);
                trackCurve.getTangentAt(u, tmpTan);
                pad.mesh.position.set(pad.side * 1.38, tmpPos.y, tmpPos.z);
                pad.mesh.rotation.set(Math.atan2(tmpTan.y, tmpTan.z), 0, 0);
            }
        }
    }
    updateTracks(0);

    addCyl(turretBodyGroup, 1.24, 1.28, 0.22, 36, 0, -0.08, 0, matArmorDark);
    const domePoints = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(1.28, 0.0),
        new THREE.Vector2(1.4, 0.13),
        new THREE.Vector2(1.34, 0.28),
        new THREE.Vector2(1.18, 0.43),
        new THREE.Vector2(0.9, 0.53),
        new THREE.Vector2(0.0, 0.56)
    ];
    const turretGeo = new THREE.LatheGeometry(domePoints, 40);
    turretGeo.scale(1.0, 1.0, 1.08);
    turretGeo.computeVertexNormals();
    const turretDome = new THREE.Mesh(turretGeo, matCastTurret);
    turretDome.castShadow = true;
    turretDome.receiveShadow = true;
    turretBodyGroup.add(turretDome);

    addBevelBox(
        turretBodyGroup,
        1.76,
        0.42,
        0.88,
        0,
        0.29,
        -1.04,
        matArmorDark,
        0.05,
        0.022
    );
    addBevelBox(
        turretBodyGroup,
        1.88,
        0.22,
        0.56,
        0,
        0.16,
        -1.26,
        matArmor,
        0.04,
        0.018
    );
    for (let cl = -2; cl <= 2; cl++) {
        addBox(
            turretBodyGroup,
            0.05,
            0.09,
            0.06,
            cl * 0.36,
            0.5,
            -1.42,
            matSteel
        );
        addBox(
            turretBodyGroup,
            0.06,
            0.36,
            0.04,
            cl * 0.4,
            0.29,
            -1.48,
            matArmor
        );
    }
    for (let bar = 0; bar < 4; bar++) {
        addBox(
            turretBodyGroup,
            1.98,
            0.034,
            0.036,
            0,
            0.15 + bar * 0.086,
            -1.56,
            matArmorLight
        );
    }
    addBox(turretBodyGroup, 0.12, 0.07, 0.08, -0.78, 0.52, -1.22, matSteel);
    addBox(turretBodyGroup, 0.12, 0.07, 0.08, 0.78, 0.52, -1.22, matSteel);

    const snorkel = new THREE.Group();
    snorkel.position.set(0.06, 0.44, -1.52);
    addCyl(
        snorkel,
        0.11,
        0.11,
        1.66,
        18,
        0,
        0,
        0,
        matArmorDark,
        0,
        0,
        Math.PI / 2
    );
    addCyl(
        snorkel,
        0.132,
        0.132,
        0.06,
        18,
        -0.78,
        0,
        0,
        matSteel,
        0,
        0,
        Math.PI / 2
    );
    addCyl(
        snorkel,
        0.132,
        0.132,
        0.06,
        18,
        0.78,
        0,
        0,
        matSteel,
        0,
        0,
        Math.PI / 2
    );
    addCyl(
        snorkel,
        0.124,
        0.124,
        0.04,
        18,
        -0.26,
        0,
        0,
        matSteel,
        0,
        0,
        Math.PI / 2
    );
    addCyl(
        snorkel,
        0.124,
        0.124,
        0.04,
        18,
        0.26,
        0,
        0,
        matSteel,
        0,
        0,
        Math.PI / 2
    );
    turretBodyGroup.add(snorkel);

    addCyl(
        turretBodyGroup,
        0.39,
        0.42,
        0.13,
        20,
        -0.52,
        0.58,
        -0.34,
        matArmorDark
    );
    addCyl(turretBodyGroup, 0.35, 0.35, 0.05, 20, -0.52, 0.66, -0.34, matArmor);
    addBox(turretBodyGroup, 0.16, 0.04, 0.05, -0.52, 0.69, -0.14, matSteel);
    for (let p = 0; p < 5; p++) {
        const a = -0.8 + p * 0.4;
        addBox(
            turretBodyGroup,
            0.09,
            0.045,
            0.04,
            -0.52 + Math.sin(a) * 0.39,
            0.6,
            -0.34 + Math.cos(a) * 0.39,
            matOpticDark,
            0,
            a
        );
    }
    addCyl(
        turretBodyGroup,
        0.32,
        0.34,
        0.11,
        18,
        0.54,
        0.56,
        -0.38,
        matArmorDark
    );
    addCyl(turretBodyGroup, 0.29, 0.29, 0.045, 18, 0.54, 0.63, -0.38, matArmor);
    addBox(turretBodyGroup, 0.14, 0.035, 0.04, 0.54, 0.66, -0.2, matSteel);

    const cheekAngles = [
        -1.18, -1.0, -0.82, -0.64, -0.46, -0.28, 0.28, 0.46, 0.64, 0.82, 1.0,
        1.18
    ];
    cheekAngles.forEach((ang, idx) => {
        const rx = 1.44;
        const rz = 1.54;
        const brick = new THREE.Group();
        brick.position.set(Math.sin(ang) * rx, 0.26, Math.cos(ang) * rz);
        brick.rotation.y = ang;
        addBox(brick, 0.275, 0.32, 0.12, 0, 0, -0.05, matERACap, -0.22);
        addBevelBox(
            brick,
            0.235,
            0.3,
            0.2,
            0,
            0.01,
            0.03,
            matERA,
            0.016,
            0.012,
            -0.22
        );
        addBox(brick, 0.23, 0.036, 0.26, 0, -0.145, 0.11, matERACap, 0.12);
        addBolt(brick, -0.068, 0.055, 0.135, Math.PI / 2);
        addBolt(brick, 0.068, 0.055, 0.135, Math.PI / 2);
        turretEraGroup.add(brick);
        registerExplode(
            brick,
            Math.sin(ang) * 0.76,
            0.16,
            Math.cos(ang) * 0.76
        );

        const roofOuter = new THREE.Group();
        roofOuter.position.set(Math.sin(ang) * 1.18, 0.5, Math.cos(ang) * 1.28);
        roofOuter.rotation.y = ang;
        addBox(roofOuter, 0.225, 0.05, 0.4, 0, -0.025, 0, matERACap, 0.22);
        addBevelBox(
            roofOuter,
            0.19,
            0.075,
            0.37,
            0,
            0.01,
            0,
            matERA,
            0.014,
            0.01,
            0.22
        );
        addBox(roofOuter, 0.184, 0.026, 0.07, 0, 0.044, 0.14, matERACap, 0.22);
        addBolt(roofOuter, -0.052, 0.052, -0.05);
        addBolt(roofOuter, 0.052, 0.052, -0.05);
        turretEraGroup.add(roofOuter);
        registerExplode(
            roofOuter,
            Math.sin(ang) * 0.5,
            0.6 + (idx % 2) * 0.06,
            Math.cos(ang) * 0.5
        );
    });

    const innerRoofAngles = [-0.94, -0.7, -0.46, -0.23, 0.23, 0.46, 0.7, 0.94];
    innerRoofAngles.forEach((ang, idx) => {
        const tile = new THREE.Group();
        tile.position.set(
            Math.sin(ang) * 0.84,
            0.59,
            Math.cos(ang) * 0.9 - 0.02
        );
        tile.rotation.y = ang;
        addBox(tile, 0.2, 0.045, 0.41, 0, -0.022, 0, matERACap, 0.08);
        addBevelBox(
            tile,
            0.172,
            0.072,
            0.38,
            0,
            0.01,
            0,
            matERA,
            0.014,
            0.01,
            0.08
        );
        addBox(tile, 0.166, 0.024, 0.068, 0, 0.042, 0.145, matERACap, 0.08);
        turretEraGroup.add(tile);
        registerExplode(
            tile,
            Math.sin(ang) * 0.34,
            0.74 + (idx % 2) * 0.05,
            Math.cos(ang) * 0.34
        );
    });

    for (let s = 0; s < 3; s++) {
        addERACassette(
            turretEraGroup,
            0.31,
            0.072,
            0.31,
            0,
            0.6,
            0.64 - s * 0.35,
            0.05,
            0,
            0,
            0,
            0.78 + s * 0.08,
            0.18 - s * 0.1
        );
    }

    for (const side of [-1, 1]) {
        const sideBlock = new THREE.Group();
        sideBlock.position.set(side * 1.44, 0.32, -0.36);
        addBox(sideBlock, 0.24, 0.38, 0.8, 0, 0, 0, matERA);
        addBox(sideBlock, 0.22, 0.08, 0.8, 0, 0.16, 0, matERACap);
        turretEraGroup.add(sideBlock);
        registerExplode(sideBlock, side * 0.78, 0.12, 0);

        const rack = new THREE.Group();
        for (let bar = 0; bar < 5; bar++) {
            addBox(
                rack,
                0.032,
                0.03,
                0.88,
                side * 1.48,
                0.17 + bar * 0.072,
                -0.98,
                matArmorLight
            );
        }
        for (let p = 0; p < 3; p++) {
            const zPost = -1.36 + p * 0.38;
            addBox(
                rack,
                0.72,
                0.038,
                0.038,
                side * 1.12,
                0.19,
                zPost,
                matArmorDark
            );
            addBox(
                rack,
                0.72,
                0.038,
                0.038,
                side * 1.12,
                0.43,
                zPost,
                matArmorDark
            );
            addBox(
                rack,
                0.042,
                0.34,
                0.038,
                side * 1.46,
                0.31,
                zPost,
                matArmorDark
            );
        }
        turretEraGroup.add(rack);
        registerExplode(rack, side * 0.9, 0.18, -0.1);
    }

    addBevelBox(
        mainGunRecoil,
        0.68,
        0.44,
        0.56,
        0,
        0,
        -0.1,
        matArmorDark,
        0.04,
        0.02
    );
    addBevelBox(
        mainGunRecoil,
        0.56,
        0.38,
        0.34,
        0,
        0,
        0.14,
        matCanvas,
        0.06,
        0.028
    );
    for (let fold = 0; fold < 5; fold++) {
        addCyl(
            mainGunRecoil,
            0.168 - fold * 0.009,
            0.182 - fold * 0.009,
            0.088,
            20,
            0,
            0,
            0.22 + fold * 0.082,
            matCanvas,
            Math.PI / 2
        );
    }
    addCyl(
        mainGunRecoil,
        0.015,
        0.018,
        0.76,
        10,
        -0.22,
        -0.02,
        0.38,
        matGun,
        Math.PI / 2
    );
    addCyl(
        mainGunRecoil,
        0.011,
        0.011,
        0.03,
        8,
        -0.22,
        -0.02,
        0.76,
        matBore,
        Math.PI / 2
    );
    addCyl(
        mainGunRecoil,
        0.104,
        0.114,
        1.38,
        22,
        0,
        0,
        1.15,
        matGun,
        Math.PI / 2
    );
    for (const zc of [0.84, 1.24, 1.66]) {
        addCyl(
            mainGunRecoil,
            0.116,
            0.116,
            0.048,
            22,
            0,
            0,
            zc,
            matSteel,
            Math.PI / 2
        );
    }
    addCyl(
        mainGunRecoil,
        0.146,
        0.146,
        0.64,
        24,
        0,
        0,
        2.16,
        matArmor,
        Math.PI / 2
    );
    addCyl(
        mainGunRecoil,
        0.152,
        0.152,
        0.046,
        24,
        0,
        0,
        1.88,
        matSteel,
        Math.PI / 2
    );
    addCyl(
        mainGunRecoil,
        0.152,
        0.152,
        0.046,
        24,
        0,
        0,
        2.44,
        matSteel,
        Math.PI / 2
    );
    addCyl(mainGunRecoil, 0.094, 0.1, 1.5, 22, 0, 0, 3.2, matGun, Math.PI / 2);
    addCyl(
        mainGunRecoil,
        0.106,
        0.106,
        0.048,
        22,
        0,
        0,
        3.36,
        matSteel,
        Math.PI / 2
    );
    addCyl(
        mainGunRecoil,
        0.098,
        0.098,
        0.24,
        22,
        0,
        0,
        4.0,
        matArmorDark,
        Math.PI / 2
    );
    addCyl(
        mainGunRecoil,
        0.068,
        0.068,
        0.045,
        20,
        0,
        0,
        4.11,
        matBore,
        Math.PI / 2
    );
    addBox(mainGunRecoil, 0.032, 0.095, 0.045, 0, 0.115, 3.94, matSteel);

    const muzzleGlow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.45, 18, 1, true),
        matMuzzleHeat
    );
    muzzleGlow.rotation.x = Math.PI / 2;
    muzzleGlow.position.z = 3.96;
    mainGunRecoil.add(muzzleGlow);

    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(0.88, 0);
    finShape.lineTo(0.88, 0.72);
    finShape.lineTo(0.32, 0.72);
    finShape.quadraticCurveTo(0.02, 0.72, 0, 0.05);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
        depth: 0.44,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.022,
        bevelSegments: 2
    });
    finGeo.rotateY(-Math.PI / 2);
    const finMesh = new THREE.Mesh(finGeo, matArmorDark);
    finMesh.position.set(-0.76, 0.26, -1.44);
    finMesh.castShadow = true;
    finMesh.receiveShadow = true;
    turretBodyGroup.add(finMesh);
    addBevelBox(
        turretBodyGroup,
        0.42,
        0.44,
        0.44,
        -0.98,
        0.72,
        -0.56,
        matArmor,
        0.05,
        0.022
    );
    addBevelBox(
        autocannonRecoil,
        0.32,
        0.3,
        0.58,
        0,
        0,
        -0.02,
        matAutocannon,
        0.045,
        0.02
    );
    for (let b = 0; b < 5; b++) {
        addCyl(
            autocannonRecoil,
            0.112,
            0.112,
            0.048,
            12,
            0,
            0,
            -0.32 + b * 0.06,
            matCanvas,
            Math.PI / 2
        );
    }
    addCyl(
        autocannonRecoil,
        0.062,
        0.068,
        0.56,
        14,
        0,
        0,
        0.42,
        matAutocannon,
        Math.PI / 2
    );
    addCyl(
        autocannonRecoil,
        0.034,
        0.042,
        1.88,
        14,
        0,
        0,
        1.56,
        matAutocannon,
        Math.PI / 2
    );
    addCyl(
        autocannonRecoil,
        0.048,
        0.048,
        0.16,
        14,
        0,
        0,
        2.54,
        matSteel,
        Math.PI / 2
    );
    addCyl(
        autocannonRecoil,
        0.025,
        0.025,
        0.04,
        12,
        0,
        0,
        2.62,
        matBore,
        Math.PI / 2
    );

    const vega = new THREE.Group();
    vega.position.set(-0.56, 1.06, -0.28);
    addCyl(vega, 0.2, 0.22, 0.07, 18, 0, -0.4, 0, matArmorDark);
    addCyl(vega, 0.12, 0.15, 0.22, 16, 0, -0.28, 0, matArmor);
    addCyl(vega, 0.16, 0.16, 0.04, 16, 0, -0.24, 0, matSteel);
    addBevelBox(vega, 0.4, 0.48, 0.36, 0, 0, 0, matArmor, 0.065, 0.026);
    addBevelBox(
        vega,
        0.44,
        0.38,
        0.18,
        0,
        0.02,
        0.14,
        matArmorDark,
        0.045,
        0.02
    );
    addBevelBox(
        vega,
        0.27,
        0.29,
        0.04,
        0,
        0.02,
        0.225,
        matGlassBright,
        0.03,
        0.01
    );
    addBevelBox(
        vega,
        0.048,
        0.49,
        0.28,
        -0.23,
        0.02,
        0.08,
        matArmorLight,
        0.02,
        0.012
    );
    addBevelBox(
        vega,
        0.048,
        0.49,
        0.28,
        0.23,
        0.02,
        0.08,
        matArmorLight,
        0.02,
        0.012
    );
    addBolt(vega, -0.16, 0.22, 0.22, Math.PI / 2);
    addBolt(vega, 0.16, 0.22, 0.22, Math.PI / 2);
    opticsGroup.add(vega);

    addCyl(opticsGroup, 0.03, 0.04, 0.84, 12, -0.06, 0.96, -0.74, matArmorDark);
    addCyl(
        opticsGroup,
        0.068,
        0.068,
        0.19,
        14,
        -0.06,
        1.38,
        -0.74,
        matArmorLight
    );
    addCyl(
        opticsGroup,
        0.048,
        0.056,
        0.08,
        12,
        0.56,
        0.54,
        -0.84,
        matArmorDark
    );
    addCyl(
        opticsGroup,
        0.026,
        0.036,
        0.74,
        12,
        0.56,
        0.92,
        -0.84,
        matArmorDark
    );
    addBox(opticsGroup, 0.18, 0.026, 0.03, 0.56, 1.13, -0.84, matSteel);
    addCyl(
        opticsGroup,
        0.062,
        0.062,
        0.16,
        14,
        0.56,
        1.29,
        -0.84,
        matArmorLight
    );
    addCyl(
        opticsGroup,
        0.046,
        0.054,
        0.08,
        12,
        -0.36,
        0.54,
        -0.94,
        matArmorDark
    );
    addCyl(
        opticsGroup,
        0.028,
        0.04,
        0.16,
        10,
        -0.36,
        0.64,
        -0.94,
        matArmorDark
    );
    addCyl(
        opticsGroup,
        0.018,
        0.024,
        0.1,
        8,
        -0.36,
        0.74,
        -0.94,
        matArmorLight
    );
    addCyl(opticsGroup, 0.008, 0.012, 1.56, 8, -0.36, 1.48, -0.94, matSteel);

    addBevelBox(
        opticsGroup,
        0.28,
        0.1,
        0.28,
        0.56,
        0.58,
        0.16,
        matArmorDark,
        0.03,
        0.014
    );
    addBevelBox(
        opticsGroup,
        0.34,
        0.19,
        0.34,
        0.56,
        0.72,
        0.18,
        matArmorDark,
        0.045,
        0.018
    );
    addBevelBox(
        opticsGroup,
        0.23,
        0.11,
        0.04,
        0.56,
        0.725,
        0.35,
        matOpticDark,
        0.02,
        0.008
    );
    addCyl(
        opticsGroup,
        0.04,
        0.04,
        0.05,
        14,
        0.5,
        0.725,
        0.36,
        matOpticDark,
        Math.PI / 2
    );
    addCyl(
        opticsGroup,
        0.032,
        0.032,
        0.05,
        14,
        0.62,
        0.725,
        0.36,
        matGlassBright,
        Math.PI / 2
    );
    addBevelBox(
        opticsGroup,
        0.36,
        0.032,
        0.11,
        0.56,
        0.825,
        0.32,
        matArmorLight,
        0.014,
        0.008
    );
    addCyl(opticsGroup, 0.068, 0.068, 0.14, 16, 0.16, 0.66, -0.1, matArmorDark);

    for (const side of [-1, 1]) {
        const smokeBank = new THREE.Group();
        smokeBank.position.set(side * 1.4, 0.42, 0.18);
        smokeBank.rotation.y = side * 0.26;
        addBox(
            smokeBank,
            0.44,
            0.28,
            0.38,
            -side * 0.2,
            -0.14,
            -0.14,
            matArmorDark
        );
        addBox(
            smokeBank,
            0.38,
            0.34,
            0.28,
            -side * 0.06,
            -0.16,
            -0.06,
            matArmor
        );
        addBevelBox(
            smokeBank,
            0.44,
            0.28,
            0.28,
            0,
            0.04,
            -0.04,
            matArmorDark,
            0.045,
            0.02
        );
        addBox(
            smokeBank,
            0.04,
            0.3,
            0.3,
            -side * 0.22,
            0.04,
            -0.02,
            matArmorLight
        );
        addBox(
            smokeBank,
            0.04,
            0.3,
            0.3,
            side * 0.22,
            0.04,
            -0.02,
            matArmorLight
        );
        addBolt(smokeBank, -side * 0.16, -0.14, 0.09, Math.PI / 2);
        addBolt(smokeBank, side * 0.06, -0.14, 0.09, Math.PI / 2);
        for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 3; c++) {
                const tube = new THREE.Group();
                tube.position.set((c - 1) * 0.11, r * 0.11, 0.08);
                tube.rotation.x = -0.3;
                addCyl(
                    tube,
                    0.044,
                    0.044,
                    0.28,
                    12,
                    0,
                    0,
                    0,
                    matArmor,
                    Math.PI / 2
                );
                addCyl(
                    tube,
                    0.034,
                    0.034,
                    0.045,
                    12,
                    0,
                    0,
                    0.14,
                    matBore,
                    Math.PI / 2
                );
                smokeBank.add(tube);
            }
        }
        opticsGroup.add(smokeBank);
    }

    const fxGroup = new THREE.Group();
    turretPivot.add(fxGroup);

    const mainFlashGroup = new THREE.Group();
    mainFlashGroup.position.set(0, 0.22, 5.26);
    mainFlashGroup.visible = false;
    fxGroup.add(mainFlashGroup);

    const flashCoreMat = new THREE.MeshBasicMaterial({
        color: 0xfff3b2,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const flashYellowMat = new THREE.MeshBasicMaterial({
        color: 0xffc81a,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const flashRedMat = new THREE.MeshBasicMaterial({
        color: 0xee2e08,
        transparent: true,
        opacity: 0.76,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const coreCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.46, 3.1, 16),
        flashCoreMat
    );
    coreCone.rotation.x = Math.PI / 2;
    coreCone.position.z = 1.4;
    mainFlashGroup.add(coreCone);

    const midCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.94, 4.9, 18),
        flashYellowMat
    );
    midCone.rotation.x = Math.PI / 2;
    midCone.position.z = 2.25;
    mainFlashGroup.add(midCone);

    const outerCone = new THREE.Mesh(
        new THREE.ConeGeometry(1.56, 6.4, 18),
        flashRedMat
    );
    outerCone.rotation.x = Math.PI / 2;
    outerCone.position.z = 2.9;
    mainFlashGroup.add(outerCone);

    const sideRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.04, 0.3, 12, 24),
        flashRedMat
    );
    sideRing.position.z = 0.28;
    mainFlashGroup.add(sideRing);

    const flashSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: fireTex,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
    );
    flashSprite.scale.set(5.4, 5.4, 1);
    flashSprite.position.z = 0.9;
    mainFlashGroup.add(flashSprite);

    const acFlashSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: fireTex,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
    );
    acFlashSprite.position.set(-0.96, 0.72, 2.08);
    acFlashSprite.scale.set(1.3, 1.3, 1);
    acFlashSprite.visible = false;
    fxGroup.add(acFlashSprite);

    const apfsdsGroup = new THREE.Group();
    apfsdsGroup.visible = false;
    scene.add(apfsdsGroup);

    const dartMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.027, 0.96, 12),
        matSteel
    );
    dartMesh.rotation.x = Math.PI / 2;
    apfsdsGroup.add(dartMesh);

    const dartTip = new THREE.Mesh(
        new THREE.ConeGeometry(0.022, 0.18, 12),
        matSteel
    );
    dartTip.rotation.x = Math.PI / 2;
    dartTip.position.z = 0.56;
    apfsdsGroup.add(dartTip);

    for (let f = 0; f < 4; f++) {
        const fin = new THREE.Mesh(
            new THREE.BoxGeometry(0.012, 0.13, 0.24),
            matArmorLight
        );
        fin.rotation.z = (f * Math.PI) / 2;
        fin.position.z = -0.36;
        apfsdsGroup.add(fin);
    }

    const tracerCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.014, 1.85, 8),
        new THREE.MeshBasicMaterial({
            color: 0xffd026,
            transparent: true,
            opacity: 0.96,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
    );
    tracerCore.rotation.x = Math.PI / 2;
    tracerCore.position.z = -1.25;
    apfsdsGroup.add(tracerCore);

    const tracerOuter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.062, 0.01, 2.8, 8),
        new THREE.MeshBasicMaterial({
            color: 0xf22c0c,
            transparent: true,
            opacity: 0.76,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
    );
    tracerOuter.rotation.x = Math.PI / 2;
    tracerOuter.position.z = -1.8;
    apfsdsGroup.add(tracerOuter);

    const sabotPetals = [];
    for (let p = 0; p < 3; p++) {
        const ang = (p / 3) * Math.PI * 2;
        const petal = new THREE.Mesh(
            new THREE.BoxGeometry(0.065, 0.042, 0.3),
            matArmorLight
        );
        petal.visible = false;
        scene.add(petal);
        sabotPetals.push({
            mesh: petal,
            dir: new THREE.Vector3(
                Math.cos(ang),
                Math.sin(ang),
                0.12
            ).normalize()
        });
    }

    const acTracers = [];
    for (let i = 0; i < 6; i++) {
        const tMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.018, 0.012, 1.45, 6),
            new THREE.MeshBasicMaterial({
                color: i % 2 === 0 ? 0xffd426 : 0xff3b14,
                transparent: true,
                opacity: 0.94,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            })
        );
        tMesh.rotation.x = Math.PI / 2;
        tMesh.visible = false;
        scene.add(tMesh);
        acTracers.push({ mesh: tMesh, progress: -1, active: false });
    }

    const smokeParticles = [];
    for (let i = 0; i < 36; i++) {
        const sp = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: smokeTex,
                color: 0xc5c8c6,
                transparent: true,
                opacity: 0,
                depthWrite: false
            })
        );
        sp.visible = false;
        scene.add(sp);
        smokeParticles.push({
            sprite: sp,
            vel: new THREE.Vector3(),
            age: 0,
            life: 1,
            baseScale: 1
        });
    }

    const dustParticles = [];
    for (let i = 0; i < 30; i++) {
        const dp = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: smokeTex,
                color: 0x8e958a,
                transparent: true,
                opacity: 0,
                depthWrite: false
            })
        );
        dp.visible = false;
        scene.add(dp);
        dustParticles.push({
            sprite: dp,
            side: i % 2 === 0 ? -1 : 1,
            age: Math.random() * 1.6,
            life: 1.2 + Math.random() * 0.8,
            xOff: (Math.random() - 0.5) * 0.45
        });
    }

    function spawnMuzzleSmoke() {
        for (let i = 0; i < smokeParticles.length; i++) {
            const p = smokeParticles[i];
            p.sprite.visible = true;
            p.sprite.position.set(
                (Math.random() - 0.5) * 0.4,
                1.54 + (Math.random() - 0.5) * 0.28,
                5.35 + Math.random() * 0.5
            );
            p.vel.set(
                (Math.random() - 0.5) * 2.5,
                0.45 + Math.random() * 1.5,
                1.4 + Math.random() * 4.2
            );
            p.age = 0;
            p.life = 1.2 + Math.random() * 1.4;
            p.baseScale = 0.85 + Math.random() * 1.35;
        }
    }

    const partsInfo = [
        {
            start: 0.14,
            end: 0.28,
            idx: "01",
            name: "DYNAS ERA",
            sub: "REACTIVE ARMOR"
        },
        {
            start: 0.28,
            end: 0.4,
            idx: "02",
            name: "125MM 2A46MS",
            sub: "SMOOTHBORE CANNON"
        },
        {
            start: 0.4,
            end: 0.52,
            idx: "03",
            name: "30MM 2A42",
            sub: "TURRET AUTOCANNON"
        },
        {
            start: 0.52,
            end: 0.62,
            idx: "04",
            name: "VEGA OPTICS",
            sub: "PANORAMIC FCS"
        },
        {
            start: 0.62,
            end: 0.72,
            idx: "05",
            name: "DRIVE SYSTEM",
            sub: "TORSION SUSPENSION"
        }
    ];

    const camKeyframes = [
        { t: 0.0, pos: [-5.0, 1.98, 6.1], look: [0.0, 1.05, 0.55] },
        { t: 0.14, pos: [-4.5, 1.92, 5.6], look: [0.0, 1.1, 0.6] },
        { t: 0.21, pos: [-4.05, 1.8, 4.8], look: [-0.35, 1.08, 1.05] },
        { t: 0.28, pos: [-3.1, 1.72, 5.8], look: [0.0, 1.45, 2.1] },
        { t: 0.34, pos: [2.4, 1.82, 6.3], look: [0.0, 1.52, 2.7] },
        { t: 0.4, pos: [-2.85, 2.48, 3.1], look: [-0.88, 1.92, 0.45] },
        { t: 0.46, pos: [-3.35, 2.42, 1.55], look: [-0.96, 1.88, 0.15] },
        { t: 0.52, pos: [-2.05, 3.22, 2.1], look: [-0.35, 2.2, -0.05] },
        { t: 0.58, pos: [1.85, 3.12, 2.05], look: [-0.25, 2.22, 0.1] },
        { t: 0.62, pos: [-4.35, 0.82, 2.15], look: [-0.8, 0.55, 0.0] },
        { t: 0.68, pos: [-4.85, 0.74, -0.65], look: [-0.9, 0.56, -0.5] },
        { t: 0.72, pos: [-5.75, 1.72, 5.2], look: [0.0, 1.0, 0.1] },
        { t: 0.82, pos: [-6.0, 1.46, 3.7], look: [0.0, 0.95, 0.0] },
        { t: 0.86, pos: [-4.85, 1.8, 6.8], look: [0.0, 1.38, 2.2] },
        { t: 0.94, pos: [-3.75, 1.62, 9.1], look: [0.0, 1.48, 4.8] },
        { t: 1.0, pos: [-4.55, 1.92, 8.0], look: [0.0, 1.4, 3.2] }
    ];

    function smoothstep(edge0, edge1, x) {
        const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
        return t * t * (3 - 2 * t);
    }

    function sampleCamera(p) {
        for (let i = 0; i < camKeyframes.length - 1; i++) {
            const a = camKeyframes[i];
            const b = camKeyframes[i + 1];
            if (p >= a.t && p <= b.t) {
                const k = smoothstep(a.t, b.t, p);
                return {
                    pos: [
                        a.pos[0] + (b.pos[0] - a.pos[0]) * k,
                        a.pos[1] + (b.pos[1] - a.pos[1]) * k,
                        a.pos[2] + (b.pos[2] - a.pos[2]) * k
                    ],
                    look: [
                        a.look[0] + (b.look[0] - a.look[0]) * k,
                        a.look[1] + (b.look[1] - a.look[1]) * k,
                        a.look[2] + (b.look[2] - a.look[2]) * k
                    ]
                };
            }
        }
        const last = camKeyframes[camKeyframes.length - 1];
        return { pos: last.pos, look: last.look };
    }

    let inspectActive = false;
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let orbitYaw = -0.7;
    let orbitPitch = 0.24;
    let orbitRadius = 8.2;
    let targetYaw = -0.7;
    let targetPitch = 0.24;
    let targetRadius = 8.2;
    const orbitTarget = new THREE.Vector3(0, 1.15, 0.2);

    function enterInspectFromCurrentCamera() {
        if (inspectActive) return;
        const offset = camera.position.clone().sub(orbitTarget);
        const r = Math.max(3.2, Math.min(18, offset.length()));
        orbitRadius = targetRadius = r;
        orbitYaw = targetYaw = Math.atan2(offset.x, offset.z);
        orbitPitch = targetPitch = Math.max(
            -0.04,
            Math.min(1.28, Math.asin(offset.y / r))
        );
        inspectActive = true;
    }

    canvas.addEventListener("pointerdown", e => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        enterInspectFromCurrentCamera();
        isDragging = true;
        prevX = e.clientX;
        prevY = e.clientY;
        canvas.classList.add("dragging");
    });

    window.addEventListener("pointermove", e => {
        if (!isDragging) return;
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        prevX = e.clientX;
        prevY = e.clientY;
        targetYaw -= dx * 0.0075;
        targetPitch = Math.max(
            -0.04,
            Math.min(1.32, targetPitch + dy * 0.0065)
        );
    });

    window.addEventListener("pointerup", () => {
        isDragging = false;
        canvas.classList.remove("dragging");
    });

    canvas.addEventListener("dblclick", () => {
        inspectActive = false;
    });

    btnZoomIn.addEventListener("click", () => {
        enterInspectFromCurrentCamera();
        targetRadius = Math.max(3.2, targetRadius - 1.25);
    });

    btnZoomOut.addEventListener("click", () => {
        enterInspectFromCurrentCamera();
        targetRadius = Math.min(18, targetRadius + 1.25);
    });

    btnReset.addEventListener("click", () => {
        inspectActive = false;
    });

    let targetScroll = 0;
    let currentScroll = 0;
    let trackOffset = 0;
    let fireTriggered = false;
    let fireTime = -1;
    let lastAcShot = -1;
    let acShotIndex = 0;

    function onScroll() {
        const maxScroll = Math.max(
            1,
            document.documentElement.scrollHeight - window.innerHeight
        );
        targetScroll = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    function onResize() {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }
    window.addEventListener("resize", onResize);

    const phaseThresholds = [0, 0.14, 0.28, 0.4, 0.52, 0.62, 0.72, 0.84];
    function updateHUD(p) {
        progressBar.style.height = `${(p * 100).toFixed(2)}%`;

        let activePhase = 0;
        for (let i = phaseThresholds.length - 1; i >= 0; i--) {
            if (p >= phaseThresholds[i]) {
                activePhase = i;
                break;
            }
        }
        phaseDots.forEach((d, idx) => {
            d.classList.toggle("active", idx === activePhase);
        });

        const activePart = partsInfo.find(
            info => p >= info.start && p < info.end
        );
        if (activePart) {
            partIndexEl.textContent = activePart.idx;
            partNameEl.textContent = activePart.name;
            partSubEl.textContent = activePart.sub;
            partIndicator.classList.remove("hidden");
        } else {
            partIndicator.classList.add("hidden");
        }
    }

    const clock = new THREE.Clock();
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();

    function animate() {
        requestAnimationFrame(animate);
        const dt = Math.min(0.05, clock.getDelta());
        const elapsed = clock.elapsedTime;

        currentScroll += (targetScroll - currentScroll) * 0.085;
        const p = currentScroll;
        updateHUD(p);

        const eraAmt =
            smoothstep(0.14, 0.2, p) * (1 - smoothstep(0.24, 0.3, p));
        for (const item of eraOffsets) {
            item.mesh.position.set(
                item.base.x + item.delta.x * eraAmt,
                item.base.y + item.delta.y * eraAmt,
                item.base.z + item.delta.z * eraAmt
            );
        }

        const gunExplode =
            smoothstep(0.28, 0.33, p) * (1 - smoothstep(0.37, 0.42, p));
        const acExplode =
            smoothstep(0.4, 0.45, p) * (1 - smoothstep(0.49, 0.54, p));
        const opticsExplode =
            smoothstep(0.52, 0.56, p) * (1 - smoothstep(0.59, 0.63, p));

        opticsGroup.position.y = opticsExplode * 0.22;
        autocannonPivot.position.x = -0.98;
        autocannonPivot.position.y = 0.81;
        autocannonPivot.rotation.x = -acExplode * 0.28;

        const drivingFactor =
            smoothstep(0.71, 0.75, p) * (1 - smoothstep(0.83, 0.86, p));
        const driveSpeed = drivingFactor * 4.9;

        if (drivingFactor > 0.01) {
            const wheelStep = (driveSpeed * dt) / 10.6;
            trackOffset += wheelStep;
            updateTracks(trackOffset);
            for (const w of spinningWheels) {
                w.group.rotation.x += (driveSpeed * dt) / w.radius;
            }
            groundTex.offset.y -= driveSpeed * dt * 0.29;
            groundBump.offset.y -= driveSpeed * dt * 0.29;
        }

        const idleVib = Math.sin(elapsed * 26) * 0.002;
        let hullPitch =
            Math.sin(elapsed * 3.8) * 0.018 * drivingFactor +
            Math.sin(elapsed * 6.4) * 0.008 * drivingFactor;
        let hullRoll = Math.sin(elapsed * 2.9) * 0.012 * drivingFactor;
        let hullY = Math.sin(elapsed * 5.2) * 0.022 * drivingFactor + idleVib;

        if (p < 0.84) {
            fireTriggered = false;
            fireTime = -1;
            mainFlashGroup.visible = false;
            muzzleLight.intensity = 0;
            matMuzzleHeat.opacity = 0;
            apfsdsGroup.visible = false;
            acFlashSprite.visible = false;
            sabotPetals.forEach(s => (s.mesh.visible = false));
            acTracers.forEach(t => {
                t.active = false;
                t.mesh.visible = false;
            });
        } else if (!fireTriggered) {
            fireTriggered = true;
            fireTime = 0;
            lastAcShot = -1;
            spawnMuzzleSmoke();
        }

        let recoilZ = 0;
        let shakeAmt = 0;
        if (fireTime >= 0) {
            fireTime += dt;
            const ft = fireTime % 3.6;
            if (ft < dt && fireTime > 0.2) {
                spawnMuzzleSmoke();
            }

            if (ft < 0.24) {
                mainFlashGroup.visible = true;
                const flashK = 1 - ft / 0.24;
                const s = 0.85 + (1 - flashK) * 0.7;
                mainFlashGroup.scale.set(s * 0.92, s * 0.92, s * 1.18);
                flashCoreMat.opacity = flashK * 0.98;
                flashYellowMat.opacity = flashK * 0.9;
                flashRedMat.opacity = flashK * 0.8;
                flashSprite.material.opacity = flashK * 0.96;
                muzzleLight.position.set(0, 1.8, 6.2);
                muzzleLight.intensity = flashK * 16.0;
                matMuzzleHeat.opacity = 0.75;
            } else {
                mainFlashGroup.visible = false;
                muzzleLight.intensity = 0;
                matMuzzleHeat.opacity = Math.max(
                    0,
                    0.75 * (1 - (ft - 0.24) / 2.2)
                );
            }

            if (ft < 0.09) {
                recoilZ = -0.68 * (ft / 0.09);
                hullPitch -= 0.058 * (ft / 0.09);
                shakeAmt = 0.15 * (1 - ft / 0.09);
            } else if (ft < 0.95) {
                const rec = (ft - 0.09) / 0.86;
                recoilZ = -0.68 * Math.pow(1 - rec, 2.2);
                hullPitch -= 0.058 * Math.pow(1 - rec, 2.6);
                shakeAmt = 0.04 * Math.max(0, 1 - rec * 3);
            }

            if (ft < 1.35) {
                apfsdsGroup.visible = true;
                const dist = ft * 36.0;
                apfsdsGroup.position.set(0, 1.54, 5.45 + dist);
                sabotPetals.forEach((sp, idx) => {
                    sp.mesh.visible = true;
                    const sep = Math.min(2.6, ft * 4.5);
                    sp.mesh.position.set(
                        sp.dir.x * sep,
                        1.54 + sp.dir.y * sep - ft * ft * 2.2,
                        5.45 + dist * 0.72 - ft * 2.4
                    );
                    sp.mesh.rotation.set(ft * 9 + idx, ft * 7, ft * 11);
                });
            } else {
                apfsdsGroup.visible = false;
                sabotPetals.forEach(sp => (sp.mesh.visible = false));
            }

            const acCycle = Math.floor((elapsed * 6.5) % 12);
            if (acCycle !== lastAcShot && ft > 0.35 && ft < 2.2) {
                lastAcShot = acCycle;
                acFlashSprite.visible = true;
                acFlashSprite.scale.set(
                    0.95 + Math.random() * 0.55,
                    0.95 + Math.random() * 0.55,
                    1
                );
                autocannonRecoil.position.z = -0.14;
                const tr = acTracers[acShotIndex % acTracers.length];
                tr.active = true;
                tr.progress = 0;
                tr.mesh.visible = true;
                tr.mesh.position.set(-0.96, 2.04, 2.38);
                acShotIndex++;
            } else {
                acFlashSprite.visible =
                    acCycle === lastAcShot &&
                    (elapsed * 6.5) % 1 < 0.28 &&
                    ft > 0.35 &&
                    ft < 2.2;
            }
            autocannonRecoil.position.z +=
                (0 - autocannonRecoil.position.z) * 0.22;
        }

        for (const tr of acTracers) {
            if (!tr.active) continue;
            tr.progress += dt * 48;
            tr.mesh.position.z = 2.38 + tr.progress;
            if (tr.progress > 36) {
                tr.active = false;
                tr.mesh.visible = false;
            }
        }

        mainGunRecoil.position.z = gunExplode * 0.55 + recoilZ;
        turretPivot.rotation.y =
            Math.sin(elapsed * 0.55) * 0.015 * (1 - drivingFactor);
        tankRoot.position.y = hullY;
        tankRoot.rotation.x = hullPitch;
        tankRoot.rotation.z = hullRoll;

        for (const pSmoke of smokeParticles) {
            if (!pSmoke.sprite.visible) continue;
            pSmoke.age += dt;
            if (pSmoke.age >= pSmoke.life) {
                pSmoke.sprite.visible = false;
                continue;
            }
            const k = pSmoke.age / pSmoke.life;
            pSmoke.sprite.position.addScaledVector(pSmoke.vel, dt);
            pSmoke.vel.multiplyScalar(0.975);
            const scVal = pSmoke.baseScale * (0.7 + k * 2.9);
            pSmoke.sprite.scale.set(scVal, scVal, 1);
            pSmoke.sprite.material.opacity = (1 - k) * 0.5;
        }

        for (const dp of dustParticles) {
            if (drivingFactor < 0.05) {
                dp.sprite.visible = false;
                continue;
            }
            dp.sprite.visible = true;
            dp.age += dt * (0.8 + drivingFactor * 1.4);
            if (dp.age > dp.life) {
                dp.age = 0;
            }
            const k = dp.age / dp.life;
            dp.sprite.position.set(
                dp.side * 1.38 + dp.xOff + (Math.random() - 0.5) * 0.04,
                0.24 + k * 1.15,
                -2.9 - k * 5.8
            );
            const sVal = 0.65 + k * 2.45;
            dp.sprite.scale.set(sVal, sVal, 1);
            dp.sprite.material.opacity =
                Math.sin(k * Math.PI) * 0.38 * drivingFactor;
        }

        const sx = (Math.random() - 0.5) * shakeAmt;
        const sy = (Math.random() - 0.5) * shakeAmt;

        if (inspectActive) {
            orbitYaw += (targetYaw - orbitYaw) * 0.14;
            orbitPitch += (targetPitch - orbitPitch) * 0.14;
            orbitRadius += (targetRadius - orbitRadius) * 0.14;
            const ox =
                orbitTarget.x +
                Math.sin(orbitYaw) * Math.cos(orbitPitch) * orbitRadius;
            const oy = orbitTarget.y + Math.sin(orbitPitch) * orbitRadius;
            const oz =
                orbitTarget.z +
                Math.cos(orbitYaw) * Math.cos(orbitPitch) * orbitRadius;
            camPos.set(ox + sx, Math.max(0.32, oy + sy), oz);
            camLook.copy(orbitTarget);
            camera.position.lerp(camPos, 0.25);
            camera.lookAt(camLook);
        } else {
            const sampled = sampleCamera(p);
            const orbitDriftX =
                Math.sin(elapsed * 0.35) * 0.14 * (1 - drivingFactor);
            const orbitDriftY =
                Math.cos(elapsed * 0.28) * 0.05 * (1 - drivingFactor);
            camPos.set(
                sampled.pos[0] + orbitDriftX + sx,
                sampled.pos[1] + orbitDriftY + sy,
                sampled.pos[2]
            );
            camLook.set(sampled.look[0], sampled.look[1], sampled.look[2]);
            camera.position.lerp(camPos, 0.12);
            camera.lookAt(camLook);
        }

        renderer.render(scene, camera);
    }

    animate();
})();
