/* ============================================================
   李光耀 · Personal Index
   Interactions kept deliberately light: type, image, time, motion.
   ============================================================ */

(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  body.classList.add("is-loading");

  /* ---------- Loading screen ---------- */

  const loader = document.getElementById("loading-screen");
  const loaderCount = document.getElementById("loading-count");
  const loaderBar = document.getElementById("loading-bar");
  let loaderStarted = false;
  let loaderFinished = false;

  function restoreHashPosition() {
    if (!window.location.hash || window.location.hash.length < 2) return;

    let target;
    try {
      target = document.querySelector(window.location.hash);
    } catch {
      return;
    }
    if (!target) return;

    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    target.scrollIntoView({ block: "start" });
    root.style.scrollBehavior = previousBehavior;
  }

  function finishLoading() {
    if (loaderFinished) return;
    loaderFinished = true;

    body.classList.remove("is-loading");
    body.classList.add("loaded");

    if (loader) {
      loader.classList.add("is-done");
      window.setTimeout(() => {
        loader.setAttribute("hidden", "");
        loader.style.display = "none";
      }, 1100);
    }

    window.requestAnimationFrame(() => window.requestAnimationFrame(restoreHashPosition));
    window.setTimeout(initReveals, 360);
  }

  function runLoader() {
    if (loaderStarted) return;
    loaderStarted = true;

    if (prefersReducedMotion || !loader) {
      finishLoading();
      return;
    }

    const duration = 1150;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      if (loaderCount) {
        loaderCount.textContent = String(Math.round(eased * 100)).padStart(3, "0");
      }
      if (loaderBar) {
        loaderBar.style.width = `${(eased * 100).toFixed(1)}%`;
      }

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        window.setTimeout(finishLoading, 220);
      }
    }

    requestAnimationFrame(tick);
  }

  if (document.readyState === "complete") {
    runLoader();
  } else {
    window.addEventListener("load", runLoader, { once: true });
    // Never let a slow asset hold the page hostage.
    window.setTimeout(runLoader, 2400);
  }

  /* ---------- Reveal on scroll ---------- */

  let revealObserver = null;

  function initReveals() {
    if (revealObserver) return;

    const revealItems = Array.from(document.querySelectorAll("[data-reveal]"));
    if (!revealItems.length) return;

    document.querySelectorAll(".pursuit-grid .pursuit").forEach((item, index) => {
      item.style.transitionDelay = `${index * 0.07}s`;
    });

    if (!("IntersectionObserver" in window) || prefersReducedMotion) {
      revealItems.forEach((item) => item.classList.add("in-view"));
      return;
    }

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in-view");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -7% 0px" }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* ---------- Local time ---------- */

  const headerTime = document.getElementById("header-time");
  const clockTime = document.getElementById("clock-time");
  const clockSeconds = document.getElementById("clock-seconds");
  const clockDate = document.getElementById("clock-date");

  const timeFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });

  const secondFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    second: "2-digit"
  });

  const dateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short"
  });

  const weekdayMap = {
    Mon: "星期一",
    Tue: "星期二",
    Wed: "星期三",
    Thu: "星期四",
    Fri: "星期五",
    Sat: "星期六",
    Sun: "星期日"
  };

  function updateClock() {
    const now = new Date();
    const time = timeFormatter.format(now);
    const seconds = secondFormatter.format(now);

    if (headerTime) headerTime.textContent = time;
    if (clockTime) clockTime.textContent = time;
    if (clockSeconds) clockSeconds.textContent = `:${seconds}`;

    if (clockDate) {
      const parts = dateFormatter.formatToParts(now);
      const get = (type) => parts.find((part) => part.type === type)?.value || "";
      const weekday = weekdayMap[get("weekday")] || get("weekday");
      clockDate.textContent = `${get("year")}.${get("month")}.${get("day")} / ${weekday}`;
    }
  }

  updateClock();
  window.setInterval(updateClock, 1000);

  /* ---------- Header / scroll progress / watermark ---------- */

  const header = document.getElementById("site-header");
  const progressBar = document.getElementById("scroll-progress");
  const watermark = document.querySelector(".hero__watermark");
  let scrollTick = false;
  let lastScrollY = window.scrollY;
  let lastHeaderY = window.scrollY;

  function onScrollFrame() {
    const y = lastScrollY;
    const docHeight = document.documentElement.scrollHeight;
    const viewport = window.innerHeight;
    const maxScroll = Math.max(docHeight - viewport, 1);
    const progress = Math.min(Math.max(y / maxScroll, 0), 1);
    const delta = y - lastHeaderY;
    lastHeaderY = y;

    if (header) {
      header.classList.toggle("is-scrolled", y > 40);

      if (y > 220 && delta > 3 && !body.classList.contains("menu-open")) {
        header.classList.add("is-hidden");
      } else if (delta < -3 || y < 80) {
        header.classList.remove("is-hidden");
      }
    }

    if (progressBar) progressBar.style.transform = `scaleX(${progress})`;

    if (!prefersReducedMotion && watermark && window.innerWidth > 960) {
      watermark.style.transform = `translate3d(0, ${y * 0.09}px, 0)`;
    }

    scrollTick = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      lastScrollY = window.scrollY;
      if (!scrollTick) {
        scrollTick = true;
        requestAnimationFrame(onScrollFrame);
      }
    },
    { passive: true }
  );

  onScrollFrame();

  /* ---------- Portrait tilt ---------- */

  const portraitFrame = document.querySelector(".hero-portrait__frame");
  const hero = document.querySelector(".hero");

  if (portraitFrame && hero && finePointer && !prefersReducedMotion) {
    let tiltFrame = null;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    hero.addEventListener("pointermove", (event) => {
      const rect = hero.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      targetY = px * 2.2;
      targetX = py * -1.8;

      if (!tiltFrame) {
        tiltFrame = requestAnimationFrame(animateTilt);
      }
    });

    hero.addEventListener("pointerleave", () => {
      targetX = 0;
      targetY = 0;
      if (!tiltFrame) tiltFrame = requestAnimationFrame(animateTilt);
    });

    function animateTilt() {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      portraitFrame.style.transform = `perspective(900px) rotateX(${currentX.toFixed(3)}deg) rotateY(${currentY.toFixed(3)}deg)`;

      if (Math.abs(targetX - currentX) > 0.01 || Math.abs(targetY - currentY) > 0.01) {
        tiltFrame = requestAnimationFrame(animateTilt);
      } else {
        portraitFrame.style.transform = "";
        tiltFrame = null;
      }
    }
  }

  /* ---------- Custom cursor ---------- */

  const cursor = document.getElementById("cursor");
  const dot = cursor?.querySelector(".cursor__dot");
  const ring = cursor?.querySelector(".cursor__ring");

  if (cursor && dot && ring && finePointer) {
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let cursorFrame = null;
    let cursorVisible = false;

    function renderCursor() {
      ringX += (mouseX - ringX) * 0.14;
      ringY += (mouseY - ringY) * 0.14;

      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;

      if (Math.abs(mouseX - ringX) > 0.15 || Math.abs(mouseY - ringY) > 0.15) {
        cursorFrame = requestAnimationFrame(renderCursor);
      } else {
        cursorFrame = null;
      }
    }

    function startCursor() {
      if (!cursorFrame) cursorFrame = requestAnimationFrame(renderCursor);
    }

    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        mouseX = event.clientX;
        mouseY = event.clientY;

        if (!cursorVisible) {
          cursorVisible = true;
          ringX = mouseX;
          ringY = mouseY;
          cursor.classList.add("is-active");
        }

        startCursor();
      },
      { passive: true }
    );

    document.addEventListener("pointerover", (event) => {
      if (event.target.closest("a, button, .pursuit, .now-item")) {
        cursor.classList.add("is-hover");
      }
    });

    document.addEventListener("pointerout", (event) => {
      if (event.target.closest("a, button, .pursuit, .now-item") && !event.relatedTarget?.closest?.("a, button, .pursuit, .now-item")) {
        cursor.classList.remove("is-hover");
      }
    });

    document.addEventListener("mouseleave", () => {
      cursor.classList.remove("is-active");
      cursorVisible = false;
    });
  }

  /* ---------- Mobile menu ---------- */

  const menuToggle = document.getElementById("menu-toggle");
  const menuPanel = document.getElementById("menu-panel");
  const menuText = menuToggle?.querySelector(".menu-toggle__text");
  let lastFocused = null;
  let menuOpen = false;

  function getMenuFocusable() {
    if (!menuPanel) return [];
    return Array.from(menuPanel.querySelectorAll("a[href], button:not([disabled])")).filter(
      (element) => element.offsetParent !== null
    );
  }

  function setMenu(open, restoreFocus = true) {
    if (!menuToggle || !menuPanel || menuOpen === open) return;

    menuOpen = open;
    body.classList.toggle("menu-open", open);
    menuPanel.classList.toggle("is-open", open);
    menuPanel.setAttribute("aria-hidden", String(!open));
    menuToggle.setAttribute("aria-expanded", String(open));
    if (open && header) header.classList.remove("is-hidden");

    if (menuText) menuText.textContent = open ? "CLOSE" : "MENU";

    if (open) {
      lastFocused = document.activeElement;
      window.setTimeout(() => getMenuFocusable()[0]?.focus(), 380);
    } else if (restoreFocus && lastFocused instanceof HTMLElement) {
      lastFocused.focus();
    }
  }

  menuToggle?.addEventListener("click", () => setMenu(!menuOpen));

  menuPanel?.querySelectorAll("a[href]").forEach((link) => {
    link.addEventListener("click", () => setMenu(false, false));
  });

  document.addEventListener("keydown", (event) => {
    if (!menuOpen) return;

    if (event.key === "Escape") {
      setMenu(false);
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = getMenuFocusable();
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 960 && menuOpen) setMenu(false, false);
  });

  /* ---------- In-page navigation ---------- */

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;

    const link = event.target.closest('a[href^="#"]');
    if (!link) return;

    const hash = link.getAttribute("href");
    if (!hash || hash === "#") return;

    const target = document.querySelector(hash);
    if (!target) return;

    event.preventDefault();
    const top = target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top, behavior: "auto" });

    try {
      window.history.pushState(null, "", hash);
    } catch {
      /* file:// and other restricted contexts */
    }
  });

  /* ---------- David Tao vinyl player ---------- */

  function initVinylPlayer() {
    const player = document.querySelector("[data-vinyl-player]");
    if (!player) return;

    const card = player.closest(".pursuit--c");
    const audio = player.querySelector("[data-vinyl-audio]");
    const playButton = player.querySelector("[data-vinyl-play]");
    const prevButton = player.querySelector("[data-vinyl-prev]");
    const nextButton = player.querySelector("[data-vinyl-next]");
    const vinylToggle = card?.querySelector("[data-vinyl-toggle]");
    const title = player.querySelector("[data-vinyl-title]");
    const album = player.querySelector("[data-vinyl-album]");
    const status = player.querySelector("[data-vinyl-status]");
    const note = player.querySelector("[data-vinyl-note]");
    const time = player.querySelector("[data-vinyl-time]");
    const bar = player.querySelector("[data-vinyl-bar]");
    const progress = player.querySelector("[data-vinyl-progress]");
    const list = player.querySelector("[data-vinyl-list]");
    const listToggle = player.querySelector("[data-vinyl-list-toggle]");

    if (!card || !audio || !playButton || !prevButton || !nextButton || !vinylToggle || !title || !album || !status || !note || !time || !bar || !progress || !list || !listToggle) {
      return;
    }

    const tracks = [
      { title: "普通朋友", album: "I'M OK · 1999", src: "assets/audio/01-putong-pengyou.m4a" },
      { title: "找自己", album: "I'M OK · 1999", src: "assets/audio/02-zhao-ziji.m4a" },
      { title: "小镇姑娘", album: "I'M OK · 1999", src: "assets/audio/03-xiaozhen-guniang.m4a" },
      { title: "讨厌红楼梦", album: "黑色柳丁 · 2002", src: "assets/audio/04-taoyan-hongloumeng.m4a" },
      { title: "二十二", album: "黑色柳丁 · 2002", src: "assets/audio/05-ershier.m4a" },
      { title: "爱，很简单", album: "陶喆同名专辑 · 1997", src: "assets/audio/06-ai-hen-jiandan.m4a" },
      { title: "飞机场的10:30", album: "陶喆同名专辑 · 1997", src: "assets/audio/07-feijichang-1030.m4a" },
      { title: "爱我还是他", album: "太平盛世 · 2005", src: "assets/audio/08-ai-wo-haishi-ta.m4a" },
      { title: "就是爱你", album: "太平盛世 · 2005", src: "assets/audio/09-jiushi-ai-ni.m4a" }
    ];

    const trackButtons = [];
    let currentIndex = 0;

    audio.volume = 0.9;

    function formatTime(value) {
      if (!Number.isFinite(value) || value < 0) return "0:00";
      const minutes = Math.floor(value / 60);
      const seconds = Math.floor(value % 60);
      return `${minutes}:${String(seconds).padStart(2, "0")}`;
    }

    function setNote(text, isError = false) {
      note.textContent = text;
      note.classList.toggle("is-error", isError);
    }

    function updateAria() {
      const action = audio.paused ? "播放" : "暂停";
      playButton.setAttribute("aria-label", `${action} ${tracks[currentIndex].title}`);
      vinylToggle.setAttribute("aria-label", `${action}陶喆《${tracks[currentIndex].title}》`);
    }

    function renderTrack() {
      const track = tracks[currentIndex];
      title.textContent = track.title;
      album.textContent = track.album;

      trackButtons.forEach((button, index) => {
        const active = index === currentIndex;
        button.classList.toggle("is-active", active);
        if (active) {
          button.setAttribute("aria-current", "true");
        } else {
          button.removeAttribute("aria-current");
        }
      });

      updateAria();
    }

    function renderProgress() {
      const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      const ratio = duration ? Math.min(audio.currentTime / duration, 1) : 0;

      progress.style.width = `${ratio * 100}%`;
      bar.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
      time.textContent = `${formatTime(audio.currentTime)} / ${formatTime(duration)}`;
    }

    function updatePlayState() {
      const playing = !audio.paused;
      card.classList.toggle("is-playing", playing);

      status.textContent = playing
        ? `NOW PLAYING · ${String(currentIndex + 1).padStart(2, "0")} / ${String(tracks.length).padStart(2, "0")}`
        : `NEEDLE UP · ${String(currentIndex + 1).padStart(2, "0")} / ${String(tracks.length).padStart(2, "0")}`;

      updateAria();
    }

    function showAudioError() {
      setNote("音频未找到或无法播放 · 请检查 assets/audio", true);
      status.textContent = "AUDIO NOT FOUND";
      card.classList.remove("is-playing", "is-loading");
      updateAria();
    }

    function selectTrack(index, autoplay) {
      currentIndex = (index + tracks.length) % tracks.length;
      const track = tracks[currentIndex];

      audio.src = track.src;
      audio.load();
      card.classList.remove("is-playing");
      progress.style.width = "0%";
      bar.setAttribute("aria-valuenow", "0");
      time.textContent = "0:00 / 0:00";
      card.classList.add("is-loading");
      setNote("LOADING · LOCAL AUDIO");
      status.textContent = `LOADING · ${String(currentIndex + 1).padStart(2, "0")} / ${String(tracks.length).padStart(2, "0")}`;
      renderTrack();

      if (autoplay) {
        const request = audio.play();
        if (request) {
          request.catch(() => {
            if (audio.error) showAudioError();
          });
        }
      }
    }

    function togglePlayback() {
      if (!audio.hasAttribute("src")) {
        selectTrack(currentIndex, true);
        return;
      }

      if (audio.paused) {
        const request = audio.play();
        if (request) {
          request.catch(() => {
            if (audio.error) showAudioError();
          });
        }
      } else {
        audio.pause();
      }
    }

    function skip(delta) {
      selectTrack(currentIndex + delta, true);
    }

    tracks.forEach((track, index) => {
      const button = document.createElement("button");
      const number = document.createElement("span");
      const name = document.createElement("b");

      button.type = "button";
      button.className = "vinyl-track";
      button.dataset.vinylTrack = String(index);
      number.textContent = String(index + 1).padStart(2, "0");
      name.textContent = track.title;
      button.append(number, name);

      button.addEventListener("click", () => {
        selectTrack(index, true);
        list.hidden = true;
        listToggle.setAttribute("aria-expanded", "false");
      });

      list.append(button);
      trackButtons.push(button);
    });

    playButton.addEventListener("click", togglePlayback);
    vinylToggle.addEventListener("click", togglePlayback);
    prevButton.addEventListener("click", () => skip(-1));
    nextButton.addEventListener("click", () => skip(1));

    listToggle.addEventListener("click", () => {
      const open = list.hidden;
      list.hidden = !open;
      listToggle.setAttribute("aria-expanded", String(open));
    });

    bar.addEventListener("click", (event) => {
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
      const rect = bar.getBoundingClientRect();
      const ratio = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
      audio.currentTime = ratio * audio.duration;
      renderProgress();
    });

    bar.addEventListener("keydown", (event) => {
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;

      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        const direction = event.key === "ArrowRight" ? 1 : -1;
        audio.currentTime = Math.min(Math.max(audio.currentTime + direction * 5, 0), audio.duration);
        renderProgress();
      }
    });

    audio.addEventListener("loadedmetadata", renderProgress);
    audio.addEventListener("durationchange", renderProgress);
    audio.addEventListener("timeupdate", renderProgress);
    audio.addEventListener("play", updatePlayState);
    audio.addEventListener("pause", updatePlayState);
    audio.addEventListener("playing", () => {
      card.classList.remove("is-loading");
      setNote("LOCAL AUDIO · FULL TRACK");
    });
    audio.addEventListener("waiting", () => {
      card.classList.add("is-loading");
      setNote("BUFFERING · LOCAL AUDIO");
    });
    audio.addEventListener("error", showAudioError);
    audio.addEventListener("ended", () => selectTrack(currentIndex + 1, true));

    renderTrack();
    renderProgress();
    updatePlayState();
  }

  initVinylPlayer();

  /* ---------- Image fallback ---------- */

  const portrait = document.querySelector(".hero-portrait img");
  portrait?.addEventListener("error", () => {
    portrait.style.display = "none";
    portrait.parentElement?.classList.add("is-missing");
  });
})();
