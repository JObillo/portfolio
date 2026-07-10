// ============================================================
// script.js
// Four independent features live here:
//   1. Pixel background (flickering grid) — a grid of tiny squares
//      drawn on a <canvas> behind the header, each with its own
//      randomly re-rolling opacity for a soft "static" shimmer.
//   2. Scroll-reveal — cards fade/slide in as they enter view.
//   3. Email modal — opens a contact form dialog and sends it
//      through Web3Forms instead of leaving the page.
//   4. Tech stack "See All" toggle — swaps between the auto-
//      scrolling carousel and a static grid of every logo.
// All four respect prefers-reduced-motion.
// ============================================================

document.addEventListener('DOMContentLoaded', function () {

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  // ---------- 1. PIXEL BACKGROUND (FLICKERING GRID) ----------
  // Draws a grid of tiny squares onto <canvas id="pixelCanvas">, each
  // with its own random opacity. On every animation frame, each
  // square has a small chance of re-rolling to a brand new random
  // opacity — some squares stay nearly invisible, some are faint,
  // and that chance keeps re-triggering continuously, which creates
  // the soft, ever-changing "static" look. (This is the same idea
  // behind Magic UI's Flickering Grid component, written here in
  // plain JS/canvas instead of a React library.)
  const pixelCanvas = document.getElementById('pixelCanvas');

  if (pixelCanvas) {
    const ctx = pixelCanvas.getContext('2d');

    const SQUARE_SIZE = 3;      // each pixel's width/height, in CSS px — kept small on purpose
    const GRID_GAP = 3;         // empty space between pixels, so the grid reads clearly (not solid)
    const MAX_OPACITY = 0.22;   // how dark a "fully on" pixel gets — kept light and subtle
    const FLICKER_CHANCE = 0.3; // higher = pixels re-roll more often per second

    let cols = 0;
    let rows = 0;
    let squares = [];
    let dpr = window.devicePixelRatio || 1;
    let lastTime = 0;

    // Sizes the canvas to match its own CSS box (scaled for sharp
    // pixels on high-DPI screens) and builds a fresh grid of
    // squares, each starting at its own random opacity.
    function setupGrid() {
      const rect = pixelCanvas.getBoundingClientRect();
      dpr = window.devicePixelRatio || 1;

      pixelCanvas.width = rect.width * dpr;
      pixelCanvas.height = rect.height * dpr;

      const step = SQUARE_SIZE + GRID_GAP;
      cols = Math.floor(rect.width / step);
      rows = Math.floor(rect.height / step);

      squares = new Array(cols * rows);
      for (let i = 0; i < squares.length; i++) {
        squares[i] = Math.random() * MAX_OPACITY;
      }
    }

    // Paints every square at its current opacity.
    function draw() {
      const step = (SQUARE_SIZE + GRID_GAP) * dpr;
      const size = SQUARE_SIZE * dpr;

      ctx.clearRect(0, 0, pixelCanvas.width, pixelCanvas.height);

      for (let col = 0; col < cols; col++) {
        for (let row = 0; row < rows; row++) {
          const opacity = squares[col * rows + row];
          ctx.fillStyle = 'rgba(0, 0, 0, ' + opacity + ')';
          ctx.fillRect(col * step, row * step, size, size);
        }
      }
    }

    // The animation loop. deltaTime (seconds since the last frame)
    // keeps the flicker speed consistent no matter the screen's
    // refresh rate — without it, a 144Hz screen would flicker much
    // faster than a 60Hz one.
    function tick(now) {
      const deltaTime = (now - lastTime) / 1000;
      lastTime = now;

      for (let i = 0; i < squares.length; i++) {
        if (Math.random() < FLICKER_CHANCE * deltaTime) {
          squares[i] = Math.random() * MAX_OPACITY;
        }
      }

      draw();
      requestAnimationFrame(tick);
    }

    setupGrid();
    draw();

    // Only animate if the person hasn't asked for reduced motion —
    // otherwise it's left as a single still frame of random pixels.
    if (!prefersReducedMotion) {
      requestAnimationFrame(tick);
    }

    // Rebuilds the grid on resize so it always fills the header area
    // correctly instead of stretching. Debounced so it doesn't
    // refire dozens of times while a window is being dragged.
    let resizeTimeout;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(function () {
        setupGrid();
        draw();
      }, 200);
    });
  }

  // ---------- 2. SCROLL REVEAL ----------
  if (!prefersReducedMotion) {
    const revealTargets = document.querySelectorAll('.header, .card, footer');

    revealTargets.forEach(function (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(16px)';
      el.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    });

    const revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    revealTargets.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  // ---------- 3. EMAIL MODAL ----------

  // Paste your free Web3Forms access key here. Get one at web3forms.com
  // (just enter your email — no signup form, no password).
  const WEB3FORMS_ACCESS_KEY = 'YOUR_ACCESS_KEY_HERE';

  const openTriggers = document.querySelectorAll('.js-open-email-modal');
  const overlay = document.getElementById('emailModalOverlay');
  const modal = document.getElementById('emailModal');
  const closeBtn = document.getElementById('closeEmailModalBtn');
  const cancelBtn = document.getElementById('cancelEmailBtn');
  const form = document.getElementById('emailForm');
  const sendBtn = document.getElementById('sendEmailBtn');
  const statusEl = document.getElementById('emailFormStatus');

  // Remembers whichever button/link opened the modal, so we can put
  // keyboard focus back on it after the modal closes.
  let lastFocusedElement = null;

  // How long the CSS fade/scale transition takes (must match the
  // 0.25s in style.css). Used to time when we fully hide the modal.
  const CLOSE_ANIMATION_MS = prefersReducedMotion ? 0 : 250;

  // ---- Opening the modal ----
  function openModal() {
    lastFocusedElement = document.activeElement;

    overlay.hidden = false;
    document.body.style.overflow = 'hidden'; // stop background from scrolling

    // Adding the class one frame later (instead of immediately) is what
    // makes the CSS transition actually play, instead of snapping open.
    requestAnimationFrame(function () {
      overlay.classList.add('is-visible');
    });

    document.getElementById('emailName').focus();
    document.addEventListener('keydown', handleModalKeydown);
  }

  // ---- Closing the modal ----
  function closeModal() {
    overlay.classList.remove('is-visible');
    document.removeEventListener('keydown', handleModalKeydown);

    // Wait for the fade-out to finish before fully hiding it and
    // resetting the form — otherwise it would disappear instantly.
    setTimeout(function () {
      overlay.hidden = true;
      document.body.style.overflow = '';
      resetForm();
      if (lastFocusedElement) lastFocusedElement.focus();
    }, CLOSE_ANIMATION_MS);
  }

  // ---- Keyboard behavior while the modal is open ----
  function handleModalKeydown(e) {
    if (e.key === 'Escape') {
      closeModal();
      return;
    }

    // Keep Tab/Shift+Tab cycling inside the modal instead of
    // escaping out to the page behind it.
    if (e.key === 'Tab') {
      const focusable = modal.querySelectorAll(
        'button, input, textarea, [href], [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  openTriggers.forEach(function (trigger) {
    trigger.addEventListener('click', openModal);
  });

  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);

  // Clicking the dark backdrop (but not the dialog box itself) closes it
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeModal();
  });

  // ---- Validation ----
  // Returns true/false and also shows/hides the little red error text
  // under each field.
  function validateField(input, errorId, message) {
    const errorEl = document.getElementById(errorId);
    const value = input.value.trim();
    let isValid = value !== '';

    // Extra check for the email field: must at least look like an email
    if (isValid && input.type === 'email') {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      isValid = emailPattern.test(value);
      if (!isValid) message = 'Please enter a valid email address.';
    }

    input.closest('.form-field').classList.toggle('has-error', !isValid);
    errorEl.textContent = isValid ? '' : message;
    return isValid;
  }

  function validateForm() {
    const emailValid = validateField(
      document.getElementById('emailFrom'), 'emailFromError', 'Please enter your email address.'
    );
    const subjectValid = validateField(
      document.getElementById('emailSubject'), 'emailSubjectError', 'Please enter a subject.'
    );
    const messageValid = validateField(
      document.getElementById('emailMessage'), 'emailMessageError', 'Please enter a message.'
    );

    return emailValid && subjectValid && messageValid;
  }

  // ---- Status + button state helpers ----
  function setStatus(message, type) {
    statusEl.textContent = message;
    statusEl.className = 'form-status'; // reset first
    if (type) statusEl.classList.add('is-' + type); // 'loading' | 'success' | 'error'
  }

  function setSending(isSending) {
    sendBtn.disabled = isSending;
    cancelBtn.disabled = isSending;
    sendBtn.classList.toggle('is-loading', isSending);
  }

  function resetForm() {
    form.reset();
    setStatus('', null);
    document.querySelectorAll('.form-field').forEach(function (field) {
      field.classList.remove('has-error');
    });
    document.querySelectorAll('.field-error').forEach(function (el) {
      el.textContent = '';
    });
  }

  // ---- Submitting the form ----
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    if (!validateForm()) {
      // Move focus to the first invalid field so keyboard/screen
      // reader users land right where the problem is.
      const firstError = form.querySelector('.has-error input, .has-error textarea');
      if (firstError) firstError.focus();
      return;
    }

    const payload = {
      access_key: '5eecfe36-f22c-40d4-9ec5-33455445e765',
      name: document.getElementById('emailName').value.trim(),
      email: document.getElementById('emailFrom').value.trim(),
      subject: document.getElementById('emailSubject').value.trim(),
      message: document.getElementById('emailMessage').value.trim()
    };

    setSending(true);
    setStatus('Sending your message…', 'loading');

    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        setSending(false);

        if (data.success) {
          setStatus('Message sent! I\'ll get back to you soon.', 'success');
          // Give the person a moment to actually read the success
          // message before the modal closes itself.
          setTimeout(closeModal, 2000);
        } else {
          setStatus('Something went wrong. Please try again.', 'error');
        }
      })
      .catch(function () {
        setSending(false);
        setStatus('Network error. Please check your connection and try again.', 'error');
      });
  });

  // ---------- 4. TECH STACK "SEE ALL" TOGGLE ----------
  const techToggleBtn = document.getElementById('techToggleBtn');
  const techCarousel = document.getElementById('techCarousel');
  const techGridWrapper = document.getElementById('techGridWrapper');

  if (techToggleBtn && techCarousel && techGridWrapper) {
    techToggleBtn.addEventListener('click', function () {
      // Read the current state off the button itself, then flip it.
      const isExpanded = techToggleBtn.getAttribute('aria-expanded') === 'true';
      const expand = !isExpanded;

      // The actual open/close animation is handled by CSS (the
      // "is-expanded" class on .tech-grid-wrapper in style.css) —
      // this just flips which view is visible and updates the label.
      techGridWrapper.classList.toggle('is-expanded', expand);
      techGridWrapper.setAttribute('aria-hidden', String(!expand));
      techCarousel.classList.toggle('is-hidden', expand);

      techToggleBtn.setAttribute('aria-expanded', String(expand));
      techToggleBtn.classList.toggle('is-expanded', expand);
      techToggleBtn.querySelector('.tech-toggle-label').textContent =
        expand ? 'Show Less' : 'See All';
    });
  }

});