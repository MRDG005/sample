/**
 * ============================================================================
 * FERRO ADVERTISING — INTERACTIVE BILINGUAL UI, GALLERY & WHATSAPP QUOTE FLOW
 * ============================================================================
 */
(function () {
  "use strict";

  const CONFIG = window.SITE_CONFIG || {};
  const DATA = window.GALLERY_DATA || {
    totalCount: 0,
    featuredServices: [],
    processSteps: [],
    categories: [],
    items: [],
  };

  const PAGE_SIZE = 16;

  let initialLang = "en";
  try {
    const saved = localStorage.getItem("ferro_lang");
    if (saved === "en" || saved === "bm") initialLang = saved;
  } catch {
    initialLang = "en";
  }

  const state = {
    lang: initialLang,
    processIdx: 0,
    activeCat: "all",
    activeSub: "",
    visibleCount: PAGE_SIZE,
    filteredItems: [],
    lbIndex: 0,
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function dict() {
    return (CONFIG.i18n && CONFIG.i18n[state.lang]) || (CONFIG.i18n && CONFIG.i18n.en) || {};
  }

  function t(path) {
    const keys = path.split(".");
    let cur = dict();
    for (const k of keys) {
      if (cur && typeof cur === "object" && k in cur) {
        cur = cur[k];
      } else {
        return "";
      }
    }
    return typeof cur === "string" ? cur : "";
  }

  function pick(obj, base) {
    if (!obj) return "";
    const k = state.lang === "bm" ? `${base}Bm` : `${base}En`;
    return obj[k] || obj[`${base}En`] || "";
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getPhoneByPerson(personId) {
    const phones = (CONFIG.contact && CONFIG.contact.phones) || [];
    return phones.find((p) => p.id === personId) || phones[0] || { raw: "601123680565", person: "Kelvin" };
  }

  function buildWaUrl(personId, customText) {
    const phone = getPhoneByPerson(personId);
    const greeting =
      customText ||
      `${t("whatsappGreeting") || "Hi Ferro Advertising, I would like to inquire about signage services."}`;
    return `https://wa.me/${phone.raw}?text=${encodeURIComponent(greeting)}`;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 3200);
  }

  /* ------------------------------------------------------------------------
     1. Scroll Reveal Observer
     ------------------------------------------------------------------------ */
  let revealObserver = null;
  function observeReveals() {
    const targets = $$(".reveal-up:not(.is-visible)");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
      );
    }
    targets.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     2. Render Featured & Categorized Signage Services (01..08)
     ------------------------------------------------------------------------ */
  function renderServices() {
    const grid = $("#servicesGrid");
    if (!grid) return;

    const services = DATA.featuredServices || [];
    grid.innerHTML = services
      .map((svc) => {
        const title = pick(svc, "title");
        const badge = pick(svc, "badge");
        const subText = pick(svc, "desc");
        return `
          <article class="service-card reveal-up is-visible" tabindex="0" role="button" data-filter-cat="${esc(svc.filterCat)}" data-service-name="${esc(svc.titleEn)}" aria-label="${esc(title)}">
            <div class="service-thumb">
              <img src="${esc(svc.src)}" alt="${esc(title)}" loading="lazy" />
              ${badge ? `<span class="service-badge">${esc(badge)}</span>` : ""}
            </div>
            <div class="service-body">
              <div class="service-num">${esc(svc.num)}</div>
              <h3 class="service-title">${esc(title)}</h3>
              <div class="service-sub-row">
                <span class="service-sub">${esc(subText)}</span>
                <span class="service-arrow" aria-hidden="true">→</span>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    $$(".service-card", grid).forEach((card) => {
      const activate = () => {
        const cat = card.getAttribute("data-filter-cat") || "all";
        setGalleryFilter(cat, "");
        const portfolioSec = $("#portfolio");
        if (portfolioSec) portfolioSec.scrollIntoView({ behavior: "smooth" });
      };
      card.addEventListener("click", activate);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Render 4-Step Work Process Bar (Design → Fabrication → Installation → Done)
     ------------------------------------------------------------------------ */
  const STEP_ICONS = [
    // 1. Design (Pencil / Blueprint)
    `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    // 2. Fabrication (Factory / Workshop)
    `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20h20"/><path d="M5 20V8l5 4V8l5 4V4h4v16"/><path d="M17 8h1"/><path d="M17 12h1"/></svg>`,
    // 3. Installation (Wrench / Rigging)
    `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    // 4. Done & Noticed! (Checkmark)
    `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
  ];

  const CONNECTOR_SVG = `
    <div class="p-connector" aria-hidden="true">
      <svg viewBox="0 0 80 16" fill="none" preserveAspectRatio="none">
        <line class="dash-flow-line" x1="2" y1="8" x2="72" y2="8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <path d="M68 3l6 5-6 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </div>
  `;

  function renderProcess() {
    const bar = $("#processPillBar");
    if (!bar) return;
    const steps = DATA.processSteps || [];
    if (!steps.length) return;

    bar.innerHTML = steps
      .map((step, idx) => {
        const isActive = idx === state.processIdx;
        const isFinal = idx === steps.length - 1;
        const title = pick(step, "title");
        const sub = pick(step, "sub");
        const btnHtml = `
          <button type="button" class="p-step-btn ${isActive ? "active" : ""} ${isFinal ? "step-final" : ""}" role="tab" aria-selected="${isActive}" data-step-idx="${idx}">
            <span class="p-step-icon" aria-hidden="true">${STEP_ICONS[idx] || STEP_ICONS[0]}</span>
            <span class="p-step-label">
              <strong>${esc(title)}</strong>
              <small>${esc(sub)}</small>
            </span>
          </button>
        `;
        return idx < steps.length - 1 ? btnHtml + CONNECTOR_SVG : btnHtml;
      })
      .join("");

    $$(".p-step-btn", bar).forEach((btn) => {
      btn.addEventListener("click", () => {
        state.processIdx = Number(btn.getAttribute("data-step-idx")) || 0;
        renderProcess();
      });
    });

    updateProcessSpotlight();
  }

  function updateProcessSpotlight() {
    const steps = DATA.processSteps || [];
    const step = steps[state.processIdx] || steps[0];
    if (!step) return;

    const img = $("#processSpotImg");
    const badge = $("#processSpotBadge");
    const title = $("#processSpotTitle");
    const desc = $("#processSpotDesc");
    const btn = $("#processViewFolderBtn");

    if (img) {
      img.src = step.src;
      img.alt = pick(step, "title");
    }
    if (badge) {
      badge.textContent = state.lang === "bm" ? `LANGKAH ${step.num}` : `STEP ${step.num}`;
    }
    if (title) {
      const mainTitle = pick(step, "title");
      const subLabel = pick(step, "sub");
      title.textContent = `${mainTitle} — ${subLabel}`;
    }
    if (desc) {
      desc.textContent = pick(step, "desc");
    }
    if (btn) {
      btn.onclick = () => {
        setGalleryFilter(step.filterCat || "all", "");
        const sec = $("#portfolio");
        if (sec) sec.scrollIntoView({ behavior: "smooth" });
      };
    }
  }

  /* ------------------------------------------------------------------------
     4. Categorized Project Portfolio Gallery & Sub-Filters
     ------------------------------------------------------------------------ */
  function renderCategoryFilters() {
    const bar = $("#categoryFilterBar");
    if (!bar) return;

    const cats = DATA.categories || [];
    const allLabel = t("gallery.allFilter") || "All Projects";
    const total = (DATA.items || []).length;

    let html = `
      <button type="button" class="filter-chip ${state.activeCat === "all" ? "active" : ""}" data-cat="all">
        <span>${esc(allLabel)}</span>
        <span class="chip-count">${total}</span>
      </button>
    `;

    html += cats
      .map((c) => {
        const active = state.activeCat === c.id;
        const label = pick(c, "title");
        return `
          <button type="button" class="filter-chip ${active ? "active" : ""}" data-cat="${esc(c.id)}">
            <span>${esc(label)}</span>
            <span class="chip-count">${c.count}</span>
          </button>
        `;
      })
      .join("");

    bar.innerHTML = html;

    $$(".filter-chip", bar).forEach((chip) => {
      chip.addEventListener("click", () => {
        const cat = chip.getAttribute("data-cat") || "all";
        setGalleryFilter(cat, "");
      });
    });

    // Toggle Residential sub-filter bar when activeCat === 'residence'
    const resSubBar = $("#residenceSubFilter");
    if (resSubBar) {
      resSubBar.hidden = state.activeCat !== "residence";
      $$(".subfilter-chip", resSubBar).forEach((sc) => {
        sc.classList.toggle("active", (sc.getAttribute("data-sub") || "") === state.activeSub);
      });
    }
  }

  function setGalleryFilter(catId, subTag) {
    state.activeCat = catId || "all";
    state.activeSub = subTag || "";
    state.visibleCount = PAGE_SIZE;
    renderCategoryFilters();
    renderGalleryGrid();
  }

  function computeFilteredItems() {
    const items = DATA.items || [];
    return items.filter((item) => {
      if (state.activeCat !== "all" && item.category !== state.activeCat) return false;
      if (state.activeCat === "residence" && state.activeSub && item.subTag !== state.activeSub) return false;
      return true;
    });
  }

  function renderGalleryGrid() {
    const grid = $("#galleryGrid");
    const countText = $("#galleryCountText");
    const moreRow = $("#galleryMoreRow");
    const loadMoreBtn = $("#loadMoreBtn");
    const loadMoreBadge = $("#loadMoreBadge");

    if (!grid) return;

    state.filteredItems = computeFilteredItems();
    const total = state.filteredItems.length;
    const shown = Math.min(state.visibleCount, total);
    const slice = state.filteredItems.slice(0, shown);

    if (countText) {
      countText.textContent = `${t("gallery.showing") || "Showing"} ${shown} ${t("gallery.of") || "of"} ${total} ${t("gallery.photos") || "photos"}`;
    }

    grid.innerHTML = slice
      .map((item, idx) => {
        const title = pick(item, "title");
        const group = pick(item, "groupName");
        return `
          <figure class="gallery-item" tabindex="0" role="button" data-idx="${idx}" aria-label="${esc(title)}">
            <img src="${esc(item.src)}" alt="${esc(title)}" loading="lazy" width="${item.w || 1280}" height="${item.h || 960}" />
            <figcaption class="gallery-overlay">
              <span class="gallery-cat-tag">${esc(group)}</span>
              <span class="gallery-title">${esc(title)}</span>
            </figcaption>
          </figure>
        `;
      })
      .join("");

    $$(".gallery-item", grid).forEach((card) => {
      const open = () => {
        const idx = Number(card.getAttribute("data-idx")) || 0;
        openLightbox(idx);
      };
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });

    const remain = total - shown;
    if (moreRow) {
      moreRow.hidden = remain <= 0;
    }
    if (loadMoreBtn && loadMoreBadge) {
      const step = Math.min(PAGE_SIZE, Math.max(0, remain));
      loadMoreBadge.textContent = `+${step}`;
    }
  }

  /* ------------------------------------------------------------------------
     5. Full-Screen Sliding Photo Lightbox (Touch Swipe, Mouse Drag & Trackpad)
     ------------------------------------------------------------------------ */
  let lbAnimating = false;
  let lbFilmstripCatKey = "";

  function openLightbox(index) {
    if (!state.filteredItems.length) return;
    state.lbIndex = (index + state.filteredItems.length) % state.filteredItems.length;
    lbAnimating = false;
    const modal = $("#lightbox");
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    renderLightboxFilmstrip(true);
    renderLightboxSlide();
  }

  function closeLightbox() {
    const modal = $("#lightbox");
    if (!modal) return;
    modal.hidden = true;
    lbAnimating = false;
    document.body.style.overflow = "";
  }

  function renderLightboxFilmstrip(forceRebuild) {
    const strip = $("#lbFilmstrip");
    if (!strip) return;
    const key = `${state.activeCat}:${state.activeSub}:${state.filteredItems.length}`;
    if (forceRebuild || lbFilmstripCatKey !== key) {
      lbFilmstripCatKey = key;
      strip.innerHTML = state.filteredItems
        .map(
          (it, idx) => `
          <button type="button" class="lb-thumb ${idx === state.lbIndex ? "active" : ""}" data-lb-idx="${idx}" aria-label="${esc(pick(it, "title"))}">
            <img src="${esc(it.src)}" alt="" loading="lazy" draggable="false" />
          </button>
        `
        )
        .join("");
    } else {
      $$(".lb-thumb", strip).forEach((btn, idx) => {
        btn.classList.toggle("active", idx === state.lbIndex);
      });
    }

    const activeThumb = $(`.lb-thumb[data-lb-idx="${state.lbIndex}"]`, strip);
    if (activeThumb) {
      const targetLeft = activeThumb.offsetLeft - strip.clientWidth / 2 + activeThumb.clientWidth / 2;
      strip.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    }
  }

  function renderLightboxSlide() {
    const items = state.filteredItems;
    const len = items.length;
    if (!len) return;

    const item = items[state.lbIndex];
    const prevItem = items[(state.lbIndex - 1 + len) % len];
    const nextItem = items[(state.lbIndex + 1) % len];

    const track = $("#lbTrack");
    const imgPrev = $("#lbImgPrev");
    const img = $("#lbImg");
    const imgNext = $("#lbImgNext");
    const counter = $("#lbCounter");
    const cat = $("#lbCat");
    const title = $("#lbTitle");
    const sub = $("#lbSub");

    if (track) {
      track.style.transition = "none";
      track.style.transform = "translate3d(-100%, 0, 0)";
    }
    if (img) {
      img.src = item.src;
      img.alt = pick(item, "title");
    }
    if (imgPrev) {
      imgPrev.src = len > 1 ? prevItem.src : "";
      imgPrev.alt = "";
    }
    if (imgNext) {
      imgNext.src = len > 1 ? nextItem.src : "";
      imgNext.alt = "";
    }
    if (counter) {
      counter.textContent = `${state.lbIndex + 1} / ${len}`;
    }
    if (cat) {
      cat.textContent = pick(item, "groupName");
    }
    if (title) {
      title.textContent = pick(item, "title");
    }
    if (sub) {
      sub.textContent = `${pick(item, "groupName")} • ${t("lightbox.workshopTag") || "Ferro Advertising"}`;
    }

    renderLightboxFilmstrip(false);
  }

  function slideLightboxBy(delta) {
    const len = state.filteredItems.length;
    if (len <= 1 || lbAnimating) return;
    const track = $("#lbTrack");
    if (!track) {
      state.lbIndex = (state.lbIndex + delta + len) % len;
      renderLightboxSlide();
      return;
    }

    lbAnimating = true;
    const targetPct = delta > 0 ? "-200%" : "0%";
    track.style.transition = "transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)";
    track.style.transform = `translate3d(${targetPct}, 0, 0)`;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      lbAnimating = false;
      state.lbIndex = (state.lbIndex + delta + len) % len;
      renderLightboxSlide();
    };

    track.addEventListener("transitionend", finish, { once: true });
    setTimeout(finish, 340);
  }

  function initLightbox() {
    $("#lbClose")?.addEventListener("click", closeLightbox);
    $("#lbBackdrop")?.addEventListener("click", closeLightbox);

    const prevBtn = $("#lbPrev");
    const nextBtn = $("#lbNext");

    prevBtn?.addEventListener("pointerdown", (e) => e.stopPropagation());
    nextBtn?.addEventListener("pointerdown", (e) => e.stopPropagation());
    prevBtn?.addEventListener("click", () => slideLightboxBy(-1));
    nextBtn?.addEventListener("click", () => slideLightboxBy(1));

    // Unified Pointer Drag / Touch Swipe on #lbStage
    const stage = $("#lbStage");
    const track = $("#lbTrack");

    if (stage && track) {
      let dragging = false;
      let pointerId = null;
      let startX = 0;
      let startY = 0;
      let lastDx = 0;
      let startTime = 0;
      let axisLocked = ""; // "" | "x" | "y"

      stage.addEventListener("pointerdown", (e) => {
        if (lbAnimating || state.filteredItems.length <= 1) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        if (e.target.closest(".lb-nav")) return;

        dragging = true;
        pointerId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        lastDx = 0;
        startTime = performance.now();
        axisLocked = "";
        stage.classList.add("is-dragging");
        track.style.transition = "none";
        try {
          stage.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic pointer events without capture support
        }
      });

      stage.addEventListener("pointermove", (e) => {
        if (!dragging || e.pointerId !== pointerId) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        if (!axisLocked) {
          if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
          axisLocked = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
        }

        if (axisLocked === "y") return;
        lastDx = dx;
        const w = stage.clientWidth || 600;
        const pct = (-1 + dx / w) * 100;
        track.style.transform = `translate3d(${pct.toFixed(3)}%, 0, 0)`;
      });

      const endDrag = (e) => {
        if (!dragging || (e && e.pointerId !== undefined && e.pointerId !== pointerId)) return;
        dragging = false;
        stage.classList.remove("is-dragging");
        try {
          if (pointerId !== null && stage.hasPointerCapture(pointerId)) {
            stage.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore
        }
        pointerId = null;

        const elapsed = Math.max(1, performance.now() - startTime);
        const velocity = lastDx / elapsed; // px per ms
        const stageW = stage.clientWidth || 600;
        const threshold = Math.min(70, stageW * 0.14);

        if (axisLocked === "x" && (lastDx < -threshold || (lastDx < -20 && velocity < -0.35))) {
          slideLightboxBy(1);
        } else if (axisLocked === "x" && (lastDx > threshold || (lastDx > 20 && velocity > 0.35))) {
          slideLightboxBy(-1);
        } else {
          track.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)";
          track.style.transform = "translate3d(-100%, 0, 0)";
        }
      };

      stage.addEventListener("pointerup", endDrag);
      stage.addEventListener("pointercancel", endDrag);

      // Laptop two-finger trackpad horizontal swipe support
      let wheelCooldown = 0;
      stage.addEventListener(
        "wheel",
        (e) => {
          const modal = $("#lightbox");
          if (!modal || modal.hidden || lbAnimating) return;
          if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 20) {
            e.preventDefault();
            const now = performance.now();
            if (now - wheelCooldown < 420) return;
            wheelCooldown = now;
            slideLightboxBy(e.deltaX > 0 ? 1 : -1);
          }
        },
        { passive: false }
      );
    }

    // Draggable & Clickable Thumbnail Filmstrip
    const strip = $("#lbFilmstrip");
    if (strip) {
      let stripDown = false;
      let stripMoved = false;
      let stripStartX = 0;
      let stripScrollLeft = 0;

      strip.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        stripDown = true;
        stripMoved = false;
        stripStartX = e.clientX;
        stripScrollLeft = strip.scrollLeft;
        strip.classList.add("is-dragging");
      });

      window.addEventListener("pointermove", (e) => {
        if (!stripDown) return;
        const dx = e.clientX - stripStartX;
        if (Math.abs(dx) > 6) stripMoved = true;
        if (stripMoved) {
          strip.scrollLeft = stripScrollLeft - dx;
        }
      });

      window.addEventListener("pointerup", () => {
        if (!stripDown) return;
        stripDown = false;
        strip.classList.remove("is-dragging");
      });

      strip.addEventListener("click", (e) => {
        if (stripMoved) {
          stripMoved = false;
          return;
        }
        const thumb = e.target.closest(".lb-thumb");
        if (!thumb || lbAnimating) return;
        const targetIdx = Number(thumb.getAttribute("data-lb-idx"));
        if (!Number.isNaN(targetIdx) && targetIdx !== state.lbIndex) {
          state.lbIndex = targetIdx;
          renderLightboxSlide();
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      const modal = $("#lightbox");
      if (!modal || modal.hidden) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") slideLightboxBy(-1);
      if (e.key === "ArrowRight") slideLightboxBy(1);
    });
  }

  /* ------------------------------------------------------------------------
     6. Dual-Language Switcher (EN / BM)
     ------------------------------------------------------------------------ */
  function applyLanguage(lang, announce) {
    state.lang = lang === "bm" ? "bm" : "en";
    document.documentElement.lang = state.lang === "bm" ? "ms" : "en";
    try {
      localStorage.setItem("ferro_lang", state.lang);
    } catch {
      // Ignore private mode storage restriction
    }

    const title = t("pageTitle");
    if (title) document.title = title;

    // Update [ EN | BM ] pill buttons
    $$(".lang-btn").forEach((btn) => {
      const isActive = btn.dataset.lang === state.lang;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    // Hydrate static [data-i18n] nodes
    $$("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = t(key);
      if (val) el.textContent = val;
    });

    // Update direct WhatsApp links with localized greeting
    $$("[data-wa-person]").forEach((link) => {
      const personId = link.getAttribute("data-wa-person") || "kelvin";
      link.setAttribute("href", buildWaUrl(personId));
    });

    // Re-trigger hero underline swoop animation
    const swoop = $(".swoop-path");
    if (swoop) {
      swoop.style.animation = "none";
      void swoop.offsetWidth;
      swoop.style.animation = "";
    }

    // Re-render dynamic sections
    renderServices();
    renderProcess();
    renderCategoryFilters();
    renderGalleryGrid();

    const modal = $("#lightbox");
    if (modal && !modal.hidden) {
      renderLightboxSlide();
    }

    if (announce) {
      showToast(state.lang === "bm" ? "Bahasa ditukar ke Bahasa Melayu (BM)" : "Language switched to English (EN)");
    }
  }

  /* ------------------------------------------------------------------------
     7. Header Navigation, Mobile Drawer & Floating WhatsApp Widget
     ------------------------------------------------------------------------ */
  function initHeaderAndWidgets() {
    const header = $("#siteHeader");
    const menuToggle = $("#menuToggle");
    const mobileMenu = $("#mobileMenu");
    const navLinks = $$(".main-nav .nav-link");

    window.addEventListener(
      "scroll",
      () => {
        header?.classList.toggle("scrolled", window.scrollY > 20);
      },
      { passive: true }
    );

    menuToggle?.addEventListener("click", () => {
      const open = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!open));
      if (mobileMenu) mobileMenu.hidden = open;
    });

    $$(".mobile-link").forEach((a) => {
      a.addEventListener("click", () => {
        menuToggle?.setAttribute("aria-expanded", "false");
        if (mobileMenu) mobileMenu.hidden = true;
      });
    });

    // Scroll spy for desktop nav
    const secIds = ["home", "services", "process", "portfolio", "contact"];
    window.addEventListener(
      "scroll",
      () => {
        const pos = window.scrollY + 180;
        let activeId = "home";
        for (const id of secIds) {
          const el = document.getElementById(id);
          if (el && el.offsetTop <= pos) activeId = id;
        }
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${activeId}`);
        });
      },
      { passive: true }
    );

    // Language switcher buttons + Hero Bilingual Service card
    $$(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyLanguage(btn.dataset.lang, true));
    });

    $("#bilingualHeroToggle")?.addEventListener("click", () => {
      applyLanguage(state.lang === "en" ? "bm" : "en", true);
    });

    // Residence sub-filter buttons
    $$("#residenceSubFilter .subfilter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        state.activeSub = chip.getAttribute("data-sub") || "";
        state.visibleCount = PAGE_SIZE;
        renderCategoryFilters();
        renderGalleryGrid();
      });
    });

    // Gallery pagination buttons
    $("#loadMoreBtn")?.addEventListener("click", () => {
      state.visibleCount += PAGE_SIZE;
      renderGalleryGrid();
    });

    $("#showAllCatBtn")?.addEventListener("click", () => {
      state.visibleCount = state.filteredItems.length || 9999;
      renderGalleryGrid();
    });

    // Floating WhatsApp quick-chat popup
    const fwaBtn = $("#floatingWaBtn");
    const fwaPopup = $("#floatingWaPopup");
    const fwaClose = $("#fwaClose");

    fwaBtn?.addEventListener("click", () => {
      if (!fwaPopup) return;
      const willOpen = fwaPopup.hidden;
      fwaPopup.hidden = !willOpen;
      fwaBtn.setAttribute("aria-expanded", String(willOpen));
    });

    fwaClose?.addEventListener("click", () => {
      if (fwaPopup) fwaPopup.hidden = true;
      fwaBtn?.setAttribute("aria-expanded", "false");
    });

    const yearEl = $("#footerYear");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initHeaderAndWidgets();
    initLightbox();
    applyLanguage(state.lang, false);
    observeReveals();
  });
})();
