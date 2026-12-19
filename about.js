document.addEventListener('DOMContentLoaded', () => {
  const sphere = document.getElementById('sphere');
  const gridBg = document.querySelector('.grid-bg');
  const anchors = document.querySelectorAll('.box-anchor');
  const centerCore = sphere.querySelector('.center-core');
  const boxCaption = document.getElementById('box-caption');
  const boxCaptionInner = document.getElementById('box-caption-inner');

  const aboutSection = document.getElementById('about-section');
  const aboutContent = aboutSection ? aboutSection.querySelector('.about-content') : null;
  const navBrandWrapper = document.querySelector('.nav-brand-wrapper');

  // Captions for each box (Boxes 1–4)
  const boxCaptions = [
    "that's me :)",
    "a picture i took at letchworth state park",
    "fun fact: i love skateboarding!",
    "a painting i made"
  ];

  // Dedicated 3D coordinates around the core for Boxes 1–4 in About view (Desktop)
  const aboutPositions = [
    { x: 350, y: -280, z: 50 },   // Box 1 - me (upper right)
    { x: -200, y: -280, z: 99 },  // Box 2 - mountain (upper left)
    { x: -150, y: 150, z: 144 },  // Box 3 - skate (lower left)
    { x: 220, y: 215, z: 80 }     // Box 4 - painting (lower right)
  ];

  // Mobile coordinates:
  // Box 1 (me) centered horizontally on top
  // Box 2 (mountain) lower left
  // Box 3 (skate) hidden on mobile
  // Box 4 (painting) lower right
  const aboutPositionsMobile = [
    { x: -20, y: -200, z: 80 },     // Box 1 - me (top center)
    { x: -210, y: 265, z: 99 },   // Box 2 - mountain (lower left)
    { x: 210, y: 215, z: 50 },    // Box 3 - skate (hidden on mobile)
    { x: 210, y: 305, z: 50 }     // Box 4 - painting (lower right)
  ];

  const MOBILE_ME_SCALE_MULTIPLIER = 1.2; // Size multiplier for Box 1 (me) on mobile

  const SPHERE_RADIUS = 300;
  const ABOUT_BOX_SCALE = 1.56;
  const MAX_ABOUT_TILT = 5;

  // Hover Spring Physics Configuration (smooth, natural bounce-in)
  const HOVER_SCALE_BOOST = 0.14;              // +14% scale on hover
  const BOTTOM_RIGHT_HOVER_SCALE_BOOST = 0.18; // +18% scale on hover for bottom-right box
  const HOVER_Z_BOOST = 95;                    // Smooth Z lift so hovered box floats above siblings
  const SPRING_STIFFNESS = 230;                // Spring tension
  const SPRING_DAMPING = 17;                   // Underdamped for a gentle, organic overshoot & settle

  // Intro Pop-In & Individual Clockwise Spin Configuration
  let introStartTime = null;
  const INTRO_DELAY = 0.25;
  const INTRO_DURATION = 0.95;   // Extended duration for a smoother deceleration tail
  const INTRO_STAGGER = 0.12;    // Stagger between each box
  const BOX_SPIN_RANGE = -140;   // Degrees of clockwise orbital sweep (negative -> 0 = clockwise)

  // Exit Animation State (mirrors intro sequence)
  let exitStartTime = null;
  let exitTargetUrl = null;
  const EXIT_DURATION = 0.72;
  const EXIT_STAGGER = 0.112;

  function easeOutBack(t) {
    const c1 = 0.85; // Softer overshoot for a gentler settle
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function easeInBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return c3 * t * t * t - c1 * t * t;
  }

  function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  function easeInCubic(t) {
    return t * t * t;
  }

  function isMobile() {
    return window.innerWidth <= 768;
  }

  function isMobileBoxHidden(index) {
    return isMobile() && index === 2; // Hide skateboard (Box 3) on mobile
  }

  function getMobileBoxScaleMultiplier(index) {
    return isMobile() && index === 0 ? MOBILE_ME_SCALE_MULTIPLIER : 1;
  }

  function getActivePositions() {
    return isMobile() ? aboutPositionsMobile : aboutPositions;
  }

  // Reference viewport scale relative to 1920x1080 so 4K scales proportionally
  function getDesktopScale() {
    return Math.max(0.40, Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
  }

  // Consistent perspective across resolutions (matches CSS perspective: 62.5rem)
  function getActivePerspective() {
    return isMobile() ? 1000 : 1000 * getDesktopScale();
  }

  // Matches the 2rem left/right padding on .about-section in mobile view
  function getMobileSideMargin() {
    return parseFloat(getComputedStyle(document.documentElement).fontSize) * 2 || 32;
  }

  // Computes the scale on mobile so the visible box network edges align with the left & right text margins
  function getMobileFittedScale() {
    const margin = getMobileSideMargin();
    const targetSpan = Math.max(200, window.innerWidth - margin * 2);

    let minX = Infinity;
    let maxX = -Infinity;

    for (let i = 0; i < aboutPositionsMobile.length; i++) {
      if (isMobileBoxHidden(i)) continue;
      const pos = aboutPositionsMobile[i];
      const item = boxData[i];
      const mobileMult = getMobileBoxScaleMultiplier(i);
      const halfW = (item ? item.aboutWidth : 250) * 0.5 * ABOUT_BOX_SCALE * mobileMult;
      minX = Math.min(minX, pos.x - halfW);
      maxX = Math.max(maxX, pos.x + halfW);
    }

    const baseSpan = Math.max(1, maxX - minX);
    // Include a small perspective compensation factor (~0.92) since positive z scales boxes slightly up
    const fittedScale = (targetSpan / baseSpan) * 0.92;
    return Math.max(0.32, Math.min(0.64, fittedScale));
  }

  function getResponsiveAboutScale() {
    if (isMobile()) {
      return getMobileFittedScale();
    }
    // 0.64 was the resting scale at 1920x1080; scale up proportionally for 4K/5K
    // Reduce by 20% on 4K monitors so the box network fits comfortably
    const is4K = window.innerWidth >= 2560 || window.innerHeight >= 1440;
    const baseScale = is4K ? 0.64 * 0.8 : 0.64;
    return baseScale * getDesktopScale();
  }

  // Computes the exact X offset on mobile so the projected left/right edges sit equidistant from screen edges
  function getTargetSphereX() {
    if (!isMobile()) {
      return -window.innerWidth * 0.22;
    }

    const S = getResponsiveAboutScale();
    const perspDist = getActivePerspective();
    let minScreenX = Infinity;
    let maxScreenX = -Infinity;

    for (let i = 0; i < aboutPositionsMobile.length; i++) {
      if (isMobileBoxHidden(i)) continue;
      const pos = aboutPositionsMobile[i];
      const item = boxData[i];
      const mobileMult = getMobileBoxScaleMultiplier(i);
      const halfW = (item ? item.aboutWidth : 250) * 0.5 * ABOUT_BOX_SCALE * mobileMult;
      const wz = pos.z * S;
      const persp = perspDist / Math.max(100, perspDist - wz);

      const leftEdge = (pos.x - halfW) * S * persp;
      const rightEdge = (pos.x + halfW) * S * persp;

      minScreenX = Math.min(minScreenX, leftEdge);
      maxScreenX = Math.max(maxScreenX, rightEdge);
    }

    // Shift sphere so the midpoint of the projected edges is at x = 0
    return -((minScreenX + maxScreenX) * 0.5);
  }

  function getTargetSphereY() {
    return isMobile() ? window.innerHeight * 0.03 : window.innerHeight * 0.07;
  }

  // Start directly at the target position (no horizontal slide-in)
  const boxData = [];
  const wirePaths = [];
  const svgNS = 'http://www.w3.org/2000/svg';

  let currentSphereX = getTargetSphereX();
  let currentSphereY = getTargetSphereY();
  let currentSphereScale = getResponsiveAboutScale();

  // Mouse tracking state for subtle About view box tilt & cursor-caption positioning
  let mouseX = window.innerWidth * 0.5;
  let mouseY = window.innerHeight * 0.5;
  let hasMouseMoved = false;
  let lastFrameTime = null;

  function positionCursorCaption(x, y) {
    if (!boxCaption) return;
    boxCaption.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }

  function updateHoverUI() {
    if (exitStartTime !== null || isMobile()) {
      document.body.classList.remove('has-hovered-box');
      if (boxCaption) boxCaption.classList.remove('visible');
      return;
    }

    const hoveredItem = boxData.find((item) => item.isHovered);
    if (hoveredItem) {
      document.body.classList.add('has-hovered-box');
      if (boxCaption && boxCaptionInner) {
        const textChanged = boxCaptionInner.textContent !== hoveredItem.caption;
        boxCaptionInner.textContent = hoveredItem.caption;
        positionCursorCaption(mouseX, mouseY);

        if (textChanged && boxCaption.classList.contains('visible')) {
          // Retrigger bounce when moving directly between two boxes
          boxCaption.classList.remove('visible');
          void boxCaptionInner.offsetWidth;
        }
        boxCaption.classList.add('visible');
      }
    } else {
      document.body.classList.remove('has-hovered-box');
      if (boxCaption) {
        boxCaption.classList.remove('visible');
      }
    }
  }

  function updateBoxDimensions(anchor, width, height) {
    anchor.style.width = `${width}px`;
    anchor.style.height = `${height}px`;
    anchor.style.marginLeft = `-${width / 2}px`;
    anchor.style.marginTop = `-${height / 2}px`;
  }

  function applyAboutImageAspectRatio(item, img) {
    if (item.aboutAspectSet || !img || !img.naturalWidth || !img.naturalHeight) return;
    const rawAspect = img.naturalWidth / img.naturalHeight;
    const aspect = Math.max(0.5, Math.min(2.2, rawAspect));
    // Give me.jpg (index 0) a larger focal footprint while keeping the others balanced (~250x250)
    const targetArea = item.index === 0 ? 96000 : 62500;
    const boxHeight = Math.sqrt(targetArea / aspect);
    const boxWidth = boxHeight * aspect;
    item.aboutWidth = boxWidth;
    item.aboutHeight = boxHeight;
    item.aboutAspectSet = true;
    updateBoxDimensions(item.anchorEl, boxWidth, boxHeight);
    updateAboutLayout();
  }

  window.addEventListener('pointermove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    hasMouseMoved = true;

    if (boxCaption && boxCaption.classList.contains('visible')) {
      positionCursorCaption(mouseX, mouseY);
    }
  });

  document.addEventListener('mouseleave', () => {
    hasMouseMoved = false;
  });

  // Trigger mirrored exit animation before navigating away
  function triggerExit(url) {
    if (exitStartTime !== null) return;
    exitTargetUrl = url;
    exitStartTime = performance.now();
    document.body.classList.add('is-exiting');
    if (navBrandWrapper) {
      navBrandWrapper.classList.add('is-exiting');
    }
    updateHoverUI();

    const totalExitMs = (EXIT_DURATION + (boxData.length - 1) * EXIT_STAGGER + 0.12) * 1000;
    setTimeout(() => {
      window.location.href = exitTargetUrl;
    }, totalExitMs);
  }

  document.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || link.target === '_blank' || href.startsWith('mailto:')) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      e.preventDefault();
      triggerExit(href);
    });
  });

  // Contact Dropdown Toggle
  const contactBtn = document.getElementById('contact-btn');
  const contactDropdown = document.getElementById('contact-dropdown');

  if (contactBtn && contactDropdown) {
    contactBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = contactDropdown.classList.toggle('open');
      contactBtn.setAttribute('aria-expanded', String(isOpen));
    });

    contactDropdown.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.contact-dropdown-wrapper') && contactDropdown.classList.contains('open')) {
        contactDropdown.classList.remove('open');
        contactBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Mobile Hamburger Menu Toggle
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const isOpen = navLinks.classList.toggle('open');
      menuToggle.classList.toggle('open', isOpen);
      menuToggle.setAttribute('aria-expanded', String(isOpen));

      if (!isOpen && contactDropdown && contactDropdown.classList.contains('open')) {
        contactDropdown.classList.remove('open');
        contactBtn.setAttribute('aria-expanded', 'false');
      }
    });

    navLinks.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.navbar') && navLinks.classList.contains('open')) {
        navLinks.classList.remove('open');
        menuToggle.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Hide navbar on scroll down, show on scroll up
  const navbar = document.querySelector('.navbar');
  let lastScrollY = window.scrollY;
  const SCROLL_THRESHOLD = 10;

  window.addEventListener('scroll', () => {
    if (!navbar) return;

    const currentScrollY = window.scrollY;

    // Keep navbar visible when the mobile menu is open or at the very top
    if (currentScrollY <= 10 || (navLinks && navLinks.classList.contains('open'))) {
      navbar.classList.remove('nav-hidden');
      lastScrollY = currentScrollY;
      return;
    }

    if (Math.abs(currentScrollY - lastScrollY) < SCROLL_THRESHOLD) return;

    if (currentScrollY > lastScrollY) {
      // Scrolling down
      navbar.classList.add('nav-hidden');
    } else {
      // Scrolling up
      navbar.classList.remove('nav-hidden');
    }

    lastScrollY = currentScrollY;
  }, { passive: true });

  // Handle browser back/forward cache restoration
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      exitStartTime = null;
      exitTargetUrl = null;
      introStartTime = performance.now();
      document.body.classList.remove('is-exiting');
      if (navBrandWrapper) {
        navBrandWrapper.classList.remove('is-exiting');
      }
      if (aboutSection) {
        aboutSection.classList.add('visible');
      }
    }
  });

  // Initialize Boxes 1–4 and their connecting wires
  anchors.forEach((anchor, index) => {
    const box = anchor.querySelector('.box');
    const aboutImg = box.querySelector('.box-about-img');

    const wire = document.createElement('div');
    wire.className = 'wire';

    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', `-50 0 100 ${SPHERE_RADIUS}`);

    const path = document.createElementNS(svgNS, 'path');
    svg.appendChild(path);
    wire.appendChild(svg);
    sphere.appendChild(wire);

    wirePaths.push({
      pathEl: path,
      phase: index * 1.35,
      length: SPHERE_RADIUS
    });

    const aboutPos = aboutPositions[index] || { x: 0, y: 0, z: 0 };

    const item = {
      index,
      anchorEl: anchor,
      wireEl: wire,
      boxEl: box,
      caption: boxCaptions[index] || '',
      aboutX: aboutPos.x,
      aboutY: aboutPos.y,
      aboutZ: aboutPos.z,
      isHovered: false,
      hoverSpring: 0,
      hoverVel: 0,
      mouseTiltX: 0,
      mouseTiltY: 0,
      aboutWidth: 300,
      aboutHeight: 214,
      aboutAspectSet: false
    };

    if (aboutImg) {
      if (aboutImg.complete && aboutImg.naturalWidth > 0) {
        applyAboutImageAspectRatio(item, aboutImg);
      } else {
        aboutImg.addEventListener('load', () => {
          applyAboutImageAspectRatio(item, aboutImg);
        });
      }
    }

    box.addEventListener('pointerenter', (e) => {
      if (isMobile() || e.pointerType === 'touch') return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      hasMouseMoved = true;
      item.isHovered = true;
      box.classList.add('is-hovered-box');
      updateHoverUI();
    });

    box.addEventListener('pointerleave', () => {
      if (isMobile()) return;
      item.isHovered = false;
      box.classList.remove('is-hovered-box');
      updateHoverUI();
    });

    boxData.push(item);
  });

  function generateWigglePath(time, phase, length = SPHERE_RADIUS) {
    const points = [];
    const steps = 28;
    const amplitude = 14 * Math.min(1, length / SPHERE_RADIUS);
    const frequency = 2.5;

    for (let i = 0; i <= steps; i++) {
      const progress = i / steps;
      const y = progress * length;
      const envelope = Math.sin(Math.PI * progress);
      const wave = Math.sin(progress * Math.PI * 2 * frequency - time + phase);
      const x = wave * amplitude * envelope;
      points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
    }

    return `M ${points.join(' L ')}`;
  }

  function getAboutSphereVerticalBounds() {
    const S = getResponsiveAboutScale();
    const perspDist = getActivePerspective();
    const sphereY = window.innerHeight * 0.07;
    let top = Infinity;
    let bottom = -Infinity;

    for (let i = 0; i < aboutPositions.length; i++) {
      const pos = aboutPositions[i];
      const item = boxData[i];
      const boxH = item ? item.aboutHeight : 214;
      const wz = pos.z * S;
      const persp = perspDist / Math.max(100, perspDist - wz);
      const centerScreenY = (window.innerHeight * 0.5) + (sphereY + pos.y * S) * persp;
      const halfScreenH = (boxH * 0.5 * ABOUT_BOX_SCALE * S) * persp;

      top = Math.min(top, centerScreenY - halfScreenH);
      bottom = Math.max(bottom, centerScreenY + halfScreenH);
    }

    return { top, bottom };
  }

