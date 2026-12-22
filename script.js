document.addEventListener('DOMContentLoaded', () => {
  // 0. Subtle 35mm Clapperboard Slate Intro (First visit per session + manual replay)
  const slate = document.getElementById('slate-overlay');
  const replayBtn = document.getElementById('replay-slate');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SLATE_KEY = 'rup_slate_seen';
  let slateTimers = [];

  const clearSlateTimers = () => {
    slateTimers.forEach(t => clearTimeout(t));
    slateTimers = [];
  };

  const dismissSlate = () => {
    if (!slate) return;
    clearSlateTimers();
    slate.classList.add('is-exiting');
    document.body.classList.remove('slate-active');
    try {
      sessionStorage.setItem(SLATE_KEY, '1');
    } catch {}
    slateTimers.push(
      setTimeout(() => {
        slate.style.display = 'none';
        slate.setAttribute('aria-hidden', 'true');
      }, 660)
    );
  };

  const playSlate = (force = false) => {
    if (!slate || prefersReducedMotion) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SLATE_KEY) === '1';
    } catch {}

    if (seen && !force) {
      slate.style.display = 'none';
      return;
    }

    clearSlateTimers();
    document.documentElement.classList.remove('slate-seen');
    slate.classList.remove('is-clapped', 'is-flashing', 'is-exiting');
    slate.style.display = 'flex';
    slate.setAttribute('aria-hidden', 'false');
    document.body.classList.add('slate-active');

    slateTimers.push(
      setTimeout(() => {
        slate.classList.add('is-clapped');
      }, 420)
    );

    slateTimers.push(
      setTimeout(() => {
        slate.classList.add('is-flashing');
      }, 540)
    );

    slateTimers.push(
      setTimeout(() => {
        dismissSlate();
      }, 1050)
    );
  };

  if (slate) {
    playSlate(false);
    slate.addEventListener('click', dismissSlate);
    document.addEventListener('keydown', e => {
      if ((e.key === 'Escape' || e.key === 'Enter') && document.body.classList.contains('slate-active')) {
        dismissSlate();
      }
    });
  }

  if (replayBtn && slate) {
    replayBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      playSlate(true);
    });
  }

  // 1. Mobile Full-Screen Editorial Menu Toggle
  const menuBtn = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');

  const closeMenu = () => {
    if (!menuBtn || !navLinks) return;
    navLinks.classList.remove('open');
    document.body.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.textContent = 'Menu';
  };

  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      document.body.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', open);
      menuBtn.textContent = open ? 'Close' : 'Menu';
    });

    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        closeMenu();
      }
    });
  }

  // 2. Wrap Filmography Dossiers in a Mobile Swipe Deck (Zero impact on desktop)
  const dossiers = document.querySelectorAll('.film-dossier');
  if (dossiers.length > 1 && !dossiers[0].parentElement.classList.contains('dossier-reel')) {
    const reelWrap = document.createElement('div');
    reelWrap.className = 'dossier-reel';
    dossiers[0].parentElement.insertBefore(reelWrap, dossiers[0]);
    dossiers.forEach(item => reelWrap.appendChild(item));
  }

  // 3. Auto-Inject Live Frame Counters & Tappable Pips under Mobile Swipe Decks
  const reelConfigs = [
    { selector: '.reel-index', itemSelector: '.index-row', label: 'Room' },
    { selector: '.dossier-reel', itemSelector: '.film-dossier', label: 'Film' },
    { selector: '.credits-roll', itemSelector: '.credit-line:not(.head)', label: 'Credit' },
    { selector: '.cuts-grid', itemSelector: '.cut-card', label: 'Frame' },
    { selector: '.impact-grid', itemSelector: '.impact-card', label: 'Case' },
    { selector: '.roles-board', itemSelector: '.role-card', label: 'Dept' }
  ];

  reelConfigs.forEach(({ selector, itemSelector, label }) => {
    document.querySelectorAll(selector).forEach(container => {
      const items = Array.from(container.querySelectorAll(itemSelector));
      if (items.length <= 1) return;

      const totalStr = String(items.length).padStart(2, '0');
      const bar = document.createElement('div');
      bar.className = 'mobile-reel-bar';

      const counter = document.createElement('span');
      counter.className = 'reel-counter';
      counter.innerHTML = `${label} <span>01</span> / ${totalStr}`;

      const pipsWrap = document.createElement('div');
      pipsWrap.className = 'reel-pips';
      const pips = items.map((item, idx) => {
        const pip = document.createElement('button');
        pip.type = 'button';
        pip.className = `reel-pip${idx === 0 ? ' is-active' : ''}`;
        pip.setAttribute('aria-label', `Jump to ${label} ${idx + 1}`);
        pip.addEventListener('click', () => {
          item.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
        });
        pipsWrap.appendChild(pip);
        return pip;
      });

      const hint = document.createElement('span');
      hint.textContent = 'Swipe →';

      bar.appendChild(counter);
      bar.appendChild(pipsWrap);
      bar.appendChild(hint);
      container.insertAdjacentElement('afterend', bar);

      let ticking = false;
      const updateActiveSlide = () => {
        ticking = false;
        const containerLeft = container.getBoundingClientRect().left;
        let activeIdx = 0;
        let minDistance = Infinity;

        items.forEach((item, idx) => {
          const dist = Math.abs(item.getBoundingClientRect().left - containerLeft - 18);
          if (dist < minDistance) {
            minDistance = dist;
            activeIdx = idx;
          }
        });

        const currentStr = String(activeIdx + 1).padStart(2, '0');
        counter.innerHTML = `${label} <span>${currentStr}</span> / ${totalStr}`;
        pips.forEach((p, idx) => p.classList.toggle('is-active', idx === activeIdx));
      };

      container.addEventListener(
        'scroll',
        () => {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(updateActiveSlide);
          }
        },
        { passive: true }
      );
    });
  });

  // 4. Floating Mobile 24fps Viewfinder HUD across all pages
  const hasEditingLights = Boolean(document.getElementById('lights-toggle'));
  const contactHref = document.getElementById('contact') ? '#contact' : 'index.html#contact';
  const mobileHud = document.createElement('div');
  mobileHud.className = 'mobile-hud';
  mobileHud.setAttribute('aria-label', 'Mobile Cinema Timecode Bar');
  mobileHud.innerHTML = `
    <div class="mobile-hud-tc">
      <span class="rec-dot" aria-hidden="true"></span>
      <span id="mobile-tc">01:00:00:00</span>
      <span class="hud-fps">24P</span>
    </div>
    <div class="mobile-hud-actions">
      ${hasEditingLights ? '<button type="button" class="hud-pill" data-hud-lights>Dim</button>' : ''}
      <a href="${contactHref}" class="hud-pill">Contact</a>
      <button type="button" class="hud-pill" data-hud-top aria-label="Scroll to top">↑</button>
    </div>
  `;
  document.body.appendChild(mobileHud);

  const hudTopBtn = mobileHud.querySelector('[data-hud-top]');
  if (hudTopBtn) {
    hudTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // 5. Live 24fps Scroll Timecode (Syncs Desktop Header & Mobile HUD)
  const tcEl = document.getElementById('live-tc');
  const mobileTcEl = document.getElementById('mobile-tc');
  if (tcEl || mobileTcEl) {
    const pad = n => String(n).padStart(2, '0');
    const updateTimecode = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const totalFrames = Math.floor(progress * 2160);
      const frames = totalFrames % 24;
      const totalSeconds = Math.floor(totalFrames / 24);
      const seconds = totalSeconds % 60;
      const minutes = Math.floor(totalSeconds / 60) % 60;
      const formatted = `01:${pad(minutes)}:${pad(seconds)}:${pad(frames)}`;
      if (tcEl) tcEl.textContent = formatted;
      if (mobileTcEl) mobileTcEl.textContent = formatted;
    };

    window.addEventListener('scroll', updateTimecode, { passive: true });
    updateTimecode();
  }

  // 6. Scroll Reveal
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const io = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('in-view'));
  }

  // 7. Copy Buttons (Email & Phone)
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy');
      try {
        await navigator.clipboard.writeText(value);
        const orig = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => (btn.textContent = orig), 1600);
      } catch {
        btn.textContent = 'Copy Failed';
      }
    });
  });

  // 8. Custom Studio Audio Cue Players (Dubbing Page)
  const cuePlayers = document.querySelectorAll('.cue-player');
  if (cuePlayers.length) {
    const formatTime = sec => {
      if (!isFinite(sec) || sec < 0) return '00:00';
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    const allAudio = [];

    cuePlayers.forEach(player => {
      const audio = player.querySelector('audio');
      const btn = player.querySelector('.cue-btn');
      const track = player.querySelector('.cue-track');
      const fill = player.querySelector('.cue-track-fill');
      const currentEl = player.querySelector('.cue-current');
      const durationEl = player.querySelector('.cue-duration');

      if (!audio || !btn) return;
      allAudio.push({ audio, player, btn });

      audio.addEventListener('loadedmetadata', () => {
        if (durationEl) durationEl.textContent = formatTime(audio.duration);
      });

      audio.addEventListener('timeupdate', () => {
        if (currentEl) currentEl.textContent = formatTime(audio.currentTime);
        if (fill && audio.duration) {
          fill.style.width = `${(audio.currentTime / audio.duration) * 100}%`;
        }
      });

      audio.addEventListener('ended', () => {
        player.classList.remove('is-playing');
        btn.textContent = 'PLAY';
        if (fill) fill.style.width = '0%';
      });

      btn.addEventListener('click', () => {
        if (audio.paused) {
          allAudio.forEach(item => {
            if (item.audio !== audio) {
              item.audio.pause();
              item.player.classList.remove('is-playing');
              item.btn.textContent = 'PLAY';
            }
          });
          audio.play().then(() => {
            player.classList.add('is-playing');
            btn.textContent = 'STOP';
          }).catch(() => {
            if (currentEl) currentEl.textContent = 'ADD MP3';
          });
        } else {
          audio.pause();
          player.classList.remove('is-playing');
          btn.textContent = 'PLAY';
        }
      });

      if (track) {
        track.addEventListener('click', e => {
          if (!audio.duration) return;
          const rect = track.getBoundingClientRect();
          const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
          audio.currentTime = ratio * audio.duration;
        });
      }
    });
  }

  // 9. Active Genre Marker Sync (8 Categories) + Theater Mode (Desktop & Mobile)
  const chapters = document.querySelectorAll('.genre-chapter');
  const markers = document.querySelectorAll('.marker-link');

  if (chapters.length && markers.length) {
    let lastActiveId = '';
    const syncMarker = () => {
      let activeId = chapters[0].id;
      chapters.forEach(sec => {
        if (sec.getBoundingClientRect().top <= 215) {
          activeId = sec.id;
        }
      });

      if (activeId !== lastActiveId) {
        lastActiveId = activeId;
        markers.forEach(link => {
          const isMatch = link.getAttribute('href') === `#${activeId}`;
          link.classList.toggle('active', isMatch);
          if (isMatch) {
            link.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
          }
        });
      }
    };

    window.addEventListener('scroll', syncMarker, { passive: true });
    syncMarker();
  }

  const lightsBtn = document.getElementById('lights-toggle');
  const hudLightsBtn = mobileHud.querySelector('[data-hud-lights]');

  const toggleTheaterMode = () => {
    const dimmed = document.body.classList.toggle('theater-mode');
    if (lightsBtn) lightsBtn.textContent = dimmed ? 'Lights: Dimmed' : 'Dim Lights';
    if (hudLightsBtn) hudLightsBtn.textContent = dimmed ? 'Lit' : 'Dim';
  };

  if (lightsBtn) lightsBtn.addEventListener('click', toggleTheaterMode);
  if (hudLightsBtn) hudLightsBtn.addEventListener('click', toggleTheaterMode);
});