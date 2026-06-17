(() => {
  'use strict';

  const doc = document.documentElement;
  const body = document.body;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointerFine = window.matchMedia('(pointer: fine)').matches;

  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function showRevealElements() {
    $$('.reveal').forEach((el) => {
      el.style.opacity = '1';
      el.style.visibility = 'visible';
      el.style.transform = 'none';
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupTheme();
    setupNavbar();
    setupSmoothAnchors();
    setupScrollReveal();
    setupCanvasBackground();
    setupCursorGlow();
    setupTiltCards();
    setupHeroOrb();
    setupBeforeAfterSlider();
    setupTerminal();
  });

  function setupTheme() {
    const themeToggle = $('#theme-toggle');

    try {
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme === 'light') doc.classList.add('light');
    } catch (_) {
      /* localStorage can fail in strict browsers. Theme still works for current page. */
    }

    if (!themeToggle) return;

    themeToggle.addEventListener('click', () => {
      doc.classList.toggle('light');
      try {
        localStorage.setItem('theme', doc.classList.contains('light') ? 'light' : 'dark');
      } catch (_) {}
    });
  }

  function setupNavbar() {
    const navbar = $('#navbar');
    const hamburger = $('#nav-hamburger');
    const drawer = $('#nav-drawer');
    const sections = $$('main section[id]');
    const navLinks = $$('.nav-links a, .nav-drawer a');

    const updateScrolled = () => {
      if (!navbar) return;
      navbar.classList.toggle('scrolled', window.scrollY > 30);
    };

    updateScrolled();
    window.addEventListener('scroll', updateScrolled, { passive: true });

    if (hamburger && drawer) {
      hamburger.addEventListener('click', () => {
        const isOpen = drawer.classList.toggle('open');
        hamburger.classList.toggle('open', isOpen);
        hamburger.setAttribute('aria-expanded', String(isOpen));
        navbar?.classList.toggle('drawer-open', isOpen);
        body.classList.toggle('menu-open', isOpen);
      });

      drawer.addEventListener('click', (event) => {
        if (!event.target.matches('a')) return;
        drawer.classList.remove('open');
        hamburger.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        navbar?.classList.remove('drawer-open');
        body.classList.remove('menu-open');
      });
    }

    if (!('IntersectionObserver' in window) || !sections.length || !navLinks.length) return;

    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visible) return;

      const activeId = visible.target.id;
      navLinks.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === `#${activeId}`);
      });
    }, {
      rootMargin: '-20% 0px -55% 0px',
      threshold: [0.01, 0.2, 0.45]
    });

    sections.forEach((section) => observer.observe(section));
  }

  function setupSmoothAnchors() {
    const navbar = $('#navbar');

    $$('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (event) => {
        const href = link.getAttribute('href');
        if (!href || href === '#') return;

        const target = document.querySelector(href);
        if (!target) return;

        event.preventDefault();

        const navHeight = navbar ? navbar.offsetHeight : 0;
        const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 12;

        window.scrollTo({
          top,
          behavior: prefersReducedMotion ? 'auto' : 'smooth'
        });
      });
    });
  }

  function setupScrollReveal() {
    const revealEls = $$('.reveal');

    if (!revealEls.length) return;

    if (prefersReducedMotion) {
      showRevealElements();
      return;
    }

    const hasGSAP = typeof window.gsap !== 'undefined';
    const hasScrollTrigger = typeof window.ScrollTrigger !== 'undefined';

    if (!hasGSAP || !hasScrollTrigger) {
      setupNativeReveal(revealEls);
      return;
    }

    window.gsap.registerPlugin(window.ScrollTrigger);

    revealEls.forEach((el) => {
      const delay = Number(el.dataset.delay || 0);
      const isHero = el.closest('.hero');
      const fromVars = getRevealVars(el);

      window.gsap.set(el, {
        autoAlpha: 0,
        ...fromVars
      });

      if (isHero) {
        window.gsap.to(el, {
          autoAlpha: 1,
          x: 0,
          y: 0,
          scale: 1,
          rotateX: 0,
          rotateY: 0,
          duration: 0.8,
          delay: 0.15 + delay,
          ease: 'power2.out',
          clearProps: 'transform,opacity,visibility'
        });
        return;
      }

      window.gsap.to(el, {
        autoAlpha: 1,
        x: 0,
        y: 0,
        scale: 1,
        rotateX: 0,
        rotateY: 0,
        duration: 0.75,
        delay,
        ease: 'power2.out',
        clearProps: 'transform,opacity,visibility',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true,
          invalidateOnRefresh: true
        }
      });
    });

    window.addEventListener('load', () => window.ScrollTrigger.refresh());

    $$('img').forEach((img) => {
      if (img.complete) return;
      img.addEventListener('load', () => window.ScrollTrigger.refresh(), { once: true });
      img.addEventListener('error', () => window.ScrollTrigger.refresh(), { once: true });
    });

    setTimeout(() => window.ScrollTrigger.refresh(), 500);
  }

  function getRevealVars(el) {
    const index = $$('.reveal').indexOf(el);
    const stagger = Math.min((index % 6) * 0.025, 0.12);
    const type = el.dataset.gsap || 'fade-up';

    const base = {
      y: 28,
      x: 0,
      scale: 1,
      rotateX: 0,
      rotateY: 0,
      delay: stagger
    };

    if (type === 'fade-left') return { ...base, x: 34, y: 0 };
    if (type === 'fade-right') return { ...base, x: -34, y: 0 };
    if (type === 'zoom') return { ...base, scale: 0.94, y: 0 };

    return base;
  }

  function setupNativeReveal(revealEls) {
    showRevealElements();

    if (!('IntersectionObserver' in window)) return;

    revealEls.forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(24px)';
      el.style.transition = 'opacity 700ms ease, transform 700ms ease';
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -10% 0px' });

    revealEls.forEach((el) => observer.observe(el));
  }

  function setupCanvasBackground() {
    const canvas = $('#bg-canvas');
    if (!canvas || prefersReducedMotion) {
      if (canvas) canvas.style.display = 'none';
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles = [];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createParticles();
    }

    function createParticles() {
      const count = width < 760 ? 38 : 72;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: Math.random() * 1.8 + 0.35,
        a: Math.random() * 0.34 + 0.08
      }));
    }

    function color(alpha) {
      return doc.classList.contains('light')
        ? `rgba(150, 105, 0, ${alpha})`
        : `rgba(255, 215, 106, ${alpha})`;
    }

    function render() {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = color(p.a);
        ctx.fill();
      }

      const maxDistance = width < 760 ? 95 : 135;

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const p1 = particles[i];
          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distance = Math.hypot(dx, dy);

          if (distance > maxDistance) continue;

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = color((1 - distance / maxDistance) * 0.09);
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }

      requestAnimationFrame(render);
    }

    resize();
    render();
    window.addEventListener('resize', resize, { passive: true });
  }

  function setupCursorGlow() {
    const glow = $('#cursor-glow');
    if (!glow || prefersReducedMotion || !pointerFine) {
      if (glow) glow.style.display = 'none';
      return;
    }

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;

    document.addEventListener('mousemove', (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      glow.style.opacity = '1';
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      glow.style.opacity = '0';
    });

    function animate() {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      glow.style.left = `${currentX}px`;
      glow.style.top = `${currentY}px`;
      requestAnimationFrame(animate);
    }

    animate();
  }

  function setupTiltCards() {
    if (prefersReducedMotion || !pointerFine) return;

    $$('[data-tilt-card]').forEach((card) => {
      let raf = null;

      const reset = () => {
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
      };

      card.addEventListener('mousemove', (event) => {
        if (raf) cancelAnimationFrame(raf);

        raf = requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;
          const rotateY = ((x / rect.width) - 0.5) * 10;
          const rotateX = -((y / rect.height) - 0.5) * 10;

          card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-3px)`;
        });
      }, { passive: true });

      card.addEventListener('mouseleave', reset);
      card.addEventListener('blur', reset);
    });
  }

  function setupHeroOrb() {
    const orb = $('#orb-stage');
    if (!orb || prefersReducedMotion || !pointerFine) return;

    document.addEventListener('mousemove', (event) => {
      const x = (event.clientX / window.innerWidth - 0.5) * 2;
      const y = (event.clientY / window.innerHeight - 0.5) * 2;
      orb.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    }, { passive: true });
  }

  function setupBeforeAfterSlider() {
    const slider = $('#ba-slider');
    const after = $('.ba-after', slider || document);
    const divider = $('#ba-divider');

    if (!slider || !after || !divider) return;

    let isDragging = false;

    function setSlider(clientX) {
      const rect = slider.getBoundingClientRect();
      const percent = clamp(((clientX - rect.left) / rect.width) * 100, 3, 97);
      after.style.clipPath = `inset(0 0 0 ${percent}%)`;
      divider.style.left = `${percent}%`;
    }

    slider.addEventListener('pointerdown', (event) => {
      isDragging = true;
      slider.setPointerCapture?.(event.pointerId);
      setSlider(event.clientX);
    });

    slider.addEventListener('pointermove', (event) => {
      if (!isDragging) return;
      event.preventDefault();
      setSlider(event.clientX);
    });

    const stopDrag = () => {
      isDragging = false;
    };

    slider.addEventListener('pointerup', stopDrag);
    slider.addEventListener('pointercancel', stopDrag);
    slider.addEventListener('lostpointercapture', stopDrag);
  }

  function setupTerminal() {
    const terminal = $('#terminal');
    const bodyEl = $('#terminal-body');
    const form = $('#terminal-form');
    const input = $('#terminal-input');

    if (!terminal || !bodyEl || !form || !input) return;

    const commands = {
      help: [
        ['Available Commands:', 'accent'],
        ['whoami  — About me'],
        ['ls      — Current focuses'],
        ['skills  — Tech stack'],
        ['goals   — Where I am headed'],
        ['clear   — Clear terminal']
      ],
      whoami: [
        ['Heng Reaksa — IT Student & Developer', 'accent'],
        ['Phnom Penh, Cambodia'],
        ['Curious, disciplined, and analytical. I build things to understand them, then share what I learn clearly.']
      ],
      ls: [
        ['Current Focuses:', 'accent'],
        ['→ Mastering full-stack web development and UX/UI design'],
        ['→ Automating daily tasks with scripts'],
        ['→ Researching PC hardware and performance optimization'],
        ['→ Building this portfolio']
      ],
      skills: [
        ['Tech Stack:', 'accent'],
        ['Web  → HTML, CSS, JavaScript'],
        ['Back → PHP, Laravel, MySQL'],
        ['Style → Tailwind CSS, Bootstrap'],
        ['HW   → PC builds, optimization, thermal management']
      ],
      goals: [
        ['Where I am Headed:', 'accent'],
        ['[01] Master full-stack development and UX/UI'],
        ['[02] Ship real-world impactful projects'],
        ['[03] Become a well-rounded IT professional']
      ]
    };

    function appendLine(text = '', className = '') {
      const p = document.createElement('p');
      if (className === 'accent') p.classList.add('terminal-accent');
      p.textContent = text;
      bodyEl.appendChild(p);
      bodyEl.scrollTop = bodyEl.scrollHeight;
    }

    function runCommand(command) {
      const clean = command.trim().toLowerCase();
      if (!clean) return;

      appendLine(`visitor@reaksa.dev:~$ ${command}`);

      if (clean === 'clear') {
        bodyEl.innerHTML = '';
        return;
      }

      if (commands[clean]) {
        commands[clean].forEach(([line, className]) => appendLine(line, className));
        return;
      }

      appendLine(`Command not found: ${command}. Type help for available commands.`);
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      runCommand(input.value);
      input.value = '';
    });

    bodyEl.addEventListener('click', (event) => {
      const button = event.target.closest('[data-command]');
      if (!button) return;
      runCommand(button.dataset.command);
      input.focus();
    });
  }
})();
