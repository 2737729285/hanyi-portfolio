(() => {
  const body = document.body;
  const saveData = navigator.connection?.saveData;
  const progress = document.querySelector('.scroll-progress span');
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.site-nav');
  const heroVideo = document.querySelector('.hero-media video');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ticking = false;

  const loadHeroVideo = () => {
    if (saveData || reducedMotion || !heroVideo || heroVideo.dataset.loaded === 'true') return;

    const source = heroVideo.querySelector('source[data-src]');
    if (!source) return;

    source.src = source.dataset.src;
    heroVideo.dataset.loaded = 'true';
    heroVideo.load();
    heroVideo.play().catch(() => {});
  };

  if (heroVideo && 'IntersectionObserver' in window) {
    const heroVideoObserver = new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      loadHeroVideo();
      observer.disconnect();
    }, { threshold: 0.01 });

    heroVideoObserver.observe(heroVideo);
  } else {
    loadHeroVideo();
  }

  const updateScrollUI = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = `${max > 0 ? (y / max) * 100 : 0}%`;

    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateScrollUI);
      ticking = true;
    }
  }, { passive: true });
  updateScrollUI();

  const typeTargets = [...document.querySelectorAll('[data-type-text]')];
  const typeRegion = document.querySelector('.hero-typewriter');
  const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

  const runTypewriter = async () => {
    if (!typeRegion || typeTargets.length === 0) return;

    typeRegion.classList.add('is-animated');

    if (reducedMotion) {
      typeTargets.forEach((element) => element.parentElement.classList.remove('is-active'));
      typeTargets[1].parentElement.classList.add('is-active');
      return;
    }

    typeTargets.forEach((element) => { element.textContent = ''; });
    await wait(320);

    while (true) {
      for (const [index, element] of typeTargets.entries()) {
        const line = element.parentElement;
        const characters = Array.from(element.dataset.typeText || '');

        line.classList.add('is-active');
        element.classList.add('is-typing');

        for (const character of characters) {
          element.textContent += character;
          await wait(index === 1 ? 98 : 82);
        }

        element.classList.remove('is-typing');
        await wait(1200);
        line.classList.remove('is-active');
        await wait(420);
        element.textContent = '';
      }

      await wait(260);
    }
  };

  runTypewriter();

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.01, rootMargin: '0px 0px -5% 0px' });

  document.querySelectorAll('h1, h2, h3, h4').forEach((heading) => {
    if (!heading.classList.contains('reveal') && !heading.closest('.reveal')) {
      heading.classList.add('title-reveal');
    }
  });

  document.querySelectorAll('.reveal, .title-reveal').forEach((element) => revealObserver.observe(element));

  // Only enable a film once its cover, preview and full release are supplied.
  const films = [...document.querySelectorAll('[data-film]')];
  films.filter(film => film.classList.contains('film-slot')).forEach(film => {
    const { title, cover, previewSrc, filmSrc } = film.dataset;
    if (!cover || !previewSrc || !filmSrc) return;
    const media = document.querySelector('#film-media').content.cloneNode(true);
    const button = media.querySelector('.featured-video-trigger');
    const label = film.hasAttribute('data-clip') ? '演示片段' : '正片';
    button.querySelector('.featured-play-label b').textContent = '播放' + label + '　' + film.dataset.duration;
    button.dataset.video = filmSrc;
    button.dataset.title = title;
    button.setAttribute('aria-label', '播放' + title + (film.hasAttribute('data-clip') ? '' : '正片'));
    media.querySelector('img').src = cover;
    media.querySelector('video').dataset.preview = previewSrc;
    media.querySelector('.project-fold-toggle').setAttribute('aria-label', '展开' + title + '案例');
    film.style.setProperty('--project-peek-image', 'url("' + cover + '")');
    film.classList.replace('film-slot', 'project-fold');
    film.classList.add('featured-archive', 'film-release');
    film.dataset.projectFold = '';
    film.dataset.project = '';
    film.tabIndex = 0;
    film.setAttribute('aria-expanded', 'false');
    film.append(media);
  });

  const projectFolds = [...document.querySelectorAll('[data-project-fold]')];
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');

  const setProjectFold = (project, expanded, pinned = false) => {
    const toggle = project.querySelector('.project-fold-toggle');
    const label = toggle?.querySelector('span');

    if (expanded) {
      projectFolds.forEach((otherProject) => {
        if (otherProject === project || !otherProject.classList.contains('is-expanded')) return;
        const otherToggle = otherProject.querySelector('.project-fold-toggle');
        const otherLabel = otherToggle?.querySelector('span');
        otherProject.classList.remove('is-expanded', 'is-pinned');
        otherProject.setAttribute('aria-expanded', 'false');
        if (otherToggle) {
          otherToggle.setAttribute('aria-expanded', 'false');
          otherToggle.setAttribute('aria-label', otherToggle.getAttribute('aria-label').replace(/^收起/, '展开'));
        }
        if (otherLabel) otherLabel.textContent = 'OPEN CASE / 展开案例';
      });
    }

    project.classList.toggle('is-expanded', expanded);
    project.classList.toggle('is-pinned', expanded && pinned);
    project.setAttribute('aria-expanded', String(expanded));
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.setAttribute('aria-label', toggle.getAttribute('aria-label').replace(/^(展开|收起)/, expanded ? '收起' : '展开'));
    }
    if (label) label.textContent = expanded ? 'CLOSE CASE / 收起案例' : 'OPEN CASE / 展开案例';
  };

  projectFolds.forEach((project) => {
    const toggle = project.querySelector('.project-fold-toggle');
    if (!toggle) return;

    project.addEventListener('mouseenter', () => {
      if (canHover.matches) setProjectFold(project, true, project.classList.contains('is-pinned'));
    });

    project.addEventListener('mouseleave', () => {
      if (canHover.matches && !project.classList.contains('is-pinned')) setProjectFold(project, false, false);
    });

    project.addEventListener('focusin', (event) => {
      if (event.target !== toggle) setProjectFold(project, true, project.classList.contains('is-pinned'));
    });
    project.addEventListener('focusout', (event) => {
      if (!project.contains(event.relatedTarget) && !project.classList.contains('is-pinned')) {
        setProjectFold(project, false, false);
      }
    });

    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      const willExpand = !project.classList.contains('is-expanded') || !project.classList.contains('is-pinned');
      setProjectFold(project, willExpand, willExpand);
    });
  });

  const closeMenu = () => {
    menuButton.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('is-open');
    body.classList.remove('menu-open');
  };

  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!open));
    navigation.classList.toggle('is-open', !open);
    body.classList.toggle('menu-open', !open);
  });
  navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));

  const viewTransition = document.querySelector('.view-transition');
  const viewTransitionLabel = viewTransition?.querySelector('span');
  const routeTriggers = [...document.querySelectorAll('[data-view-target]')];
  let routeIsChanging = false;
  let queuedView;

  const routeForHash = (hash) => {
    if (films.some(film => film.id === hash.slice(1))) return { view: 'projects', scrollTarget: hash.slice(1) };
    if (hash === '#about' || hash === '#profile') return { view: 'profile', scrollTarget: 'about' };
    if (['#projects', '#audio', '#creator-account', '#contact', '#liuhe-ai'].includes(hash)) {
      return { view: 'projects', scrollTarget: hash.slice(1) };
    }
    return { view: 'home', scrollTarget: 'home' };
  };

  const applyView = (view, scrollTarget, scrollBehavior = 'auto') => {
    body.classList.remove('view-home', 'view-projects', 'view-profile');
    body.classList.add(`view-${view}`);

    if (view !== 'projects') {
      document.querySelectorAll('audio, video[data-preview]').forEach(item => item.pause());
      projectFolds.forEach(project => {
        if (project.classList.contains('is-expanded')) setProjectFold(project, false);
      });
    }
    if (view !== 'home') heroVideo?.pause();
    else if (heroVideo?.dataset.loaded === 'true') heroVideo.play().catch(() => {});

    const destination = document.getElementById(scrollTarget || (view === 'profile' ? 'about' : view));
    if (destination?.matches('[data-project-fold]') && !canHover.matches) setProjectFold(destination, true, true);
    if (destination) destination.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
    else window.scrollTo({ top: 0, behavior: scrollBehavior });
  };

  const navigateView = async (view, scrollTarget, updateHistory = true) => {
    if (routeIsChanging) { queuedView = [view, scrollTarget, updateHistory]; return; }
    const currentView = body.classList.contains(`view-${view}`);

    if (currentView) {
      applyView(view, scrollTarget, reducedMotion ? 'auto' : 'smooth');
      if (updateHistory) {
        const nextHash = '#' + (scrollTarget || (view === 'profile' ? 'about' : view));
        window.history.pushState({ view }, '', nextHash);
      }
      return;
    }

    routeIsChanging = true;
    body.classList.add('is-transitioning');
    if (viewTransitionLabel) {
      viewTransitionLabel.textContent = view === 'profile' ? 'PERSONAL PROFILE / 个人履历' : view === 'projects' ? 'SELECTED PROJECTS / 项目作品' : 'HANYI / PORTFOLIO';
    }

    if (!reducedMotion && viewTransition) {
      viewTransition.classList.add('is-covering');
      await wait(320);
    }

    applyView(view, scrollTarget, 'auto');

    if (updateHistory) {
      const nextHash = '#' + (scrollTarget || (view === 'profile' ? 'about' : view));
      window.history.pushState({ view }, '', nextHash);
    }

    if (!reducedMotion && viewTransition) {
      await wait(36);
      viewTransition.classList.remove('is-covering');
      viewTransition.classList.add('is-revealing');
      await wait(320);
      viewTransition.classList.add('is-resetting');
      viewTransition.classList.remove('is-revealing');
      window.requestAnimationFrame(() => viewTransition.classList.remove('is-resetting'));
    }

    body.classList.remove('is-transitioning');
    routeIsChanging = false;
    if (queuedView) {
      const next = queuedView;
      queuedView = null;
      navigateView(...next);
    }
  };

  routeTriggers.forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      navigateView(trigger.dataset.viewTarget, trigger.dataset.scrollTarget);
    });
  });

  window.history.scrollRestoration = 'manual';
  const initialRoute = routeForHash(window.location.hash);
  applyView(initialRoute.view, initialRoute.scrollTarget, 'auto');

  window.addEventListener('popstate', () => {
    const route = routeForHash(window.location.hash);
    navigateView(route.view, route.scrollTarget, false);
  });

  const modal = document.querySelector('.video-modal');
  const modalVideo = modal.querySelector('video');
  const modalTitle = modal.querySelector('h2');
  const modalLoading = modal.querySelector('.modal-loading');
  document.querySelectorAll('video[data-preview]').forEach((preview) => {
    const feature = preview.closest('[data-project-fold]');
    const filmButton = preview.closest('[data-video]');
    let overFeature = false;
    let visible = false;
    let hoverTimer;

    const stopPreview = () => {
      clearTimeout(hoverTimer);
      preview.classList.remove('is-playing');
      preview.pause();
      if (preview.readyState && preview.currentTime) preview.currentTime = 0;
    };

    modal.addEventListener('openfilm', () => {
      overFeature = false;
      stopPreview();
    });
    modal.addEventListener('close', () => {
      if (!feature.matches(':hover') && !feature.classList.contains('is-pinned')) {
        setProjectFold(feature, false);
      }
    });

    const loadPreview = () => {
      if (preview.hasAttribute('src')) return;
      preview.preload = 'auto';
      preview.src = preview.dataset.preview;
    };

    const syncPreview = () => {
      if (!visible || document.hidden || modal.open || !body.classList.contains('view-projects') ||
          !feature.classList.contains('is-expanded') || !overFeature) {
        stopPreview();
        return;
      }
      loadPreview();
      preview.muted = true;
      if (preview.paused) preview.play().catch(() => {
        if (preview.paused) preview.classList.remove('is-playing');
      });
    };
    preview.addEventListener('playing', () => {
      if (!preview.paused) preview.classList.add('is-playing');
    });
    preview.addEventListener('error', () => {
      stopPreview();
      preview.removeAttribute('src');
    });
    feature.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      if (modal.open) return;
      overFeature = true;
      if (!feature.classList.contains('is-expanded')) setProjectFold(feature, true);
      // Do not start a download for every row crossed during a scroll.
      if (preview.hasAttribute('src')) syncPreview();
      else hoverTimer = setTimeout(syncPreview, 85);
    });
    feature.addEventListener('pointerleave', () => {
      overFeature = false;
      syncPreview();
    });
    feature.querySelector('.project-fold-toggle').addEventListener('click', syncPreview);
    feature.addEventListener('click', (event) => {
      if (!event.target.closest('button, a, aside') && !window.getSelection()?.toString()) filmButton.click();
    });
    feature.addEventListener('keydown', (event) => {
      if (event.target === feature && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        filmButton.click();
      }
    });
    document.addEventListener('visibilitychange', syncPreview);
    window.addEventListener('pagehide', stopPreview);
    if (feature.id === 'yaoying' && canHover.matches && !saveData) {
      const preparePreview = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        loadPreview();
        preparePreview.disconnect();
      }, { rootMargin: '400px' });
      preparePreview.observe(feature);
    }
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible || overFeature) syncPreview();
    }).observe(feature);
  });

  const retry = modal.querySelector('.film-retry');
  const frame = modal.querySelector('.modal-frame');
  let currentButton;
  let attempt = 0;
  let timeout;
  const stopFilm = () => {
    attempt++;
    clearTimeout(timeout);
    modalVideo.pause();
    modalVideo.removeAttribute('src');
    modalVideo.load();
    modal.classList.remove('is-loading', 'has-error');
    retry.hidden = true;
  };
  const closeModal = () => {
    stopFilm();
    currentButton = null;
    modal.close();
    body.classList.remove('modal-open');
  };
  const showPlayer = () => {
    clearTimeout(timeout);
    retry.hidden = true;
    modal.classList.remove('is-loading', 'has-error');
  };
  const showRetry = () => {
    if (!modal.open || !modalVideo.hasAttribute('src')) return;
    clearTimeout(timeout);
    modal.classList.remove('is-loading');
    modal.classList.add('has-error');
    modalLoading.textContent = '影片加载遇到问题';
    retry.hidden = false;
  };
  modalVideo.addEventListener('canplay', showPlayer);
  modalVideo.addEventListener('playing', showPlayer);
  modalVideo.addEventListener('error', showRetry);

  const playFilm = (button) => {
    stopFilm();
    const request = attempt;
    currentButton = button;
    modal.dispatchEvent(new Event('openfilm'));
    document.querySelectorAll('audio').forEach(audio => audio.pause());
    const project = button.closest('[data-project-fold]');
    const poster = project?.querySelector('img')?.src;
    frame.style.setProperty('--poster', poster ? 'url("' + poster + '")' : 'none');
    modal.classList.toggle('is-widescreen', !!button.closest('#yaoying, #prehistoric'));
    modalTitle.textContent = button.dataset.title;
    modal.classList.add('is-loading');
    modalLoading.textContent = '正在加载影片…';
    if (!modal.open) modal.showModal();
    body.classList.add('modal-open');
    modalVideo.src = button.dataset.video;
    timeout = setTimeout(showRetry, 22000);
    modalVideo.play().catch(error => {
      if (request !== attempt || !modal.open) return;
      if (error.name === 'NotAllowedError' || error.name === 'AbortError') showPlayer();
      else showRetry();
    });
  };
  retry.addEventListener('click', () => {
    if (currentButton) playFilm(currentButton);
  });
  document.querySelectorAll('[data-video]').forEach(button => {
    button.addEventListener('click', () => playFilm(button));
  });
  window.addEventListener('popstate', () => { if (modal.open) closeModal(); });
  window.addEventListener('pagehide', () => { if (modal.open) closeModal(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      modalVideo.pause();
      document.querySelectorAll('audio').forEach(audio => audio.pause());
    }
  });
  modal.querySelector('.modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  modal.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeModal();
  });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (link.matches('[data-view-target]')) return;
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  });

  document.addEventListener('visibilitychange', () => {
    if (!heroVideo || heroVideo.dataset.loaded !== 'true') return;
    if (document.hidden || !body.classList.contains('view-home')) heroVideo.pause();
    else heroVideo.play().catch(() => {});
  });
})();
