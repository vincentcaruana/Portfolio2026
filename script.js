document.addEventListener('DOMContentLoaded', () => {
  const viewport = document.getElementById('viewport');
  const world = document.getElementById('world');
  const sphere = document.getElementById('sphere');
  const anchors = document.querySelectorAll('.box-anchor');
  const centerCore = sphere.querySelector('.center-core');
  const gridBg = document.querySelector('.grid-bg');
  const navBrandWrapper = document.querySelector('.nav-brand-wrapper');

  // Project Info overlay elements
  const projectInfoEl = document.getElementById('project-info');
  const projectTitleEl = document.getElementById('project-title');
  const projectCategoryEl = document.getElementById('project-category');
  let titleTimeout = null;

  // Dynamic viewport scaling for the 3D sphere network
  let sphereCssScale = 1;

  function updateSphereScale() {
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      sphereCssScale = 0.7; // Mobile view unchanged
    } else {
      // Reference size ~1440x900; 20% bigger by default, capped so 4K doesn't blow up
      const widthRatio = window.innerWidth / 1440;
      const heightRatio = window.innerHeight / 900;
      const baseScale = Math.min(widthRatio, heightRatio) * 1.2;
      sphereCssScale = Math.max(0.9, Math.min(baseScale, 1.8));
    }
    sphere.style.setProperty('--sphere-scale', sphereCssScale.toFixed(3));
  }
  updateSphereScale();
  window.addEventListener('resize', updateSphereScale);

  // Metadata array for title and project category labeling
  const projectsData = [
    { title: 'Posca Brand Reel', category: 'Motion Design', url: 'Posca.html' },
    { title: 'E.V.E: Emotion Visualizer Engine', category: 'Application Design', url: 'EVE.html' },
    { title: 'AI Toybox Studio', category: 'Installation Design', url: 'AIToyBoxStudio.html' },
    { title: 'Cactus & Rain Poncho', category: 'Apparel Design', url: 'Cactus.html' },
    { title: 'Resonance', category: 'Installation Design', url: 'Resonance.html' },
    { title: 'ST△CKS: Modular Playground', category: 'Installation Design', url: 'Stacks.html' },
    { title: 'Transcendence', category: 'Motion Design', url: 'Transcendence.html' },
    { title: 'Paranoia', category: 'Motion Design', url: 'Paranoia.html' }
  ];

  // Sphere Layout Configuration
  const SPHERE_RADIUS = 300;
  const totalBoxes = anchors.length;

  // Rotation & Selection State
  let targetRotX = -5;
  let targetRotY = 0;
  let currentRotX = -25;
  let currentRotY = -180;

  const AUTO_ROTATE_SPEED = 0.05;
  let isAutoRotating = true;
  let selectedIndex = null;
  let idleWeight = 0;

  // Symmetrical Intro & Exit Animation Configuration
  let introStartTime = null;
  const INTRO_DELAY = 0.25;
  const ANIM_DURATION = 0.85;
  const ANIM_STAGGER = 0.04;
  const SPIN_DURATION = 1.35;
  const TOTAL_TRANSITION_TIME = ANIM_DURATION + (totalBoxes - 1) * ANIM_STAGGER;

  let isExiting = false;
  let exitStartTime = null;

  // Zoom-In Exit State (when clicking an already-selected box)
  let isZoomExiting = false;
  let zoomExitStartTime = null;
  let zoomExitIndex = null;
  const ZOOM_EXIT_DURATION = 0.85;

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInCubic(t) {
    return t * t * t;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // Trigger spin-out & fade-out transition (for navbar links)
  function triggerExit(onComplete) {
    if (isExiting || isZoomExiting) return;
    isExiting = true;
    exitStartTime = performance.now();
    isAutoRotating = false;

    if (navBrandWrapper) {
      navBrandWrapper.classList.add('is-exiting');
    }

    if (titleTimeout) {
      clearTimeout(titleTimeout);
      titleTimeout = null;
    }

    if (projectInfoEl) {
      projectInfoEl.classList.remove('visible');
    }

    // Mirror the intro offset (-180 Y, -20 X) in reverse
    targetRotY = currentRotY - 180;
    targetRotX = currentRotX - 20;

    setTimeout(() => {
      if (typeof onComplete === 'function') {
        onComplete();
      }
    }, TOTAL_TRANSITION_TIME * 1000);
  }

  // Trigger zoom-into-box & fade-out transition (when clicking a selected box)
  function triggerZoomExit(index, onComplete) {
    if (isExiting || isZoomExiting) return;
    isZoomExiting = true;
    zoomExitStartTime = performance.now();
    zoomExitIndex = index;
    isAutoRotating = false;

    if (navBrandWrapper) {
      navBrandWrapper.classList.add('is-exiting');
    }

    if (titleTimeout) {
      clearTimeout(titleTimeout);
      titleTimeout = null;
    }

    if (projectInfoEl) {
      projectInfoEl.classList.remove('visible');
    }

    setTimeout(() => {
      if (typeof onComplete === 'function') {
        onComplete();
      }
    }, ZOOM_EXIT_DURATION * 1000);
  }

  // Intercept navigation links to play spin-out before leaving
  document.querySelectorAll('.navbar a').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || link.target === '_blank' || href.startsWith('mailto:')) return;

      e.preventDefault();
      triggerExit(() => {
        window.location.href = href;
      });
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

  // Sphere Drag Interaction State
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartRotX = 0;
  let dragStartRotY = 0;
  let hasDraggedFar = false;
  const DRAG_SENSITIVITY = 0.35;

  const boxData = [];
  const wirePaths = [];
  const videoCleanupMap = new WeakMap();

  const svgNS = 'http://www.w3.org/2000/svg';

  // Sequential thumbnail pre-warm queue
  const thumbQueue = [];
  let activeThumbItem = null;
  let activeThumbAbort = null;

  function updateBoxDimensions(anchor, width, height) {
    anchor.style.width = `${width}px`;
    anchor.style.height = `${height}px`;
    anchor.style.marginLeft = `-${width / 2}px`;
    anchor.style.marginTop = `-${height / 2}px`;
  }

  function applyAspectRatio(item, width, height) {
    if (item.aspectSet || !width || !height) return;
    const aspect = width / height;
    const isSquare = Math.abs(aspect - 1) < 0.05;
    const boxHeight = isSquare ? 250 : 214;
    const boxWidth = boxHeight * aspect;
    item.worksWidth = boxWidth;
    item.worksHeight = boxHeight;
    item.aspectSet = true;
    updateBoxDimensions(item.anchorEl, boxWidth, boxHeight);
  }

  function applyVideoAspectRatio(item, vid) {
    applyAspectRatio(item, vid.videoWidth, vid.videoHeight);
  }

  function captureFirstFrame(item, vid) {
    if (item.thumbCaptured) return;
    if (!vid.videoWidth || !vid.videoHeight) return;

    if (item.boxEl.querySelector('.box-poster')) {
      item.thumbCaptured = true;
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'box-thumb';
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
      item.boxEl.appendChild(canvas);
      item.thumbCaptured = true;
    }
  }

  function releaseVideoResources(vid) {
    if (!vid) return;
    vid.pause();
    vid.preload = 'none';
    if (vid.hasAttribute('src')) {
      vid.removeAttribute('src');
      vid.load();
    }
  }

  function processNextThumbnail() {
    if (selectedIndex !== null || activeThumbItem !== null || isExiting || isZoomExiting) return;

    while (thumbQueue.length > 0) {
      const nextItem = thumbQueue.shift();
      if (!nextItem.thumbCaptured || !nextItem.aspectSet) {
        loadThumbnailForItem(nextItem);
        return;
      }
    }
  }

  function loadThumbnailForItem(item) {
    const vid = item.videoEl;
    const src = vid?.dataset?.src;
    if (!vid || !src) {
      processNextThumbnail();
      return;
    }

    activeThumbItem = item;
    let settled = false;

    const finish = (requeue) => {
      if (settled) return;
      settled = true;

      clearTimeout(timeoutId);
      vid.removeEventListener('loadedmetadata', onMetadata);
      vid.removeEventListener('loadeddata', onData);
      vid.removeEventListener('error', onError);

      activeThumbItem = null;
      activeThumbAbort = null;

      if (selectedIndex !== item.index) {
        releaseVideoResources(vid);
      }

      if (requeue && (!item.thumbCaptured || !item.aspectSet)) {
        thumbQueue.unshift(item);
      }

      processNextThumbnail();
    };

    const onMetadata = () => {
      applyVideoAspectRatio(item, vid);
    };

    const onData = () => {
      applyVideoAspectRatio(item, vid);
      captureFirstFrame(item, vid);
      finish(false);
    };

    const onError = () => {
      finish(false);
    };

    activeThumbAbort = () => finish(true);

    const timeoutId = setTimeout(() => finish(false), 3500);

    vid.addEventListener('loadedmetadata', onMetadata);
    vid.addEventListener('loadeddata', onData);
    vid.addEventListener('error', onError);

    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'auto';
    vid.src = src;
    vid.load();
  }

  function clearVideoPendingHandlers(vid) {
    const cleanup = videoCleanupMap.get(vid);
    if (cleanup) {
      cleanup();
      videoCleanupMap.delete(vid);
    }
  }

  function safePlayVideo(item) {
    const vid = item.videoEl;
    if (!vid) return;

    const src = vid.dataset.src;
    if (!src) return;

    clearVideoPendingHandlers(vid);
    item.anchorEl.classList.remove('video-ready');

    let cancelled = false;
    let retryCount = 0;
    const MAX_RETRIES = 3;
    let stallTimer = null;

    const markReady = () => {
      if (cancelled) return;
      applyVideoAspectRatio(item, vid);
      captureFirstFrame(item, vid);
      item.anchorEl.classList.add('video-ready');
    };

    const attemptPlay = () => {
      if (cancelled) return;
      const playPromise = vid.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (!cancelled && vid.readyState >= 2) {
              markReady();
            }
          })
          .catch((err) => {
            if (cancelled || err.name === 'AbortError') return;
            console.warn('Video playback deferred or prevented:', err);
          });
      }
    };

    const restartStream = () => {
      if (cancelled || retryCount >= MAX_RETRIES) return;
      retryCount += 1;
      vid.pause();
      vid.src = src;
      vid.load();
      attemptPlay();
    };

    const resetStallWatchdog = () => {
      clearTimeout(stallTimer);
      if (cancelled) return;
      stallTimer = setTimeout(() => {
        if (!cancelled && (vid.readyState < 3 || vid.paused)) {
          restartStream();
        }
      }, 2200);
    };

    const onLoadedData = () => {
      markReady();
      if (vid.paused) attemptPlay();
    };

    const onPlaying = () => {
      clearTimeout(stallTimer);
      markReady();
    };

    const onStalledOrError = () => {
      resetStallWatchdog();
    };

    vid.addEventListener('loadeddata', onLoadedData);
    vid.addEventListener('playing', onPlaying);
    vid.addEventListener('stalled', onStalledOrError);
    vid.addEventListener('error', onStalledOrError);

    videoCleanupMap.set(vid, () => {
      cancelled = true;
      clearTimeout(stallTimer);
      vid.removeEventListener('loadeddata', onLoadedData);
      vid.removeEventListener('playing', onPlaying);
      vid.removeEventListener('stalled', onStalledOrError);
      vid.removeEventListener('error', onStalledOrError);
    });

    vid.muted = true;
    vid.playsInline = true;
    vid.loop = true;
    vid.preload = 'auto';

    vid.src = src;
    vid.load();
    attemptPlay();
    resetStallWatchdog();
  }

  function pauseAndResetVideo(item) {
    const vid = item.videoEl;
    item.anchorEl.classList.remove('video-ready');
    if (!vid) return;
    clearVideoPendingHandlers(vid);

    vid.pause();

    const releaseTimer = setTimeout(() => {
      videoCleanupMap.delete(vid);
      if (selectedIndex !== item.index) {
        releaseVideoResources(vid);
      }
    }, 450);

    videoCleanupMap.set(vid, () => {
      clearTimeout(releaseTimer);
    });
  }

  function normalizeAngle(deg) {
    let a = deg % 360;
    if (a > 180) a -= 360;
    if (a < -180) a += 360;
    return a;
  }

  viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target.closest('.navbar')) return;
    if (selectedIndex !== null || isExiting || isZoomExiting) return;

    isDragging = true;
    hasDraggedFar = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragStartRotX = targetRotX;
    dragStartRotY = targetRotY;

    viewport.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging || isExiting || isZoomExiting) return;

    const deltaX = e.clientX - dragStartX;
    const deltaY = e.clientY - dragStartY;

    if (Math.hypot(deltaX, deltaY) > 5) {
      hasDraggedFar = true;
      isAutoRotating = false;
    }

    if (hasDraggedFar) {
      targetRotY = dragStartRotY + deltaX * DRAG_SENSITIVITY;
      targetRotX = dragStartRotX - deltaY * DRAG_SENSITIVITY;
    }
  });

  const endDrag = () => {
    if (isDragging) {
      isDragging = false;
      viewport.classList.remove('is-dragging');
      if (selectedIndex === null && !isExiting && !isZoomExiting) {
        isAutoRotating = true;
      }
    }
  };

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  // Two-Finger Touchpad Scroll Rotation
  const SCROLL_SENSITIVITY = 0.25;
  let scrollResumeTimer = null;

  viewport.addEventListener('wheel', (e) => {
    if (e.target.closest('.navbar')) return;
    if (selectedIndex !== null || isExiting || isZoomExiting) return;

    // Prevent browser back/forward swipe navigation and page bounce
    e.preventDefault();

    isAutoRotating = false;

    // Normalize delta values across browsers/devices
    const scale = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? window.innerHeight : 1);
    const deltaX = e.deltaX * scale;
    const deltaY = e.deltaY * scale;

    // Rotate sphere in direction of two-finger scroll
    targetRotY -= deltaX * SCROLL_SENSITIVITY;
    targetRotX += deltaY * SCROLL_SENSITIVITY;

    // Resume gentle auto-rotation shortly after touchpad scrolling stops
    clearTimeout(scrollResumeTimer);
    scrollResumeTimer = setTimeout(() => {
      if (!isDragging && selectedIndex === null && !isExiting && !isZoomExiting) {
        isAutoRotating = true;
      }
    }, 600);
  }, { passive: false });

  // Position each stationary anchor on sphere surface & attach 1 single 3D wire
  anchors.forEach((anchor, index) => {
    const box = anchor.querySelector('.box');
    const video = box.querySelector('video');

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

    // Fibonacci Sphere Coordinates
    const phi = Math.acos(1 - (2 * (index + 0.5)) / totalBoxes);
    const theta = Math.PI * (1 + Math.sqrt(5)) * index;

    const x = SPHERE_RADIUS * Math.sin(phi) * Math.cos(theta);
    const y = SPHERE_RADIUS * Math.cos(phi);
    const z = SPHERE_RADIUS * Math.sin(phi) * Math.sin(theta);

    const baseRotX = (phi * 180 / Math.PI) - 90;
    const baseRotY = 90 - (theta * 180 / Math.PI);

    const item = {
      index,
      anchorEl: anchor,
      wireEl: wire,
      boxEl: box,
      videoEl: video,
      x, y, z,
      baseRotX,
      baseRotY,
      selectProgress: 0,
      hoverProgress: 0,
      isHovered: false,
      worksWidth: 300,
      worksHeight: 214,
      aspectSet: false,
      thumbCaptured: false
    };

    boxData.push(item);

    // Immediately set aspect ratio from the poster image once available
    const poster = box.querySelector('.box-poster');
    if (poster) {
      if (poster.complete && poster.naturalWidth) {
        applyAspectRatio(item, poster.naturalWidth, poster.naturalHeight);
      } else {
        poster.addEventListener('load', () => {
          applyAspectRatio(item, poster.naturalWidth, poster.naturalHeight);
        }, { once: true });
      }
    }

    const anchorTransformStr = `translate3d(0px, 0px, 0px) rotateY(${baseRotY.toFixed(2)}deg) rotateX(${baseRotX.toFixed(2)}deg)`;
    const wireTransformStr = `${anchorTransformStr} rotateX(-90deg)`;

    anchor.style.transform = anchorTransformStr;
    wire.style.transform = wireTransformStr;

    box.addEventListener('mouseenter', () => {
      boxData[index].isHovered = true;
    });

    box.addEventListener('mouseleave', () => {
      boxData[index].isHovered = false;
    });

    box.addEventListener('click', (e) => {
      if (hasDraggedFar || isExiting || isZoomExiting) {
        e.stopPropagation();
        return;
      }
      e.stopPropagation();

      // If this box is already in the selected state, zoom into the box and fade out
      if (selectedIndex === index) {
        const targetUrl = projectsData[index]?.url;
        triggerZoomExit(index, () => {
          if (targetUrl) {
            window.location.href = targetUrl;
          }
        });
        return;
      }

      selectBox(index);
    });

    if (video) {
      thumbQueue.push(item);
    } else {
      item.aspectSet = true;
      item.thumbCaptured = true;
    }
  });

  processNextThumbnail();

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

  function selectBox(index) {
    selectedIndex = index;
    isAutoRotating = false;
    sphere.classList.add('has-selected');

    if (activeThumbAbort) {
      activeThumbAbort();
    }

    if (titleTimeout) {
      clearTimeout(titleTimeout);
      titleTimeout = null;
    }

    if (projectInfoEl) {
      projectInfoEl.classList.remove('visible');
    }

    const item = boxData[index];
    const ryRad = Math.atan2(-item.x, item.z);
    const zPrime = -item.x * Math.sin(ryRad) + item.z * Math.cos(ryRad);
    const rxRad = Math.atan2(item.y, zPrime);

    const rawDesiredRotY = ryRad * (180 / Math.PI);
    const desiredRotX = rxRad * (180 / Math.PI);

    let diffY = (rawDesiredRotY - targetRotY) % 360;
    if (diffY > 180) diffY -= 360;
    if (diffY < -180) diffY += 360;

    let diffX = (desiredRotX - targetRotX) % 360;
    if (diffX > 180) diffX -= 360;
    if (diffX < -180) diffX += 360;

    targetRotY = targetRotY + diffY;
    targetRotX = targetRotX + diffX;

    boxData.forEach((boxItem, i) => {
      if (i === index) {
        boxItem.anchorEl.classList.add('selected');
        safePlayVideo(boxItem);
      } else {
        boxItem.anchorEl.classList.remove('selected');
        pauseAndResetVideo(boxItem);
      }
    });

    if (projectsData[index] && projectInfoEl) {
      projectTitleEl.textContent = projectsData[index].title;
      projectCategoryEl.textContent = projectsData[index].category;
      item.boxEl.appendChild(projectInfoEl);

      titleTimeout = setTimeout(() => {
        projectInfoEl.classList.add('visible');
      }, 350);
    }
  }

  function deselectAll() {
    if (isExiting || isZoomExiting) return;
    selectedIndex = null;
    isAutoRotating = true;
    sphere.classList.remove('has-selected');

    if (titleTimeout) {
      clearTimeout(titleTimeout);
      titleTimeout = null;
    }

    boxData.forEach((boxItem) => {
      boxItem.anchorEl.classList.remove('selected');
      pauseAndResetVideo(boxItem);
    });

    if (projectInfoEl) {
      projectInfoEl.classList.remove('visible');
    }

    processNextThumbnail();
  }

  viewport.addEventListener('click', (e) => {
    if (hasDraggedFar || isExiting || isZoomExiting) return;
    if (!e.target.closest('.box-anchor') && !e.target.closest('.navbar')) {
      deselectAll();
    }
  });

  // Restore scene state when navigating back via browser Back-Forward Cache (bfcache)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      isExiting = false;
      exitStartTime = null;
      isZoomExiting = false;
      zoomExitStartTime = null;
      zoomExitIndex = null;

      if (navBrandWrapper) {
        navBrandWrapper.classList.remove('is-exiting');
      }

      selectedIndex = null;
      isAutoRotating = true;
      idleWeight = 0;
      sphere.classList.remove('has-selected');

      currentRotX = -25;
      currentRotY = -180;
      targetRotX = -5;
      targetRotY = 0;

      if (world) {
        world.style.transform = 'translate3d(0px, 0px, 0px)';
      }

      if (titleTimeout) {
        clearTimeout(titleTimeout);
        titleTimeout = null;
      }

      if (projectInfoEl) {
        projectInfoEl.classList.remove('visible');
      }

      boxData.forEach((item) => {
        item.anchorEl.classList.remove('selected');
        item.selectProgress = 0;
        item.hoverProgress = 0;
        item.isHovered = false;
        pauseAndResetVideo(item);
      });

      introStartTime = null;
      processNextThumbnail();
    }
  });

  function animate(timestamp) {
    if (introStartTime === null) {
      introStartTime = timestamp;
    }

    const elapsedSec = (timestamp - introStartTime) * 0.001;
    const introElapsed = Math.max(0, elapsedSec - INTRO_DELAY);
    const exitElapsed = isExiting ? Math.max(0, (timestamp - exitStartTime) * 0.001) : 0;
    const zoomExitElapsed = isZoomExiting ? Math.max(0, (timestamp - zoomExitStartTime) * 0.001) : 0;

    // Progress values for zoom-into-box exit
    const rawZoomProgress = isZoomExiting ? Math.min(1, zoomExitElapsed / ZOOM_EXIT_DURATION) : 0;
    const zoomEase = isZoomExiting ? easeInCubic(rawZoomProgress) : 0;

    if (isAutoRotating) {
      targetRotY += AUTO_ROTATE_SPEED;
    }

    // Symmetrical spin-in and spin-out interpolation
    const introSpinProgress = Math.min(1, introElapsed / SPIN_DURATION);
    let rotLerp = elapsedSec < INTRO_DELAY
      ? 0
      : 0.032 + (1 - easeOutCubic(introSpinProgress)) * 0.038;

    if (isExiting) {
      const exitSpinProgress = Math.min(1, exitElapsed / SPIN_DURATION);
      rotLerp = 0.032 + easeInCubic(exitSpinProgress) * 0.048;
    } else if (isZoomExiting) {
      rotLerp = 0.08 + zoomEase * 0.15;
    }

    currentRotX += (targetRotX - currentRotX) * rotLerp;
    currentRotY += (targetRotY - currentRotY) * rotLerp;

    // Push the entire 3D world forward toward the camera during zoom exit
    const worldZ = isZoomExiting ? zoomEase * 720 : 0;
    if (world) {
      world.style.transform = `translate3d(0px, 0px, ${worldZ.toFixed(2)}px)`;
    }

    sphere.style.transform = `rotateX(${currentRotX.toFixed(2)}deg) rotateY(${currentRotY.toFixed(2)}deg)`;

    if (centerCore) {
      const coreIntro = Math.min(1, introElapsed / ANIM_DURATION);
      const coreExit = isExiting ? Math.min(1, exitElapsed / ANIM_DURATION) : 0;
      const coreIntroEase = coreIntro > 0 ? easeOutCubic(coreIntro) : 0;
      const coreExitEase = 1 - easeInCubic(coreExit);
      const coreZoomEase = isZoomExiting ? Math.max(0, 1 - zoomEase * 2.2) : 1;
      const coreFactor = coreIntroEase * coreExitEase * coreZoomEase;
      centerCore.style.opacity = (0.4 * coreFactor).toFixed(3);
      centerCore.style.transform = `rotateY(${-currentRotY.toFixed(2)}deg) rotateX(${-currentRotX.toFixed(2)}deg) scale(${coreFactor.toFixed(3)})`;
    }

    if (gridBg) {
      const gridIntroRaw = Math.min(1, introElapsed / TOTAL_TRANSITION_TIME);
      const gridIntroOpacity = gridIntroRaw > 0 ? Math.min(1, easeOutCubic(gridIntroRaw) * 1.2) : 0;

      const gridExitRaw = isExiting ? Math.min(1, exitElapsed / TOTAL_TRANSITION_TIME) : 0;
      const gridExitOpacity = isExiting ? Math.max(0, 1 - easeInCubic(gridExitRaw) * 1.2) : 1;

      const gridZoomOpacity = isZoomExiting ? Math.max(0, 1 - easeInOutCubic(rawZoomProgress) * 1.35) : 1;

      gridBg.style.opacity = (gridIntroOpacity * gridExitOpacity * gridZoomOpacity).toFixed(3);
    }

    const timeSec = timestamp * 0.001;

    const targetIdleWeight = (selectedIndex !== null && !isExiting && !isZoomExiting) ? 1 : 0;
    idleWeight += (targetIdleWeight - idleWeight) * 0.05;

    const screenShiftX = Math.sin(timeSec * 0.2) * 30 * idleWeight;
    const radY = currentRotY * (Math.PI / 180);

    const dxSphere = screenShiftX * Math.cos(radY);
    const dzSphere = screenShiftX * Math.sin(radY);

    const rxRad = currentRotX * (Math.PI / 180);

    boxData.forEach((item, index) => {
      // Intro progress (mirrors exit curve & stagger)
      const boxDelay = INTRO_DELAY + index * ANIM_STAGGER;
      const boxTime = Math.max(0, elapsedSec - boxDelay);
      const rawIntroProgress = Math.min(1, boxTime / ANIM_DURATION);
      const introFactor = rawIntroProgress > 0 ? easeOutCubic(rawIntroProgress) : 0;
      const introOpacity = rawIntroProgress > 0 ? Math.min(1, easeOutCubic(rawIntroProgress) * 1.35) : 0;

      // Mirrored exit progress (reverse stagger + easeInCubic)
      let exitFactor = 1;
      let exitOpacity = 1;
      if (isExiting) {
        const reverseIndex = totalBoxes - 1 - index;
        const exitBoxDelay = reverseIndex * ANIM_STAGGER;
        const exitBoxTime = Math.max(0, exitElapsed - exitBoxDelay);
        const rawExitProgress = Math.min(1, exitBoxTime / ANIM_DURATION);
        exitFactor = 1 - easeInCubic(rawExitProgress);
        exitOpacity = Math.max(0, 1 - easeInCubic(rawExitProgress) * 1.35);
      }

      const isZoomTarget = isZoomExiting && (index === zoomExitIndex);

      let zoomOpacity = 1;
      if (isZoomExiting) {
        const fadeT = Math.min(1, rawZoomProgress / 0.5);
        zoomOpacity = Math.max(0, 1 - easeInCubic(fadeT));
      }

      const lifecycleFactor = introFactor * exitFactor;
      const finalOpacity = introOpacity * exitOpacity * zoomOpacity;

      const isSelected = (selectedIndex === index);
      const targetSelect = (isSelected && !isExiting) ? 1 : 0;
      item.selectProgress += (targetSelect - item.selectProgress) * 0.035;

      const targetHover = (item.isHovered && !isExiting && !isZoomExiting) ? 1 : 0;
      item.hoverProgress += (targetHover - item.hoverProgress) * 0.08;

      const sp = item.selectProgress;
      const hp = item.hoverProgress;

      const easeP = sp * sp * (3 - 2 * sp);
      const easeH = hp * hp * (3 - 2 * hp);

      const totalY = normalizeAngle(currentRotY + item.baseRotY);
      const turnProgress = isSelected ? easeP : idleWeight;

      const rot1 = -item.baseRotX * turnProgress;
      const rot2 = -totalY * turnProgress;
      const rot3 = -currentRotX * turnProgress;

      // Calculate max safe scale so the selected box has at least 20% margin on each side
      const isMobile = window.innerWidth <= 768;
      const perspective = 1000;
      const effectiveZ = SPHERE_RADIUS * sphereCssScale;
      const perspectiveFactor = perspective / (perspective - effectiveZ);

      let targetSelectScale = 1.15;
      if (isMobile) {
        const safeWidth = window.innerWidth * 0.8;   // 20% margin on left & right
        const safeHeight = window.innerHeight * 0.8; // 20% margin on top & bottom
        const renderedWidthAt1x = item.worksWidth * sphereCssScale * perspectiveFactor;
        const renderedHeightAt1x = item.worksHeight * sphereCssScale * perspectiveFactor;
        const maxSafeScale = Math.min(
          safeWidth / renderedWidthAt1x,
          safeHeight / renderedHeightAt1x
        );
        targetSelectScale = Math.min(1.15, maxSafeScale);
      }

      const zoomScaleBoost = isZoomTarget ? (1 + zoomEase * 1.6) : 1;
      const baseScale = (1 + ((targetSelectScale - 1) * easeP) + (0.06 * easeH)) * zoomScaleBoost;
      const finalScale = Math.max(0, baseScale * lifecycleFactor);

      const spreadFactor = !isSelected ? (1 + 0.20 * idleWeight) : 1;
      const offsetX = (!isSelected && idleWeight > 0.001) ? dxSphere : 0;
      const offsetZ = (!isSelected && idleWeight > 0.001) ? dzSphere : 0;

      const currentAnchorX = ((item.x * spreadFactor) + offsetX) * lifecycleFactor;
      const currentAnchorY = (item.y * spreadFactor) * lifecycleFactor;
      const currentAnchorZ = ((item.z * spreadFactor) + offsetZ) * lifecycleFactor;

      const anchorTransformStr = `translate3d(${currentAnchorX.toFixed(2)}px, ${currentAnchorY.toFixed(2)}px, ${currentAnchorZ.toFixed(2)}px) rotateY(${item.baseRotY.toFixed(2)}deg) rotateX(${item.baseRotX.toFixed(2)}deg)`;

      const wireLength = Math.hypot(currentAnchorX, currentAnchorY, currentAnchorZ);
      wirePaths[index].length = wireLength;

      let wireRotX = item.baseRotX;
      let wireRotY = item.baseRotY;
      if (wireLength > 0.001) {
        const ux = currentAnchorX / wireLength;
        const uy = currentAnchorY / wireLength;
        const uz = currentAnchorZ / wireLength;
        wireRotX = Math.atan2(-uy, Math.hypot(ux, uz)) * (180 / Math.PI);
        wireRotY = Math.atan2(ux, uz) * (180 / Math.PI);
      }

      const A = (currentRotY + wireRotY) * (Math.PI / 180);
      const B = (wireRotX - 90) * (Math.PI / 180);

      const m20 = -Math.cos(rxRad) * Math.sin(A);
      const m22 = -Math.sin(rxRad) * Math.sin(B) + Math.cos(rxRad) * Math.cos(A) * Math.cos(B);

      const billboardAngle = Math.atan2(m20, m22) * (180 / Math.PI);

      const wireZoomOpacity = isZoomExiting ? Math.max(0, 1 - zoomEase * 2.5) : 1;

      item.anchorEl.style.transform = anchorTransformStr;
      item.wireEl.style.transform = `translate3d(${currentAnchorX.toFixed(2)}px, ${currentAnchorY.toFixed(2)}px, ${currentAnchorZ.toFixed(2)}px) rotateY(${wireRotY.toFixed(2)}deg) rotateX(${wireRotX.toFixed(2)}deg) rotateX(-90deg) rotateY(${billboardAngle.toFixed(2)}deg)`;
      item.wireEl.style.opacity = (0.5 * finalOpacity * wireZoomOpacity).toFixed(3);

      item.boxEl.style.transform = `rotateX(${rot1.toFixed(2)}deg) rotateY(${rot2.toFixed(2)}deg) rotateX(${rot3.toFixed(2)}deg) scale(${finalScale.toFixed(3)})`;
      item.boxEl.style.opacity = finalOpacity.toFixed(3);
      item.boxEl.style.pointerEvents = (!isExiting && !isZoomExiting && rawIntroProgress > 0.25) ? 'auto' : 'none';
      item.anchorEl.style.zIndex = isSelected ? '100' : (item.isHovered ? '50' : '1');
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