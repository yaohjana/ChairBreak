// SPDX-License-Identifier: AGPL-3.0-only
// © 2026 Dennis.Z. ChairBreak Three.js 3D Nintendo Switch-style Q-version cute coach.
// 100% offline procedural 3D character with big glossy eyes, cozy casual sweater & sneakers,
// dedicated high-detail hands close-up stage, and office props for all 37 moves.
(() => {
  'use strict';

  const cameraPresets = {
    full:     { front: [0.58, 1.24, 2.88], side: [2.52, 1.20, 0.94], target: [-0.36, 0.78, 0.08], label: '全身坐姿' },
    upper:    { front: [0.44, 1.28, 1.86], side: [1.72, 1.24, 0.66], target: [-0.26, 1.06, 0.10], label: '肩背特寫' },
    fingers:  { front: [0.02, 0.30, 0.74], side: [0.66, 0.24, 0.22], target: [-0.14, 0.02, 0.02], label: '手部模型特寫' },
    forearms: { front: [0.04, 0.32, 0.80], side: [0.72, 0.26, 0.24], target: [-0.15, 0.02, 0.02], label: '前臂模型特寫' },
    face:     { front: [0.22, 1.38, 1.38], side: [1.24, 1.36, 0.50], target: [-0.18, 1.26, 0.08], label: '臉部特寫' },
    feet:     { front: [0.34, 0.38, 1.38], side: [1.28, 0.34, 0.62], target: [-0.18, 0.18, 0.42], label: '腳部特寫' },
    legs:     { front: [0.46, 0.66, 1.82], side: [1.74, 0.62, 0.72], target: [-0.26, 0.44, 0.30], label: '腿部特寫' },
  };

  // Moves that switch to the dedicated high-detail 3D hands & forearms model
  const handStageMoves = new Set(['H1', 'H2', 'H3', 'P2', 'P6']);

  // Every move in src/moves.js (28) and src/routine.js breeze (9) has a dedicated config.
  const moveConfigs = {
    H1: { camera: 'fingers',  focus: 'hands', label: '手指與手掌開合' },
    H2: { camera: 'fingers',  focus: 'hands', label: '手腕左右輕移' },
    H3: { camera: 'forearms', focus: 'hands', label: '前臂與掌心轉向' },
    H4: { camera: 'upper',    focus: 'arms',  label: '手肘與上臂前伸收回' },
    S1: { camera: 'upper',    focus: 'shoulders', label: '肩膀輕抬放下' },
    S2: { camera: 'upper',    focus: 'shoulders', label: '肩膀繞小圈' },
    S3: { camera: 'face',     focus: 'head',      label: '頸部輕轉看側邊' },
    S4: { camera: 'upper',    focus: 'torso',     label: '胸前輕輕展開' },
    T1: { camera: 'upper',    focus: 'torso',     label: '上背與軀幹輕轉' },
    T2: { camera: 'upper',    focus: 'torso',     label: '肩胛輕靠與腰背舒展' },
    L1: { camera: 'feet',     focus: 'feet', label: '腳趾輕輕張合' },
    L2: { camera: 'feet',     focus: 'feet', label: '前腳掌輕抬放回' },
    L3: { camera: 'feet',     focus: 'feet', label: '腳跟輕抬與小腿活動' },
    L4: { camera: 'feet',     focus: 'feet', label: '腳踝輕輕屈伸' },
    L5: { camera: 'legs',     focus: 'legs', label: '小腿前伸與膝部活動' },
    L6: { camera: 'legs',     focus: 'legs', label: '髖部與大腿交替輕抬' },
    L7: { camera: 'full',     focus: 'hips', label: '臀部重心左右輕移' },
    F1: { camera: 'face',     focus: 'face', label: '眉間、臉頰與下顎放鬆' },
    F2: { camera: 'face',     focus: 'face', label: '耳鼻感官與自然呼吸' },
    F3: { camera: 'face',     focus: 'face', label: '眼睛離開螢幕看遠' },
    P1: { camera: 'upper',    focus: 'arms',  label: '水壺輕舉前送舒展' },
    P2: { camera: 'fingers',  focus: 'hands', label: '水壺滾動掌心與前臂' },
    P3: { camera: 'full',     focus: 'torso', label: '離開鍵盤滑鼠的桌面滑手' },
    P4: { camera: 'full',     focus: 'torso', label: '扶穩椅面背脊拉長' },
    P5: { camera: 'face',     focus: 'face',  label: '越過螢幕看遠與視線放鬆' },
    P6: { camera: 'forearms', focus: 'hands', label: '桌緣輕靠手腕與沉肩' },
    B1: { camera: 'upper',    focus: 'face',  label: '隨節拍四拍吸、四拍吐' },
    B2: { camera: 'upper',    focus: 'face',  label: '隨節拍四拍吸、六拍慢吐' },
    settle: { camera: 'feet',  focus: 'feet',  label: '腳跟輕點' },
    warm:   { camera: 'full',  focus: 'legs',  label: '慢慢踏步' },
    sway:   { camera: 'full',  focus: 'legs',  label: '左右點地' },
    march:  { camera: 'legs',  focus: 'legs',  label: '交替抬膝' },
    reach:  { camera: 'upper', focus: 'arms',  label: '交替伸手' },
    heel:   { camera: 'legs',  focus: 'legs',  label: '腳跟向前' },
    swing:  { camera: 'full',  focus: 'arms',  label: '擺臂踏步' },
    slow:   { camera: 'full',  focus: 'legs',  label: '放慢腳步' },
    relax:  { camera: 'feet',  focus: 'feet',  label: '腳踝放鬆' },
  };

  function srgb(hex) {
    return new THREE.Color(hex).convertSRGBToLinear();
  }

  // Dedicated high-detail anatomical 3D hands & forearms model wearing cozy mint-sage sweater cuffs.
  function createDedicatedHandStage() {
    const group = new THREE.Group();
    group.visible = false;

    const matSkin = new THREE.MeshStandardMaterial({ color: srgb(0xebb894), roughness: 0.68, metalness: 0.0 });
    const matNail = new THREE.MeshStandardMaterial({ color: srgb(0xf6d8c6), roughness: 0.38, metalness: 0.02 });
    const matCuff = new THREE.MeshStandardMaterial({ color: srgb(0xf4efe2), roughness: 0.80 });
    const matSleeve = new THREE.MeshStandardMaterial({ color: srgb(0x4b947c), roughness: 0.84 });
    const matDesk = new THREE.MeshStandardMaterial({ color: srgb(0x243d35), roughness: 0.90, metalness: 0.0 });
    const matDeskEdge = new THREE.MeshStandardMaterial({ color: srgb(0x6e4b2c), roughness: 0.80 });
    const matBottle = new THREE.MeshStandardMaterial({ color: srgb(0x2da9d4), transparent: true, opacity: 0.82, roughness: 0.20, metalness: 0.06 });
    const matCap = new THREE.MeshStandardMaterial({ color: srgb(0x135943), roughness: 0.48 });

    const deskSlab = new THREE.Group();
    const deskPad = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.016, 0.50), matDesk);
    deskPad.position.set(0, -0.066, 0.04);
    deskPad.receiveShadow = true;
    const deskBase = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.026, 0.56), matDeskEdge);
    deskBase.position.set(0, -0.084, 0.04);
    deskBase.receiveShadow = true;
    deskSlab.add(deskBase, deskPad);
    deskSlab.visible = false;
    group.add(deskSlab);

    const rollBottle = new THREE.Group();
    const rbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.18, 22), matBottle);
    rbBody.rotation.z = Math.PI / 2;
    const rbNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.028, 0.03, 18), matBottle);
    rbNeck.rotation.z = Math.PI / 2;
    rbNeck.position.x = 0.105;
    const rbCap = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.022, 16), matCap);
    rbCap.rotation.z = Math.PI / 2;
    rbCap.position.x = 0.128;
    rollBottle.add(rbBody, rbNeck, rbCap);
    rollBottle.position.set(0.11, -0.028, 0.06);
    rollBottle.visible = false;
    group.add(rollBottle);

    function makeCapsule(rTop, rBot, len, mat) {
      const g = new THREE.Group();
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 14), mat);
      cyl.rotation.x = Math.PI / 2;
      cyl.position.z = len / 2;
      cyl.castShadow = true;
      const cap1 = new THREE.Mesh(new THREE.SphereGeometry(rTop, 12, 10), mat);
      cap1.position.z = len;
      const cap0 = new THREE.Mesh(new THREE.SphereGeometry(rBot, 12, 10), mat);
      g.add(cyl, cap1, cap0);
      return g;
    }

    function makeHand(side) {
      const root = new THREE.Group();
      root.position.set(side * 0.125, 0.02, -0.18);
      group.add(root);

      const forearm = new THREE.Group();
      root.add(forearm);

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.14, 18), matSleeve);
      sleeve.rotation.x = Math.PI / 2;
      sleeve.position.z = -0.04;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.042, 0.034, 18), matCuff);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.z = 0.042;
      const armSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.036, 0.14, 18), matSkin);
      armSkin.rotation.x = Math.PI / 2;
      armSkin.position.z = 0.12;
      armSkin.castShadow = true;
      forearm.add(sleeve, cuff, armSkin);

      const wrist = new THREE.Group();
      wrist.position.set(0, 0, 0.19);
      forearm.add(wrist);

      const wristBall = new THREE.Mesh(new THREE.SphereGeometry(0.029, 14, 12), matSkin);
      wristBall.scale.set(1.12, 0.72, 0.9);
      wrist.add(wristBall);

      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.024, 0.092), matSkin);
      palm.position.set(0, 0, 0.052);
      palm.castShadow = true;
      const palmPad = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 14), matSkin);
      palmPad.scale.set(1.06, 0.34, 1.05);
      palmPad.position.set(0, -0.002, 0.052);
      const thenar = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), matSkin);
      thenar.scale.set(0.95, 0.65, 1.3);
      thenar.position.set(-side * 0.028, -0.006, 0.036);
      wrist.add(palm, palmPad, thenar);

      const specs = [
        { x: -side * 0.032, l1: 0.042, l2: 0.026, l3: 0.020, r: 0.0095, spread: -1.35 },
        { x: -side * 0.011, l1: 0.046, l2: 0.029, l3: 0.021, r: 0.0098, spread: -0.40 },
        { x:  side * 0.011, l1: 0.043, l2: 0.027, l3: 0.020, r: 0.0094, spread:  0.55 },
        { x:  side * 0.032, l1: 0.034, l2: 0.022, l3: 0.017, r: 0.0082, spread:  1.45 },
      ];
      const fingers = [];
      for (const sp of specs) {
        const mcp = new THREE.Group();
        mcp.position.set(sp.x, 0.001, 0.098);
        mcp.add(makeCapsule(sp.r * 0.92, sp.r, sp.l1, matSkin));
        const pip = new THREE.Group();
        pip.position.set(0, 0, sp.l1);
        pip.add(makeCapsule(sp.r * 0.84, sp.r * 0.90, sp.l2, matSkin));
        mcp.add(pip);
        const dip = new THREE.Group();
        dip.position.set(0, 0, sp.l2);
        dip.add(makeCapsule(sp.r * 0.72, sp.r * 0.82, sp.l3, matSkin));
        const nail = new THREE.Mesh(new THREE.BoxGeometry(sp.r * 1.15, 0.003, sp.l3 * 0.55), matNail);
        nail.position.set(0, sp.r * 0.74, sp.l3 * 0.62);
        dip.add(nail);
        pip.add(dip);
        wrist.add(mcp);
        fingers.push({ mcp, pip, dip, spread: sp.spread * side });
      }

      const thumbCmc = new THREE.Group();
      thumbCmc.position.set(-side * 0.046, -0.005, 0.040);
      thumbCmc.add(makeCapsule(0.010, 0.012, 0.036, matSkin));
      const thumbIp = new THREE.Group();
      thumbIp.position.set(0, 0, 0.036);
      thumbIp.add(makeCapsule(0.0085, 0.0098, 0.028, matSkin));
      const thumbNail = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.003, 0.014), matNail);
      thumbNail.position.set(0, 0.0085, 0.016);
      thumbIp.add(thumbNail);
      thumbCmc.add(thumbIp);
      wrist.add(thumbCmc);

      return { root, forearm, wrist, fingers, thumbCmc, thumbIp, side };
    }

    const leftHand = makeHand(-1);
    const rightHand = makeHand(1);

    function resetHand(h) {
      h.root.visible = true;
      h.root.position.set(h.side * 0.125, 0.02, -0.18);
      h.root.rotation.set(0, 0, 0);
      h.forearm.rotation.set(0, 0, 0);
      h.wrist.rotation.set(0, 0, 0);
      for (const f of h.fingers) {
        f.mcp.rotation.set(0.10, 0, 0);
        f.pip.rotation.set(0.14, 0, 0);
        f.dip.rotation.set(0.10, 0, 0);
      }
      h.thumbCmc.rotation.set(0.08, -h.side * 0.58, 0);
      h.thumbIp.rotation.set(0.10, 0, 0);
    }

    function applyMove(id, t, amp) {
      resetHand(leftHand);
      resetHand(rightHand);
      deskSlab.visible = false;
      rollBottle.visible = false;

      switch (id) {
        case 'H1': {
          const open = (Math.sin(t * 1.9) + 1) * 0.5;
          const curl = (1 - open) * amp;
          const spread = open * 0.16 * amp;
          for (const h of [leftHand, rightHand]) {
            h.root.position.set(-h.side * 0.11, -0.18, 0.04);
            h.root.rotation.set(-1.32, -h.side * 0.12, 0);
            h.forearm.rotation.set(0, 0, 0);
            h.wrist.rotation.set(0.05, 0, 0);
            for (const f of h.fingers) {
              f.mcp.rotation.set(0.06 + curl * 1.20, f.spread * spread, 0);
              f.pip.rotation.set(0.08 + curl * 1.25, 0, 0);
              f.dip.rotation.set(0.06 + curl * 0.85, 0, 0);
            }
            h.thumbCmc.rotation.set(0.10 + curl * 0.35, -h.side * (0.78 - curl * 0.42), 0);
            h.thumbIp.rotation.set(0.08 + curl * 0.45, 0, 0);
          }
          break;
        }
        case 'H2': {
          const sway = Math.sin(t * 2.1) * 0.36 * amp;
          for (const h of [leftHand, rightHand]) {
            h.wrist.rotation.y = sway;
            for (const f of h.fingers) {
              f.mcp.rotation.set(0.08, 0, 0);
              f.pip.rotation.set(0.10, 0, 0);
              f.dip.rotation.set(0.06, 0, 0);
            }
          }
          break;
        }
        case 'H3': {
          const turn = ((Math.sin(t * 1.6) + 1) * 0.5) * Math.PI * amp;
          for (const h of [leftHand, rightHand]) {
            h.forearm.rotation.z = h.side * turn;
            for (const f of h.fingers) {
              f.mcp.rotation.set(0.12, 0, 0);
              f.pip.rotation.set(0.16, 0, 0);
              f.dip.rotation.set(0.10, 0, 0);
            }
          }
          break;
        }
        case 'P2': {
          const roll = Math.sin(t * 1.9) * amp;
          deskSlab.visible = true;
          rollBottle.visible = true;
          rollBottle.position.set(0.11, -0.028, 0.06 + roll * 0.070);
          rollBottle.rotation.x = roll * 2.4;
          // Left hand rests cleanly ON TOP of desk pad (top = -0.058), right palm rolls bottle top (+0.002)
          leftHand.root.position.set(-0.145, -0.036, -0.18);
          rightHand.root.position.set(0.11, 0.024, -0.18 + roll * 0.070);
          rightHand.wrist.rotation.x = 0.02;
          for (const f of rightHand.fingers) {
            f.mcp.rotation.set(0.08, 0, 0);
            f.pip.rotation.set(0.10, 0, 0);
            f.dip.rotation.set(0.08, 0, 0);
          }
          break;
        }
        case 'P6': {
          const breathe = ((Math.sin(t * 1.2) + 1) * 0.5) * amp;
          deskSlab.visible = true;
          for (const h of [leftHand, rightHand]) {
            // Forearms rest cleanly ON TOP of desk pad (top = -0.058, forearm radius = 0.038)
            h.root.position.set(h.side * 0.13, -0.016, -0.17);
            h.forearm.rotation.z = h.side * Math.PI;
            for (const f of h.fingers) {
              f.mcp.rotation.set(0.24 + breathe * 0.08, 0, 0);
              f.pip.rotation.set(0.32 + breathe * 0.08, 0, 0);
              f.dip.rotation.set(0.20 + breathe * 0.05, 0, 0);
            }
          }
          break;
        }
        default:
          break;
      }
    }

    return { group, applyMove };
  }

  // Nintendo Switch / Animal Crossing-inspired cute Q-version casual coach!
  function createCuteCoach() {
    const root = new THREE.Group();

    const matSkin = new THREE.MeshStandardMaterial({ color: srgb(0xf4c4a0), roughness: 0.62, metalness: 0.0 });
    const matBlush = new THREE.MeshStandardMaterial({ color: srgb(0xf28d82), roughness: 0.78, transparent: true, opacity: 0.65 });
    const matHair = new THREE.MeshStandardMaterial({ color: srgb(0x4b3326), roughness: 0.76, metalness: 0.02 });
    const matSweater = new THREE.MeshStandardMaterial({ color: srgb(0x4b947c), roughness: 0.84, metalness: 0.0 });
    const matCream = new THREE.MeshStandardMaterial({ color: srgb(0xf7f2e4), roughness: 0.78 });
    const matPants = new THREE.MeshStandardMaterial({ color: srgb(0x58748e), roughness: 0.82 });
    const matSneaker = new THREE.MeshStandardMaterial({ color: srgb(0xf6f3ea), roughness: 0.68 });
    const matSneakerTrim = new THREE.MeshStandardMaterial({ color: srgb(0x4b947c), roughness: 0.65 });
    const matSole = new THREE.MeshStandardMaterial({ color: srgb(0xffffff), roughness: 0.55 });
    const matSclera = new THREE.MeshStandardMaterial({ color: srgb(0xffffff), roughness: 0.18 });
    const matIris = new THREE.MeshStandardMaterial({ color: srgb(0x2b1d16), roughness: 0.12, metalness: 0.08 });
    const matIrisGlow = new THREE.MeshStandardMaterial({ color: srgb(0x7c5035), roughness: 0.25 });
    const matShine = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const matBrow = new THREE.MeshStandardMaterial({ color: srgb(0x3e281d), roughness: 0.75 });
    const matSmile = new THREE.MeshStandardMaterial({ color: srgb(0xc76b60), roughness: 0.55 });

    function makeRoundedLimb(rTop, rBot, len, mat) {
      const g = new THREE.Group();
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 18), mat);
      cyl.castShadow = true;
      const top = new THREE.Mesh(new THREE.SphereGeometry(rTop, 16, 12), mat);
      top.position.y = len / 2;
      const bot = new THREE.Mesh(new THREE.SphereGeometry(rBot, 16, 12), mat);
      bot.position.y = -len / 2;
      g.add(cyl, top, bot);
      return g;
    }

    const rig = {};
    const pelvis = new THREE.Group();
    pelvis.position.set(0, 0.54, 0.02);
    root.add(pelvis);
    rig.pelvis = pelvis;

    const hipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 16), matPants);
    hipMesh.scale.set(1.08, 0.66, 0.90);
    hipMesh.castShadow = true;
    pelvis.add(hipMesh);

    // Cozy oversized casual knit hoodie / sweater torso
    const torso = new THREE.Group();
    torso.position.set(0, 0.05, -0.01);
    pelvis.add(torso);
    rig.torso = torso;

    const sweaterBody = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.175, 0.36, 22), matSweater);
    sweaterBody.position.set(0, 0.20, 0);
    sweaterBody.scale.set(1.08, 1.0, 0.84);
    sweaterBody.castShadow = true;
    const sweaterHem = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.026, 12, 26), matCream);
    sweaterHem.rotation.x = Math.PI / 2;
    sweaterHem.scale.set(1.08, 0.84, 1);
    sweaterHem.position.set(0, 0.025, 0);
    const hoodieCollar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.032, 12, 24), matSweater);
    hoodieCollar.rotation.x = Math.PI / 2 + 0.14;
    hoodieCollar.position.set(0, 0.375, 0.01);
    const innerTee = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 10, 22), matCream);
    innerTee.rotation.x = Math.PI / 2 + 0.12;
    innerTee.position.set(0, 0.388, 0.015);
    torso.add(sweaterBody, sweaterHem, hoodieCollar, innerTee);
    rig.chest = sweaterBody;

    // Cute cream hoodie drawstrings on the chest
    for (const sx of [-0.032, 0.032]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.11, 8), matCream);
      cord.position.set(sx, 0.31, 0.135);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), matCream);
      tip.position.set(sx, 0.252, 0.135);
      torso.add(cord, tip);
    }

    // Neck & Big Cute Chibi Head (Kindchenschema: big head, big glossy eyes lower on face, rosy cheeks!)
    const neck = new THREE.Group();
    neck.position.set(0, 0.39, 0.01);
    torso.add(neck);
    rig.neck = neck;

    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.075, 14), matSkin);
    neckMesh.position.y = 0.03;
    neck.add(neckMesh);

    const head = new THREE.Group();
    head.position.set(0, 0.235, 0.015);
    neck.add(head);
    rig.head = head;

    // Soft chubby-cheek chibi head
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.215, 28, 22), matSkin);
    headMesh.scale.set(1.04, 0.96, 0.98);
    headMesh.castShadow = true;
    head.add(headMesh);

    // Cute rounded ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 12), matSkin);
      ear.scale.set(0.60, 1.05, 0.85);
      ear.position.set(side * 0.215, -0.02, -0.01);
      head.add(ear);
    }

    // Fluffy Nintendo-style rounded hair + soft bangs + cute top tuft
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.230, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
      matHair
    );
    hairCrown.scale.set(1.05, 1.02, 1.03);
    hairCrown.position.set(0, 0.025, -0.015);
    hairCrown.rotation.x = -0.22;
    head.add(hairCrown);

    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.205, 20, 16), matHair);
    hairBack.scale.set(1.04, 0.95, 0.82);
    hairBack.position.set(0, -0.015, -0.065);
    head.add(hairBack);

    // Sculpted soft fluffy front bangs
    for (const [bx, by, bz, rx, rz, sx] of [
      [-0.105, 0.125, 0.145, 0.15,  0.34, 1.15],
      [ 0.005, 0.140, 0.165, 0.12, -0.10, 1.35],
      [ 0.110, 0.122, 0.145, 0.15, -0.36, 1.15],
      [-0.175, 0.055, 0.088, 0.0,   0.25, 0.72],
      [ 0.175, 0.055, 0.088, 0.0,  -0.25, 0.72],
    ]) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), matHair);
      tuft.scale.set(sx, 0.68, 0.65);
      tuft.position.set(bx, by, bz);
      tuft.rotation.set(rx, 0, rz);
      head.add(tuft);
    }
    // Cute playful ahoge tuft on top
    const ahoge = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.075, 12), matHair);
    ahoge.position.set(0.03, 0.245, 0.01);
    ahoge.rotation.z = -0.45;
    head.add(ahoge);

    // Big Glossy Expressive Nintendo-Style Eyes (placed slightly below midline for maximum cuteness!)
    function makeCuteEye(side) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.076, -0.008, 0.184);
      eyeGroup.rotation.y = side * 0.24;

      const openGroup = new THREE.Group();
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.044, 18, 14), matSclera);
      sclera.scale.set(0.95, 1.12, 0.45);
      openGroup.add(sclera);

      const pupilGroup = new THREE.Group();
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.033, 18, 14), matIris);
      iris.position.set(0, -0.002, 0.011);
      iris.scale.set(0.94, 1.12, 0.42);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.021, 14, 10), matIrisGlow);
      glow.position.set(0, -0.014, 0.017);
      glow.scale.set(0.92, 0.72, 0.35);
      // Big bright upper-left catchlight + tiny lower-right sparkle!
      const shineBig = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 10, 8), matShine);
      shineBig.position.set(-0.011, 0.013, 0.025);
      const shineSmall = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 8, 6), matShine);
      shineSmall.position.set(0.011, -0.012, 0.025);
      pupilGroup.add(iris, glow, shineBig, shineSmall);
      openGroup.add(pupilGroup);

      // Cute curved upper lash rim
      const lash = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0055, 8, 18, Math.PI * 0.85), matBrow);
      lash.position.set(0, 0.006, 0.014);
      lash.rotation.z = Math.PI * 0.075;
      openGroup.add(lash);

      // Happy closed smiling eye arc (^ ^) shown during blinks & calm breathing!
      const happyArc = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0065, 8, 18, Math.PI * 0.82), matBrow);
      happyArc.position.set(0, -0.006, 0.016);
      happyArc.rotation.z = Math.PI * 0.09;
      happyArc.visible = false;

      eyeGroup.add(openGroup, happyArc);
      head.add(eyeGroup);
      return { eyeGroup, openGroup, pupilGroup, happyArc };
    }
    rig.eyeL = makeCuteEye(-1);
    rig.eyeR = makeCuteEye(1);

    // Cute soft arched eyebrows
    const browL = new THREE.Mesh(new THREE.CapsuleGeometry
      ? new THREE.CylinderGeometry(0.006, 0.006, 0.046, 8)
      : new THREE.CylinderGeometry(0.006, 0.006, 0.046, 8), matBrow);
    browL.rotation.z = Math.PI / 2 + 0.14;
    browL.position.set(-0.078, 0.060, 0.188);
    const browR = browL.clone();
    browR.position.x = 0.078;
    browR.rotation.z = Math.PI / 2 - 0.14;
    head.add(browL, browR);
    rig.browL = browL;
    rig.browR = browR;

    // Rosy peach cheeks!
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), matBlush);
      blush.scale.set(1.25, 0.65, 0.25);
      blush.position.set(side * 0.122, -0.056, 0.168);
      blush.rotation.y = side * 0.42;
      head.add(blush);
    }

    // Tiny cute button nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), matSkin);
    nose.position.set(0, -0.032, 0.208);
    head.add(nose);

    // Warm friendly curved smile
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0055, 8, 18, Math.PI * 0.85), matSmile);
    smile.rotation.z = Math.PI * 1.075;
    smile.position.set(0, -0.068, 0.194);
    head.add(smile);
    rig.smile = smile;

    // Casual cozy arms
    function makeArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.195, 0.335, 0);
      torso.add(shoulder);

      const upper = makeRoundedLimb(0.056, 0.048, 0.22, matSweater);
      upper.position.y = -0.11;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.22, 0);
      shoulder.add(elbow);

      const forearm = makeRoundedLimb(0.046, 0.040, 0.18, matSweater);
      forearm.position.y = -0.09;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.011, 10, 16), matCream);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.18;
      elbow.add(forearm, cuff);

      const hand = new THREE.Group();
      hand.position.set(0, -0.215, 0);
      const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), matSkin);
      mitten.scale.set(0.95, 1.05, 0.78);
      const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), matSkin);
      thumb.position.set(-side * 0.036, 0.008, 0.012);
      hand.add(mitten, thumb);
      elbow.add(hand);

      return { shoulder, elbow, hand };
    }
    rig.armL = makeArm(-1);
    rig.armR = makeArm(1);

    // Casual denim-blue relaxed pants + cute cream & mint canvas sneakers!
    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.105, -0.02, 0.04);
      pelvis.add(hip);

      const thigh = makeRoundedLimb(0.068, 0.058, 0.34, matPants);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(0, 0, 0.17);
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, 0, 0.34);
      hip.add(knee);

      const shin = makeRoundedLimb(0.054, 0.046, 0.34, matPants);
      shin.position.set(0, -0.17, 0);
      const ankleCuff = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.012, 10, 16), matPants);
      ankleCuff.rotation.x = Math.PI / 2;
      ankleCuff.position.y = -0.34;
      knee.add(shin, ankleCuff);

      const ankle = new THREE.Group();
      ankle.position.set(0, -0.39, 0.02);
      knee.add(ankle);

      // Chunky cute Switch-style canvas sneaker!
      const shoeUpper = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), matSneaker);
      shoeUpper.scale.set(0.86, 0.72, 1.45);
      shoeUpper.position.set(0, -0.01, 0.045);
      shoeUpper.castShadow = true;
      const shoeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.018, 0.065), matSneakerTrim);
      shoeStripe.position.set(0, -0.016, 0.032);
      const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.024, 0.195), matSole);
      shoeSole.position.set(0, -0.048, 0.048);
      const toes = new THREE.Group();
      toes.position.set(0, -0.018, 0.12);
      const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 10), matSole);
      toeCap.scale.set(1.06, 0.66, 0.95);
      toes.add(toeCap);
      ankle.add(shoeUpper, shoeStripe, shoeSole, toes);

      return { hip, knee, ankle, toes };
    }
    rig.legL = makeLeg(-1);
    rig.legR = makeLeg(1);

    function resetPose() {
      pelvis.position.set(0, 0.54, 0.02);
      pelvis.rotation.set(0, 0, 0);
      torso.position.set(0, 0.05, -0.01);
      torso.rotation.set(0, 0, 0);
      torso.scale.set(1, 1, 1);
      neck.rotation.set(0, 0, 0);
      head.rotation.set(0, 0, 0);
      browL.position.y = 0.060;
      browR.position.y = 0.060;
      smile.scale.set(1, 1, 1);

      for (const eye of [rig.eyeL, rig.eyeR]) {
        eye.openGroup.visible = true;
        eye.happyArc.visible = false;
        eye.pupilGroup.position.set(0, 0, 0);
      }
      for (const [side, arm] of [[-1, rig.armL], [1, rig.armR]]) {
        arm.shoulder.position.set(side * 0.195, 0.335, 0);
        arm.shoulder.rotation.set(-0.18, 0, side * 0.14);
        arm.elbow.rotation.set(-1.05, 0, -side * 0.20);
        arm.hand.rotation.set(0, 0, 0);
      }
      for (const leg of [rig.legL, rig.legR]) {
        leg.hip.position.y = -0.02;
        leg.hip.rotation.set(0, 0, 0);
        leg.knee.rotation.set(0, 0, 0);
        leg.ankle.rotation.set(0, 0, 0);
        leg.toes.rotation.set(0, 0, 0);
        leg.toes.scale.set(1, 1, 1);
      }
    }

    function setHappyEyes(closed) {
      for (const eye of [rig.eyeL, rig.eyeR]) {
        eye.openGroup.visible = !closed;
        eye.happyArc.visible = closed;
      }
    }

    function applyMove(id, t, amp, isBlinking, sensory, props, bpm) {
      resetPose();
      props.desk.visible = false;
      props.bottle.visible = false;
      props.monitor.visible = false;
      sensory.auraRing.visible = false;
      sensory.breathOrb.visible = false;
      sensory.soundWaveL.visible = false;
      sensory.soundWaveR.visible = false;
      sensory.distantSun.visible = false;

      // Living breath + cheerful blinking
      const breath = Math.sin(t * 1.4) * 0.018;
      rig.chest.scale.set(1.08 + breath, 1.0, 0.84 + breath);
      if (isBlinking) setHappyEyes(true);

      if (amp <= 0.001) return;

      const s1 = Math.sin(t * 2.0);
      const sSlow = Math.sin(t * 1.3);
      const halfL = Math.max(0, Math.sin(t * 2.15));
      const halfR = Math.max(0, -Math.sin(t * 2.15));

      switch (id) {
        case 'H4': {
          const extL = halfL * amp;
          const extR = halfR * amp;
          rig.armL.shoulder.rotation.set(-0.22 - extL * 0.95, 0, -0.10);
          rig.armL.elbow.rotation.set(-1.10 + extL * 0.92, 0, 0);
          rig.armR.shoulder.rotation.set(-0.22 - extR * 0.95, 0, 0.10);
          rig.armR.elbow.rotation.set(-1.10 + extR * 0.92, 0, 0);
          break;
        }
        case 'S1': {
          const lift = ((Math.sin(t * 1.55) + 1) * 0.5) * 0.058 * amp;
          rig.armL.shoulder.position.y = 0.335 + lift;
          rig.armR.shoulder.position.y = 0.335 + lift;
          rig.armL.elbow.rotation.x = -0.35;
          rig.armR.elbow.rotation.x = -0.35;
          break;
        }
        case 'S2': {
          const a = t * 2.0;
          const dy = Math.sin(a) * 0.044 * amp;
          const dz = Math.cos(a) * 0.040 * amp;
          rig.armL.shoulder.position.set(-0.195, 0.335 + dy, dz);
          rig.armR.shoulder.position.set(0.195, 0.335 + dy, dz);
          rig.armL.elbow.rotation.x = -0.45;
          rig.armR.elbow.rotation.x = -0.45;
          break;
        }
        case 'S3': {
          head.rotation.y = Math.sin(t * 1.2) * 0.52 * amp;
          break;
        }
        case 'S4': {
          const open = ((Math.sin(t * 1.45) + 1) * 0.5) * amp;
          torso.rotation.x = -open * 0.08;
          rig.armL.shoulder.position.z = -open * 0.05;
          rig.armR.shoulder.position.z = -open * 0.05;
          rig.armL.shoulder.rotation.set(open * 0.20, 0, -0.16 - open * 0.18);
          rig.armR.shoulder.rotation.set(open * 0.20, 0, 0.16 + open * 0.18);
          rig.armL.elbow.rotation.x = -0.35;
          rig.armR.elbow.rotation.x = -0.35;
          break;
        }
        case 'T1': {
          torso.rotation.y = Math.sin(t * 1.2) * 0.42 * amp;
          rig.armL.shoulder.rotation.set(-0.55, 0.45, -0.10);
          rig.armL.elbow.rotation.set(-1.25, 0, 0.55);
          rig.armR.shoulder.rotation.set(-0.55, -0.45, 0.10);
          rig.armR.elbow.rotation.set(-1.25, 0, -0.55);
          break;
        }
        case 'T2': {
          const tall = ((Math.sin(t * 1.35) + 1) * 0.5) * amp;
          torso.scale.y = 1 + tall * 0.06;
          torso.rotation.x = -tall * 0.06;
          rig.armL.shoulder.position.z = -tall * 0.05;
          rig.armR.shoulder.position.z = -tall * 0.05;
          break;
        }
        case 'L1': {
          const spread = ((Math.sin(t * 2.1) + 1) * 0.5) * amp;
          rig.legL.toes.scale.x = 1 + spread * 0.35;
          rig.legR.toes.scale.x = 1 + spread * 0.35;
          rig.legL.toes.rotation.x = -spread * 0.36;
          rig.legR.toes.rotation.x = -spread * 0.36;
          break;
        }
        case 'L2': {
          rig.legL.ankle.rotation.x = -halfL * 0.38 * amp;
          rig.legR.ankle.rotation.x = -halfR * 0.38 * amp;
          break;
        }
        case 'L3': {
          const lift = ((Math.sin(t * 1.95) + 1) * 0.5) * amp;
          rig.legL.hip.position.y = -0.02 + lift * 0.032;
          rig.legR.hip.position.y = -0.02 + lift * 0.032;
          rig.legL.ankle.rotation.x = lift * 0.32;
          rig.legR.ankle.rotation.x = lift * 0.32;
          break;
        }
        case 'L4': {
          const active = Math.sin(t * 0.65) >= 0 ? rig.legR : rig.legL;
          active.knee.rotation.x = -0.45 * amp;
          active.ankle.rotation.x = Math.sin(t * 2.8) * 0.46 * amp;
          break;
        }
        case 'L5': {
          rig.legL.knee.rotation.x = -halfL * 0.92 * amp;
          rig.legR.knee.rotation.x = -halfR * 0.92 * amp;
          break;
        }
        case 'L6': {
          rig.legL.hip.rotation.x = -halfL * 0.32 * amp;
          rig.legR.hip.rotation.x = -halfR * 0.32 * amp;
          rig.armL.elbow.rotation.x = -0.25;
          rig.armR.elbow.rotation.x = -0.25;
          break;
        }
        case 'L7': {
          const shift = sSlow * amp;
          pelvis.position.x = shift * 0.06;
          pelvis.rotation.z = -shift * 0.05;
          torso.rotation.z = shift * 0.04;
          break;
        }
        case 'F1': {
          const relax = ((Math.sin(t * 1.15) + 1) * 0.5) * amp;
          browL.position.y = 0.060 + relax * 0.010;
          browR.position.y = 0.060 + relax * 0.010;
          smile.scale.set(1 + relax * 0.12, 1 + relax * 0.25, 1);
          if (relax > 0.55) setHappyEyes(true);
          sensory.auraRing.visible = true;
          sensory.auraRing.scale.setScalar(1.08 + relax * 0.14);
          sensory.auraRing.material.opacity = 0.35 + relax * 0.35;
          break;
        }
        case 'F2': {
          const b = (Math.sin(t * 1.1) + 1) * 0.5;
          setHappyEyes(true);
          sensory.breathOrb.visible = true;
          sensory.breathOrb.scale.setScalar(0.65 + b * 0.72 * amp);
          sensory.breathOrb.material.opacity = 0.28 + b * 0.35;
          sensory.soundWaveL.visible = true;
          sensory.soundWaveR.visible = true;
          const wave = 0.90 + ((t * 0.55) % 1) * 0.55;
          sensory.soundWaveL.scale.setScalar(wave);
          sensory.soundWaveR.scale.setScalar(wave);
          sensory.soundWaveL.material.opacity = 0.65 * (1 - ((t * 0.55) % 1));
          sensory.soundWaveR.material.opacity = sensory.soundWaveL.material.opacity;
          break;
        }
        case 'F3': {
          sensory.distantSun.visible = true;
          head.rotation.y = -0.32 * amp;
          head.rotation.x = -0.06 * amp;
          rig.eyeL.pupilGroup.position.x = -0.010;
          rig.eyeR.pupilGroup.position.x = -0.010;
          sensory.distantSun.scale.setScalar(0.96 + Math.sin(t * 0.85) * 0.05);
          break;
        }
        case 'P1': {
          const push = ((Math.sin(t * 1.45) + 1) * 0.5) * amp;
          // Angle both arms inward to physically clasp the left & right ends of the water bottle
          rig.armL.shoulder.rotation.set(-0.62 - push * 0.52, 0.34, 0.08);
          rig.armR.shoulder.rotation.set(-0.62 - push * 0.52, -0.34, -0.08);
          rig.armL.elbow.rotation.set(-0.98 + push * 0.62, 0, 0.36 - push * 0.14);
          rig.armR.elbow.rotation.set(-0.98 + push * 0.62, 0, -0.36 + push * 0.14);
          // Compute exact world midpoint between both hands so the bottle NEVER floats!
          root.updateMatrixWorld(true);
          const posL = new THREE.Vector3();
          const posR = new THREE.Vector3();
          rig.armL.hand.getWorldPosition(posL);
          rig.armR.hand.getWorldPosition(posR);
          props.bottle.visible = true;
          props.bottle.rotation.set(0, 0, Math.PI / 2);
          props.bottle.position.copy(posL).add(posR).multiplyScalar(0.5);
          break;
        }
        case 'P3': {
          const slide = ((Math.sin(t * 1.35) + 1) * 0.5) * amp;
          props.desk.visible = true;
          // Hands touch and glide cleanly along the dark green desk pad (top = 0.688)
          torso.rotation.x = 0.16 * slide;
          rig.armL.shoulder.rotation.set(-0.56 - slide * 0.44, 0.08, -0.06);
          rig.armR.shoulder.rotation.set(-0.56 - slide * 0.44, -0.08, 0.06);
          rig.armL.elbow.rotation.set(-0.88 + slide * 0.56, 0, 0);
          rig.armR.elbow.rotation.set(-0.88 + slide * 0.56, 0, 0);
          break;
        }
        case 'P4': {
          const tall = ((Math.sin(t * 1.3) + 1) * 0.5) * amp;
          torso.scale.y = 1 + tall * 0.06;
          torso.rotation.x = -tall * 0.08;
          rig.armL.shoulder.rotation.set(0.05, 0, -0.14);
          rig.armR.shoulder.rotation.set(0.05, 0, 0.14);
          rig.armL.elbow.rotation.set(-0.12, 0, 0);
          rig.armR.elbow.rotation.set(-0.12, 0, 0);
          break;
        }
        case 'P5': {
          props.desk.visible = true;
          props.monitor.visible = true;
          sensory.distantSun.visible = true;
          // Hands rest naturally ON TOP of desk edge while looking over the monitor
          rig.armL.shoulder.rotation.set(-0.62, 0.10, -0.08);
          rig.armR.shoulder.rotation.set(-0.62, -0.10, 0.08);
          rig.armL.elbow.rotation.set(-0.96, 0, 0.08);
          rig.armR.elbow.rotation.set(-0.96, 0, -0.08);
          head.rotation.y = -0.18 * amp;
          head.rotation.x = -0.12 * amp;
          rig.eyeL.pupilGroup.position.set(-0.006, 0.008, 0);
          rig.eyeR.pupilGroup.position.set(-0.006, 0.008, 0);
          sensory.distantSun.scale.setScalar(0.96 + Math.sin(t * 0.85) * 0.05);
          break;
        }
        case 'B1':
        case 'B2': {
          const inhaleBeats = 4;
          const exhaleBeats = id === 'B2' ? 6 : 4;
          const cycleBeats = inhaleBeats + exhaleBeats;
          const beatPos = ((t * (bpm / 60)) % cycleBeats + cycleBeats) % cycleBeats;
          const phase = beatPos < inhaleBeats
            ? beatPos / inhaleBeats
            : 1 - (beatPos - inhaleBeats) / exhaleBeats;
          const smooth = 0.5 - 0.5 * Math.cos(phase * Math.PI);
          setHappyEyes(true);
          torso.scale.set(1 + smooth * 0.04 * amp, 1 + smooth * 0.03 * amp, 1 + smooth * 0.04 * amp);
          rig.armL.shoulder.position.y = 0.335 + smooth * 0.02 * amp;
          rig.armR.shoulder.position.y = 0.335 + smooth * 0.02 * amp;
          sensory.breathOrb.visible = true;
          sensory.breathOrb.scale.setScalar(0.55 + smooth * 0.95);
          sensory.breathOrb.material.opacity = 0.24 + smooth * 0.36;
          sensory.auraRing.visible = true;
          sensory.auraRing.scale.setScalar(1.0 + smooth * 0.24);
          sensory.auraRing.material.opacity = 0.26 + smooth * 0.34;
          break;
        }
        // 午後微風 9 段
        case 'settle': {
          rig.legL.hip.position.y = -0.02 + halfL * 0.03 * amp;
          rig.legR.hip.position.y = -0.02 + halfR * 0.03 * amp;
          rig.legL.ankle.rotation.x = halfL * 0.26 * amp;
          rig.legR.ankle.rotation.x = halfR * 0.26 * amp;
          break;
        }
        case 'warm': {
          rig.legL.hip.rotation.x = -halfL * 0.22 * amp;
          rig.legR.hip.rotation.x = -halfR * 0.22 * amp;
          rig.armL.elbow.rotation.x = -0.35;
          rig.armR.elbow.rotation.x = -0.35;
          break;
        }
        case 'sway': {
          rig.legR.hip.rotation.y = halfR * 0.36 * amp;
          rig.legL.hip.rotation.y = -halfL * 0.36 * amp;
          break;
        }
        case 'march': {
          rig.legL.hip.rotation.x = -halfL * 0.36 * amp;
          rig.legR.hip.rotation.x = -halfR * 0.36 * amp;
          rig.armL.elbow.rotation.x = -0.28;
          rig.armR.elbow.rotation.x = -0.28;
          break;
        }
        case 'reach': {
          const pL = halfL * amp;
          const pR = halfR * amp;
          rig.armL.shoulder.rotation.set(-0.34 - pL * 0.95, 0, -0.08);
          rig.armL.elbow.rotation.set(-1.05 + pL * 0.88, 0, 0);
          rig.armR.shoulder.rotation.set(-0.34 - pR * 0.95, 0, 0.08);
          rig.armR.elbow.rotation.set(-1.05 + pR * 0.88, 0, 0);
          break;
        }
        case 'heel': {
          rig.legL.knee.rotation.x = -halfL * 0.65 * amp;
          rig.legL.ankle.rotation.x = -halfL * 0.42 * amp;
          rig.legR.knee.rotation.x = -halfR * 0.65 * amp;
          rig.legR.ankle.rotation.x = -halfR * 0.42 * amp;
          break;
        }
        case 'swing': {
          rig.legL.hip.rotation.x = -halfL * 0.26 * amp;
          rig.legR.hip.rotation.x = -halfR * 0.26 * amp;
          rig.armL.shoulder.rotation.set(s1 * 0.42 * amp, 0, -0.12);
          rig.armR.shoulder.rotation.set(-s1 * 0.42 * amp, 0, 0.12);
          rig.armL.elbow.rotation.x = -0.78;
          rig.armR.elbow.rotation.x = -0.78;
          break;
        }
        case 'slow': {
          const slowL = Math.max(0, Math.sin(t * 1.2));
          const slowR = Math.max(0, -Math.sin(t * 1.2));
          rig.legL.hip.rotation.x = -slowL * 0.14 * amp;
          rig.legR.hip.rotation.x = -slowR * 0.14 * amp;
          break;
        }
        case 'relax': {
          const rL = Math.max(0, Math.sin(t * 1.35));
          const rR = Math.max(0, -Math.sin(t * 1.35));
          rig.legL.ankle.rotation.x = rL * 0.20 * amp;
          rig.legR.ankle.rotation.x = rR * 0.20 * amp;
          const drop = ((Math.sin(t * 1.05) + 1) * 0.5) * 0.02 * amp;
          rig.armL.shoulder.position.y = 0.335 - drop;
          rig.armR.shoulder.position.y = 0.335 - drop;
          break;
        }
        default:
          break;
      }
    }

    return { root, applyMove };
  }

  function createStage3D(canvas) {
    if (!canvas || typeof THREE === 'undefined') {
      return {
        supported: false,
        setMove() {},
        setState() {},
        setBpm() {},
        toggleAngle() { return 'front'; },
        toggleZoom() { return '全身坐姿'; },
        getCameraLabel() { return '全身坐姿'; },
        resize() {},
        dispose() {},
      };
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      return {
        supported: false,
        setMove() {},
        setState() {},
        setBpm() {},
        toggleAngle() { return 'front'; },
        toggleZoom() { return '全身坐姿'; },
        getCameraLabel() { return '全身坐姿'; },
        resize() {},
        dispose() {},
      };
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(33, 2.2, 0.1, 30);

    // Warm Nintendo-like soft daylight rig
    const hemi = new THREE.HemisphereLight(0xfffef8, 0x6f9482, 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff5e2, 0.95);
    keyLight.position.set(2.2, 3.8, 3.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 10;
    keyLight.shadow.camera.left = -1.6;
    keyLight.shadow.camera.right = 1.6;
    keyLight.shadow.camera.top = 2.2;
    keyLight.shadow.camera.bottom = -0.5;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xfde6d6, 0.42);
    fillLight.position.set(-2.2, 1.8, 2.0);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0xc2eae0, 0.48);
    rimLight.position.set(-1.6, 2.4, -2.6);
    scene.add(rimLight);

    const matWood = new THREE.MeshStandardMaterial({ color: srgb(0xc69663), roughness: 0.68, metalness: 0.02 });
    const matCushion = new THREE.MeshStandardMaterial({ color: srgb(0x73a88f), roughness: 0.85 });

    const shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(1.05, 36),
      new THREE.ShadowMaterial({ opacity: 0.15 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, 0.001, 0.08);
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // Cute rounded wooden armless chair
    const chair = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.052, 0.48), matWood);
    seat.position.set(0, 0.455, 0);
    seat.castShadow = true; seat.receiveShadow = true;
    const seatPad = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.036, 0.42), matCushion);
    seatPad.position.set(0, 0.495, 0.005);
    seatPad.receiveShadow = true;
    chair.add(seat, seatPad);
    for (const [lx, lz] of [[-0.22, -0.19], [0.22, -0.19], [-0.22, 0.19], [0.22, 0.19]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.017, 0.455, 14), matWood);
      leg.position.set(lx, 0.227, lz);
      leg.castShadow = true;
      chair.add(leg);
    }
    for (const sx of [-0.20, 0.20]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.54, 12), matWood);
      post.position.set(sx, 0.72, -0.215);
      post.rotation.x = -0.06;
      post.castShadow = true;
      chair.add(post);
    }
    for (const sy of [0.75, 0.90]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.105, 0.030), matWood);
      slat.position.set(0, sy, -0.23);
      slat.castShadow = true;
      chair.add(slat);
    }
    scene.add(chair);

    // Shared sensory visual helpers positioned near Q-version head height
    const sensory = {};
    const sensoryAnchor = new THREE.Group();
    sensoryAnchor.position.set(0, 1.24, 0.06);
    scene.add(sensoryAnchor);

    sensory.auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.008, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0xf4c46b, transparent: true, opacity: 0.62 })
    );
    sensory.auraRing.visible = false;
    sensoryAnchor.add(sensory.auraRing);

    sensory.breathOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x8fd4bc, transparent: true, opacity: 0.44 })
    );
    sensory.breathOrb.position.set(0, -0.04, 0.24);
    sensory.breathOrb.visible = false;
    sensoryAnchor.add(sensory.breathOrb);

    sensory.soundWaveL = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.006, 8, 24, Math.PI * 0.8),
      new THREE.MeshBasicMaterial({ color: 0x62b89a, transparent: true, opacity: 0.6 })
    );
    sensory.soundWaveL.position.set(-0.24, -0.01, 0);
    sensory.soundWaveL.rotation.y = Math.PI / 2;
    sensory.soundWaveL.visible = false;
    sensory.soundWaveR = sensory.soundWaveL.clone();
    sensory.soundWaveR.position.x = 0.24;
    sensory.soundWaveR.rotation.y = -Math.PI / 2;
    sensoryAnchor.add(sensory.soundWaveL, sensory.soundWaveR);

    sensory.distantSun = new THREE.Mesh(
      new THREE.SphereGeometry(0.10, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0xffe096, transparent: true, opacity: 0.86 })
    );
    sensory.distantSun.position.set(-0.88, 1.48, -0.65);
    sensory.distantSun.visible = false;
    scene.add(sensory.distantSun);

    // Interactive office props (deep matte sage-charcoal desk pad + walnut desk + monitor + bottle)
    const props = {};
    const matDesk = new THREE.MeshStandardMaterial({ color: srgb(0x6e4b2c), roughness: 0.78 });
    const matDeskMat = new THREE.MeshStandardMaterial({ color: srgb(0x243d35), roughness: 0.90 });
    const matDark = new THREE.MeshStandardMaterial({ color: srgb(0x222830), roughness: 0.65 });
    const matScreen = new THREE.MeshStandardMaterial({ color: srgb(0x6da697), emissive: srgb(0x143029), emissiveIntensity: 0.4, roughness: 0.3 });
    const matBottle = new THREE.MeshStandardMaterial({ color: srgb(0x2da9d4), transparent: true, opacity: 0.82, roughness: 0.20, metalness: 0.06 });
    const matCap = new THREE.MeshStandardMaterial({ color: srgb(0x135943), roughness: 0.48 });

    const deskGroup = new THREE.Group();
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.04, 0.52), matDesk);
    deskTop.position.set(0, 0.66, 0.56);
    deskTop.receiveShadow = true;
    const deskPadFull = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.008, 0.44), matDeskMat);
    deskPadFull.position.set(0, 0.684, 0.56);
    deskPadFull.receiveShadow = true;
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.016, 0.13), matDark);
    kb.position.set(-0.04, 0.696, 0.64);
    const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), matDark);
    mouse.scale.set(0.85, 0.55, 1.25);
    mouse.position.set(0.24, 0.696, 0.64);
    deskGroup.add(deskTop, deskPadFull, kb, mouse);
    for (const lx of [-0.48, 0.48]) {
      const dLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 10), matDark);
      dLeg.position.set(lx, 0.33, 0.72);
      deskGroup.add(dLeg);
    }
    deskGroup.visible = false;
    scene.add(deskGroup);
    props.desk = deskGroup;

    const monitorGroup = new THREE.Group();
    const mStand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.04), matDark);
    mStand.position.set(0, 0.76, 0.74);
    const mFrame = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.30, 0.024), matDark);
    mFrame.position.set(0, 0.94, 0.72);
    const mPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.26), matScreen);
    mPanel.position.set(0, 0.94, 0.706);
    mPanel.rotation.y = Math.PI;
    monitorGroup.add(mStand, mFrame, mPanel);
    monitorGroup.visible = false;
    scene.add(monitorGroup);
    props.monitor = monitorGroup;

    const bottleGroup = new THREE.Group();
    const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.19, 16), matBottle);
    const bNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.032, 0.035, 14), matBottle);
    bNeck.position.y = 0.11;
    const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 12), matCap);
    bCap.position.y = 0.138;
    bottleGroup.add(bBody, bNeck, bCap);
    bottleGroup.visible = false;
    scene.add(bottleGroup);
    props.bottle = bottleGroup;

    const cuteCoach = createCuteCoach();
    scene.add(cuteCoach.root);

    const handStage = createDedicatedHandStage();
    scene.add(handStage.group);

    let currentMove = 'settle';
    let currentState = 'ready';
    let isEase = false;
    let currentBpm = 72;
    let angle = 'front';
    let zoomMode = 'auto';
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const currentCamPos = new THREE.Vector3(0.54, 1.18, 2.55);
    const currentTarget = new THREE.Vector3(-0.34, 0.78, 0.08);
    const desiredCamPos = currentCamPos.clone();
    const desiredTarget = currentTarget.clone();

    function activePresetKey() {
      if (zoomMode === 'full') return 'full';
      return (moveConfigs[currentMove] || { camera: 'full' }).camera;
    }

    function updateCameraGoal() {
      const preset = cameraPresets[activePresetKey()] || cameraPresets.full;
      const coords = angle === 'side' ? preset.side : preset.front;
      desiredCamPos.set(coords[0], coords[1], coords[2]);
      desiredTarget.set(preset.target[0], preset.target[1], preset.target[2]);
    }

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    let rafId = null;
    let animClock = 0;
    let wallClock = 0;
    let lastFrame = performance.now();

    function frame(now) {
      rafId = requestAnimationFrame(frame);
      if (document.hidden) {
        lastFrame = now;
        return;
      }
      const dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;
      wallClock += dt;

      const playing = currentState === 'playing';
      const activePreview = currentState === 'ready' || currentState === 'waiting';
      const amp = currentState === 'done' || currentState === 'stopped' || currentState === 'paused'
        ? 0
        : isEase ? 0.45 : playing ? 1.0 : activePreview ? 0.65 : 0;

      if (!reducedMotion) {
        const speed = playing ? (isEase ? 0.65 : 1.0) : 0.6;
        animClock += dt * speed;
      } else {
        animClock = 0.85;
      }

      const blinkCycle = wallClock % 3.6;
      const isBlinking = !reducedMotion && blinkCycle > 3.45;

      const useHandStage = zoomMode === 'auto' && handStageMoves.has(currentMove);
      handStage.group.visible = useHandStage;
      chair.visible = !useHandStage;
      shadowPlane.visible = !useHandStage;
      cuteCoach.root.visible = !useHandStage;

      if (useHandStage) {
        props.desk.visible = false;
        props.bottle.visible = false;
        props.monitor.visible = false;
        sensory.auraRing.visible = false;
        sensory.breathOrb.visible = false;
        sensory.soundWaveL.visible = false;
        sensory.soundWaveR.visible = false;
        sensory.distantSun.visible = false;
        handStage.applyMove(currentMove, animClock, amp);
      } else {
        cuteCoach.applyMove(currentMove, animClock, amp, isBlinking, sensory, props, currentBpm);
      }

      const lerpFactor = Math.min(1, dt * 4.5);
      currentCamPos.lerp(desiredCamPos, lerpFactor);
      currentTarget.lerp(desiredTarget, lerpFactor);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentTarget);
      renderer.render(scene, camera);
    }

    updateCameraGoal();
    resize();
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resize).observe(canvas.parentElement);
    }
    rafId = requestAnimationFrame(frame);

    return {
      supported: true,
      setMove(moveId) {
        if (moveId && currentMove !== moveId) {
          currentMove = moveId;
          updateCameraGoal();
        }
      },
      setState(stateName, easeFlag = false) {
        currentState = stateName;
        isEase = Boolean(easeFlag);
      },
      setBpm(value) {
        if (Number.isFinite(value) && value >= 40 && value <= 140) currentBpm = value;
      },
      toggleAngle() {
        angle = angle === 'front' ? 'side' : 'front';
        updateCameraGoal();
        return angle;
      },
      toggleZoom() {
        zoomMode = zoomMode === 'auto' ? 'full' : 'auto';
        updateCameraGoal();
        return this.getCameraLabel();
      },
      getCameraKey() {
        return activePresetKey();
      },
      getCameraLabel() {
        const preset = cameraPresets[activePresetKey()] || cameraPresets.full;
        return preset.label || '全身坐姿';
      },
      resize,
      dispose() {
        if (rafId) cancelAnimationFrame(rafId);
        renderer.dispose();
      },
    };
  }

  const ChairStage3D = { moveConfigs, cameraPresets, createStage3D };
  if (typeof globalThis !== 'undefined') globalThis.ChairStage3D = ChairStage3D;
  if (typeof module !== 'undefined') module.exports = ChairStage3D;
})();