function updateAboutLayout() {
    if (!aboutSection || !aboutContent) return;

    if (isMobile() || window.innerWidth >= 2560) {
      aboutContent.style.marginTop = '';
      return;
    }

    const { bottom: sphereBottom } = getAboutSphereVerticalBounds();
    const contentHeight = aboutContent.offsetHeight;

    // Position the content directly at the "scrolled-to-bottom" resting spot
    // where the bottom of the text aligns with the bottom of the 3D sphere
    const restingTop = Math.max(90, sphereBottom - contentHeight);
    aboutContent.style.marginTop = `${restingTop.toFixed(1)}px`;
  }

  window.addEventListener('resize', updateAboutLayout);
  if (aboutContent && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(updateAboutLayout).observe(aboutContent);
  }

  // Trigger entrance reveal at the final resting position
  updateAboutLayout();
  if (aboutSection) {
    requestAnimationFrame(() => {
      aboutSection.classList.add('visible');
    });
  }

  function animate(timestamp) {
    if (introStartTime === null) {
      introStartTime = timestamp;
    }

    const dt = lastFrameTime !== null
      ? Math.min(0.05, (timestamp - lastFrameTime) * 0.001)
      : 1 / 60;
    lastFrameTime = timestamp;

    const elapsedSec = (timestamp - introStartTime) * 0.001;
    const introElapsed = Math.max(0, elapsedSec - INTRO_DELAY);
    const isExiting = exitStartTime !== null;
    const exitElapsed = isExiting ? Math.max(0, (timestamp - exitStartTime) * 0.001) : 0;

    const targetSphereX = getTargetSphereX();
    const targetSphereY = getTargetSphereY();
    const targetSphereScale = getResponsiveAboutScale();
    const activePositions = getActivePositions();
    const perspDist = getActivePerspective();

    currentSphereX += (targetSphereX - currentSphereX) * 0.08;
    currentSphereY += (targetSphereY - currentSphereY) * 0.08;
    currentSphereScale += (targetSphereScale - currentSphereScale) * 0.08;

    sphere.style.transform = `translate3d(${currentSphereX.toFixed(2)}px, ${currentSphereY.toFixed(2)}px, 0px) scale(${currentSphereScale.toFixed(3)})`;

    // Keep the visible dot-grid gradient centered behind the offset sphere
    if (gridBg) {
      const gridMaskX = currentSphereX * 1.6;
      const gridMaskY = currentSphereY * 1.6;
      gridBg.style.setProperty('--mask-x', `${gridMaskX.toFixed(2)}px`);
      gridBg.style.setProperty('--mask-y', `${gridMaskY.toFixed(2)}px`);
    }

    if (centerCore) {
      let coreScale = 0;
      if (!isExiting) {
        const corePopProgress = Math.min(1, introElapsed / 0.4);
        coreScale = corePopProgress > 0 ? easeOutBack(corePopProgress) : 0;
      } else {
        const totalNetworkExit = EXIT_DURATION + (boxData.length - 1) * EXIT_STAGGER;
        const coreExitStart = Math.max(0, totalNetworkExit - 0.35);
        const coreExitProgress = Math.min(1, Math.max(0, (exitElapsed - coreExitStart) / 0.35));
        coreScale = Math.max(0, 1 - easeInBack(coreExitProgress));
      }
      centerCore.style.opacity = coreScale > 0.01 ? '0.4' : '0';
      centerCore.style.transform = `scale(${coreScale.toFixed(3)})`;
    }

    const timeSec = timestamp * 0.001;
    const refDist = Math.max(650, Math.max(window.innerWidth, window.innerHeight) * 0.75);
    const totalBoxes = boxData.length;

    boxData.forEach((item, index) => {
      // Hide skateboard box and wire on mobile
      if (isMobileBoxHidden(index)) {
        item.anchorEl.style.display = 'none';
        item.wireEl.style.display = 'none';
        return;
      } else {
        item.anchorEl.style.display = '';
        item.wireEl.style.display = '';
      }

      let popFactor = 0;
      let spinAngleDeg = 0;
      let introOpacity = 0;
      let isInteractive = false;

      if (!isExiting) {
        const boxDelay = INTRO_DELAY + index * INTRO_STAGGER;
        const boxTime = Math.max(0, elapsedSec - boxDelay);
        const rawProgress = Math.min(1, boxTime / INTRO_DURATION);

        popFactor = rawProgress > 0 ? easeOutBack(rawProgress) : 0;
        const spinEase = rawProgress > 0 ? easeOutExpo(rawProgress) : 0;

        // Individual clockwise orbital sweep around the core + clockwise card spin
        spinAngleDeg = BOX_SPIN_RANGE * (1 - spinEase);
        introOpacity = Math.min(1, rawProgress * 3);
        isInteractive = rawProgress > 0.25;
      } else {
        // Mirror intro: reverse stagger order (last box collapses first) and spin counter-clockwise back into core
        const reverseIndex = totalBoxes - 1 - index;
        const exitDelay = reverseIndex * EXIT_STAGGER;
        const exitTime = Math.max(0, exitElapsed - exitDelay);
        const exitProgress = Math.min(1, exitTime / EXIT_DURATION);

        popFactor = Math.max(0, 1 - easeInBack(exitProgress));
        const spinEase = easeInCubic(exitProgress);

        spinAngleDeg = BOX_SPIN_RANGE * spinEase;
        introOpacity = Math.max(0, 1 - Math.max(0, (exitProgress - 0.55) / 0.45));
        isInteractive = false;
      }

      // Integrate underdamped spring for hover bounce-in & settle
      const hoverTarget = item.isHovered && !isExiting && !isMobile() ? 1 : 0;
      const springForce = (hoverTarget - item.hoverSpring) * SPRING_STIFFNESS;
      const dampingForce = item.hoverVel * SPRING_DAMPING;
      item.hoverVel += (springForce - dampingForce) * dt;
      item.hoverSpring += item.hoverVel * dt;

      if (Math.abs(hoverTarget - item.hoverSpring) < 0.0005 && Math.abs(item.hoverVel) < 0.0005) {
        item.hoverSpring = hoverTarget;
        item.hoverVel = 0;
      }

      const spinAngleRad = spinAngleDeg * (Math.PI / 180);
      const cosA = Math.cos(spinAngleRad);
      const sinA = Math.sin(spinAngleRad);

      const scaleBoost = index === 3 ? BOTTOM_RIGHT_HOVER_SCALE_BOOST : HOVER_SCALE_BOOST;
      const hoverScaleMultiplier = 1 + scaleBoost * item.hoverSpring;
      const mobileScaleMultiplier = getMobileBoxScaleMultiplier(index);
      const finalScale = Math.max(0, ABOUT_BOX_SCALE * mobileScaleMultiplier * popFactor * hoverScaleMultiplier);

      // Gentle ambient float
      const aboutFloatX = Math.sin(timeSec * 0.7 + index * 2.1) * 7;
      const aboutFloatY = Math.cos(timeSec * 0.6 + index * 1.7) * 6;

      const activePos = activePositions[index] || { x: item.aboutX, y: item.aboutY, z: item.aboutZ };
      const baseX = (activePos.x + aboutFloatX) * popFactor;
      const baseY = (activePos.y + aboutFloatY) * popFactor;

      // Rotate each box's position around the Z axis
      const currentAnchorX = baseX * cosA - baseY * sinA;
      let currentAnchorY = baseX * sinA + baseY * cosA;
      const currentAnchorZ = activePos.z * popFactor;

      // Smoothly lift Z along the same spring so perspective amplification never snaps
      const zBoost = HOVER_Z_BOOST * Math.max(0, item.hoverSpring);
      const activeZ = currentAnchorZ + zBoost;

      // Keep the bottom edge of the bottom-right box (index 3) from dropping below its resting
      // position as it scales up larger on hover
      if (index === 3) {
        const baseWz = currentAnchorZ * currentSphereScale;
        const activeWz = activeZ * currentSphereScale;
        const basePersp = perspDist / Math.max(100, perspDist - baseWz);
        const activePersp = perspDist / Math.max(100, perspDist - activeWz);

        const halfH = item.aboutHeight * 0.5 * ABOUT_BOX_SCALE * popFactor;
        const baseBottomWorld = (currentAnchorY + halfH) * currentSphereScale * basePersp;
        const currentBottomWorld = (currentAnchorY + halfH * hoverScaleMultiplier) * currentSphereScale * activePersp;

        currentAnchorY -= (currentBottomWorld - baseBottomWorld) / (currentSphereScale * activePersp);
      }

      // Project anchor coordinates to screen space to compute subtle per-box tilt toward the cursor
      let targetTiltX = 0;
      let targetTiltY = 0;

      const wx = currentSphereX + currentAnchorX * currentSphereScale;
      const wy = currentSphereY + currentAnchorY * currentSphereScale;
      const wz = activeZ * currentSphereScale;

      const persp = perspDist / Math.max(100, perspDist - wz);
      const boxScreenX = (window.innerWidth * 0.5) + wx * persp;
      const boxScreenY = (window.innerHeight * 0.5) + wy * persp;

      if (hasMouseMoved && !isExiting && !isMobile()) {
        const dx = mouseX - boxScreenX;
        const dy = mouseY - boxScreenY;

        targetTiltY = Math.tanh(dx / refDist) * MAX_ABOUT_TILT;
        targetTiltX = -Math.tanh(dy / refDist) * MAX_ABOUT_TILT;
      }

      item.mouseTiltX += (targetTiltX - item.mouseTiltX) * 0.06;
      item.mouseTiltY += (targetTiltY - item.mouseTiltY) * 0.06;

      // Compute exact distance and direction from the core (0,0,0) to the box anchor
      const wireLength = Math.hypot(currentAnchorX, currentAnchorY, activeZ);
      wirePaths[index].length = wireLength;

      let wireRotX = 0;
      let wireRotY = 0;
      if (wireLength > 0.001) {
        const ux = currentAnchorX / wireLength;
        const uy = currentAnchorY / wireLength;
        const uz = activeZ / wireLength;
        wireRotX = Math.atan2(-uy, Math.hypot(ux, uz)) * (180 / Math.PI);
        wireRotY = Math.atan2(ux, uz) * (180 / Math.PI);
      }

      const A = wireRotY * (Math.PI / 180);
      const B = (wireRotX - 90) * (Math.PI / 180);
      const m20 = -Math.sin(A);
      const m22 = Math.cos(A) * Math.cos(B);
      const billboardAngle = Math.atan2(m20, m22) * (180 / Math.PI);

      item.anchorEl.style.transform = `translate3d(${currentAnchorX.toFixed(2)}px, ${currentAnchorY.toFixed(2)}px, ${activeZ.toFixed(2)}px)`;
      item.wireEl.style.transform = `translate3d(${currentAnchorX.toFixed(2)}px, ${currentAnchorY.toFixed(2)}px, ${activeZ.toFixed(2)}px) rotateY(${wireRotY.toFixed(2)}deg) rotateX(${wireRotX.toFixed(2)}deg) rotateX(-90deg) rotateY(${billboardAngle.toFixed(2)}deg)`;
      item.wireEl.style.opacity = (0.5 * introOpacity).toFixed(3);

      item.boxEl.style.transform = `rotateZ(${spinAngleDeg.toFixed(2)}deg) rotateY(${item.mouseTiltY.toFixed(2)}deg) rotateX(${item.mouseTiltX.toFixed(2)}deg) scale(${finalScale.toFixed(4)})`;
      item.boxEl.style.opacity = introOpacity.toFixed(3);
      item.boxEl.style.pointerEvents = isInteractive ? 'auto' : 'none';
      item.anchorEl.style.zIndex = (item.isHovered || item.hoverSpring > 0.05) && !isExiting ? '50' : '1';
    });

    const time = timestamp * 0.004;
    wirePaths.forEach((item) => {
      const currentLength = Math.max(0, item.length || 0);
      const dStr = generateWigglePath(time, item.phase, currentLength);
      item.pathEl.setAttribute('d', dStr);
    });

    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
});