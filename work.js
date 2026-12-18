document.addEventListener('DOMContentLoaded', () => {
  // 1. Hide navbar on scroll down, reveal on scroll up
  const navbar = document.querySelector('.navbar');
  const contactBtn = document.getElementById('contact-btn');
  const contactDropdown = document.getElementById('contact-dropdown');
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');
  let lastScrollY = window.scrollY;

  const closeContactDropdown = () => {
    if (contactDropdown && contactBtn && contactDropdown.classList.contains('open')) {
      contactDropdown.classList.remove('open');
      contactBtn.setAttribute('aria-expanded', 'false');
    }
  };

  window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;

    // Keep navbar visible when the mobile menu is open
    if (navLinks && navLinks.classList.contains('open')) {
      navbar.classList.remove('navbar--hidden');
      lastScrollY = currentScrollY;
      return;
    }

    if (currentScrollY > lastScrollY && currentScrollY > 80) {
      navbar.classList.add('navbar--hidden');
      closeContactDropdown();
    } else {
      navbar.classList.remove('navbar--hidden');
    }

    lastScrollY = currentScrollY;
  }, { passive: true });

  // Contact Dropdown Toggle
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
      if (!e.target.closest('.contact-dropdown-wrapper')) {
        closeContactDropdown();
      }
    });
  }

  // Mobile Hamburger Menu Toggle
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const isOpen = navLinks.classList.toggle('open');
      menuToggle.classList.toggle('open', isOpen);
      menuToggle.setAttribute('aria-expanded', String(isOpen));

      if (!isOpen) {
        closeContactDropdown();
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

  // 2. Optional URL query parameter support (e.g., Transcendence.html?title=...&subtitle=...&video=...)
  const params = new URLSearchParams(window.location.search);
  const title = params.get('title');
  const subtitle = params.get('subtitle');
  const videoSrc = params.get('video');

  if (title) {
    document.getElementById('work-title').textContent = title;
    document.title = `${title} — Vincent Caruana`;
  }

  if (subtitle) {
    document.getElementById('work-subtitle').textContent = subtitle;
  }

  const videoEl = document.getElementById('work-video');
  if (videoSrc && videoEl) {
    videoEl.src = videoSrc;
    videoEl.load();
  }

  // Ensure sound is unmuted and clicking anywhere on the video frame toggles playback
  if (videoEl) {
    videoEl.muted = false;
    videoEl.addEventListener('click', (e) => {
      const rect = videoEl.getBoundingClientRect();
      if (e.clientY < rect.bottom - 40) {
        if (videoEl.paused) {
          videoEl.play();
        } else {
          videoEl.pause();
        }
      }
    });
  }

  // 3. Center and scale the dot grid behind the video (scrolls with page)
  const gridBg = document.querySelector('.grid-bg');

  const updateGridCenter = () => {
    if (!gridBg || !videoEl) return;
    const rect = videoEl.getBoundingClientRect();
    const docHeight = document.documentElement.scrollHeight;
    const videoTop = rect.top + window.scrollY;
    const centerX = rect.left + window.scrollX + rect.width / 2;
    const centerY = videoTop + rect.height / 2;

    const isMobile = window.innerWidth <= 768;
    // Half of video dimensions + 50% margin around each edge on mobile
    const radiusX = isMobile ? rect.width * 1.0 : Math.max(rect.width * 0.82, 600);
    const radiusY = isMobile ? rect.height * 1.0 : Math.max(rect.height * 0.85, 450);

    gridBg.style.height = `${docHeight}px`;
    gridBg.style.setProperty('--mask-x', `${centerX.toFixed(1)}px`);
    gridBg.style.setProperty('--mask-y', `${centerY.toFixed(1)}px`);
    gridBg.style.setProperty('--mask-rx', `${radiusX.toFixed(1)}px`);
    gridBg.style.setProperty('--mask-ry', `${radiusY.toFixed(1)}px`);
  };

  updateGridCenter();
  window.addEventListener('resize', updateGridCenter, { passive: true });
  window.addEventListener('load', updateGridCenter);
  if (videoEl) {
    videoEl.addEventListener('loadedmetadata', updateGridCenter);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updateGridCenter);
  }

  // 4. Exit transition when navigating away via internal links
  let isExiting = false;

  const triggerPageExit = (targetUrl) => {
    if (isExiting) return;
    isExiting = true;

    document.body.classList.add('is-exiting');

    setTimeout(() => {
      window.location.href = targetUrl;
    }, 850);
  };

  document.querySelectorAll('a[href]').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || link.target === '_blank') {
      return;
    }

    link.addEventListener('click', (e) => {
      e.preventDefault();
      triggerPageExit(href);
    });
  });

  // 5. Restore page visibility when navigating back via browser Back-Forward Cache (bfcache)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted || isExiting) {
      isExiting = false;
      document.body.classList.remove('is-exiting');
      closeContactDropdown();
      updateGridCenter();
    }
  });

  // 6. Lightbox for images and secondary videos (excludes #work-video)
  const lightboxTargets = document.querySelectorAll(
    '.work-page img:not(.nav-arrow), .work-page video:not(#work-video)'
  );

  if (lightboxTargets.length > 0) {
    const overlay = document.createElement('div');
    overlay.className = 'lightbox-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Media preview');

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'lightbox-close';
    closeBtn.setAttribute('aria-label', 'Close preview');
    closeBtn.textContent = 'Close';

    const content = document.createElement('div');
    content.className = 'lightbox-content';

    overlay.appendChild(closeBtn);
    overlay.appendChild(content);
    document.body.appendChild(overlay);

    const closeLightbox = () => {
      overlay.classList.remove('open');
      document.body.style.overflow = '';
      const activeMedia = content.querySelector('.lightbox-media');
      if (activeMedia) {
        if (activeMedia.tagName === 'VIDEO') {
          activeMedia.pause();
        }
        activeMedia.remove();
      }
    };

    const openLightbox = (sourceEl) => {
      const existing = content.querySelector('.lightbox-media');
      if (existing) existing.remove();

      let clone;
      if (sourceEl.tagName === 'VIDEO') {
        clone = document.createElement('video');
        clone.src = sourceEl.currentSrc || sourceEl.src;
        clone.controls = true;
        clone.autoplay = true;
        clone.loop = sourceEl.loop;
        clone.playsInline = true;
      } else {
        clone = document.createElement('img');
        clone.src = sourceEl.currentSrc || sourceEl.src;
        clone.alt = sourceEl.alt || '';
      }

      clone.className = 'lightbox-media';
      content.appendChild(clone);
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    };

    lightboxTargets.forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        openLightbox(el);
      });
    });

    closeBtn.addEventListener('click', closeLightbox);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeLightbox();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('open')) {
        closeLightbox();
      }
    });
  }
});

// 7. Span the dot grid across all hero media between .work-header and the first .work-concept
document.addEventListener('DOMContentLoaded', () => {
  const gridBg = document.querySelector('.grid-bg');
  const videoEl = document.getElementById('work-video');

  // EVE.html already uses #work-video inside the main DOMContentLoaded block
  if (!gridBg || videoEl) return;

  const header = document.querySelector('.work-header');
  const firstConcept = document.querySelector('.work-concept');
  if (!header || !firstConcept) return;

  // Collect every sibling element between .work-header and the first .work-concept
  const heroElements = [];
  let current = header.nextElementSibling;
  while (current && current !== firstConcept) {
    heroElements.push(current);
    current = current.nextElementSibling;
  }

  if (heroElements.length === 0) return;

  const updateHeroGrid = () => {
    let minTop = Infinity;
    let maxBottom = -Infinity;
    let minLeft = Infinity;
    let maxRight = -Infinity;

    heroElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      minTop = Math.min(minTop, rect.top + window.scrollY);
      maxBottom = Math.max(maxBottom, rect.bottom + window.scrollY);
      minLeft = Math.min(minLeft, rect.left + window.scrollX);
      maxRight = Math.max(maxRight, rect.right + window.scrollX);
    });

    const width = maxRight - minLeft;
    const height = maxBottom - minTop;
    const centerX = minLeft + width / 2;
    const centerY = minTop + height / 2;

    const isMobile = window.innerWidth <= 768;
    const radiusX = isMobile ? width * 1.0 : Math.max(width * 0.82, 600);
    const radiusY = isMobile ? height * 0.9 : Math.max(height * 0.72, 450);

    gridBg.style.height = `${document.documentElement.scrollHeight}px`;
    gridBg.style.setProperty('--mask-x', `${centerX.toFixed(1)}px`);
    gridBg.style.setProperty('--mask-y', `${centerY.toFixed(1)}px`);
    gridBg.style.setProperty('--mask-rx', `${radiusX.toFixed(1)}px`);
    gridBg.style.setProperty('--mask-ry', `${radiusY.toFixed(1)}px`);
  };

  updateHeroGrid();
  window.addEventListener('resize', updateHeroGrid, { passive: true });
  window.addEventListener('load', updateHeroGrid);
  window.addEventListener('pageshow', updateHeroGrid);

  heroElements.forEach((el) => {
    const imgs = el.tagName === 'IMG' ? [el] : el.querySelectorAll('img');
    imgs.forEach((img) => {
      if (!img.complete) {
        img.addEventListener('load', updateHeroGrid, { once: true });
      }
    });
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updateHeroGrid);
  }
});