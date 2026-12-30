// ─── LOAD DATA & RENDER ───────────────────────────────────────────────────
let DATA = {};

async function loadData() {
  showSkeletons();
  const hasContent = (o) => o && typeof o === 'object' && Object.keys(o).length > 0 && (o.services || o.brand || o.pricing);
  const removedCourseNames = new Set(['YouTube Management & Growth Mastery', 'Content Marketing & Personal Branding']);
  let defaults = {};
  try { defaults = await (await fetch('/data.json', { cache: 'no-store' })).json(); } catch(e) {}
  try {
    // Prefer live content saved from the admin panel, but always keep data.json defaults as a base
    const live = await fetch('/api/public/site-content', { cache: 'no-store' });
    const liveJson = await live.json();
    if (hasContent(liveJson && liveJson.content)) {
      DATA = Object.assign({}, defaults);
      const lc = liveJson.content;
      Object.keys(lc).forEach(k => {
        const v = lc[k];
        // keep data.json default when live value is empty/missing (e.g. team: [])
        const isEmpty = v == null || (Array.isArray(v) && v.length === 0);
        if (isEmpty) return;
        // Keep new default courses visible when saved admin content predates them.
        if (k === 'courses' && Array.isArray(v) && Array.isArray(defaults[k])) {
          const currentDefaults = defaults[k].filter(course => course && !removedCourseNames.has(course.name));
          const liveCourses = new Map(v.filter(course => course && course.name && !removedCourseNames.has(course.name)).map(course => [course.name, course]));
          const defaultNames = new Set(currentDefaults.map(course => course.name));
          DATA[k] = currentDefaults.map(course => {
            const savedCourse = liveCourses.get(course.name) || {};
            return {
              ...course,
              ...savedCourse,
              features: Array.isArray(savedCourse.features) && savedCourse.features.length > 0
                ? savedCourse.features
                : course.features,
            };
          });
          DATA[k].push(...v.filter(course => course && !defaultNames.has(course.name) && !removedCourseNames.has(course.name)));
          return;
        }
        // For nested object maps like `pricing`, merge sub-keys so missing
        // sub-fields (e.g. app, appCompare) fall back to data.json defaults.
        if (v && typeof v === 'object' && !Array.isArray(v) && defaults[k] && typeof defaults[k] === 'object' && !Array.isArray(defaults[k])) {
          const merged = Object.assign({}, defaults[k]);
          Object.keys(v).forEach(sk => {
            const sv = v[sk];
            const svEmpty = sv == null || (Array.isArray(sv) && sv.length === 0);
            if (!svEmpty) merged[sk] = sv;
          });
          DATA[k] = merged;
        } else {
          DATA[k] = v;
        }
      });
    } else {
      DATA = defaults;
    }

  } catch(e) {
    DATA = defaults;
  }
  if (!DATA || !Object.keys(DATA).length) {
    // fallback inline data
    DATA = {
      brand: { name:"Alevoor Technologies", phone:"+91 9483886270", email:"alevoor@gmail.com", instagram:"@alevoortechnologies", founderName:"Rishabh Alevoor", founderTitle:"Founder & MD, Alevoor Technologies" },
      stats: [{value:"50+",label:"YouTube Managed"},{value:"10M+",label:"Insta Growth"},{value:"100+",label:"Happy Creators"},{value:"3x",label:"Avg. Growth"}],
      services: [],process:[],whyUs:[],testimonials:[],pricing:{content:[],app:[],onetime:[]},portfolio:[],team:[],faqs:[]
    };
  }

  // brief delay so skeleton transition is visible
  await new Promise(r => setTimeout(r, 400));
  renderAll();
  hideLoading();
  highlightNav();
  revealFadeUp();
  setTimeout(revealFadeUp, 100);
  setTimeout(revealFadeUp, 600);
  // if arriving with a hash (e.g. /about#team), scroll to it after render
  if (window.location.hash) {
    const id = window.location.hash.slice(1);
    setTimeout(() => navScroll(id), 200);
  }
}

function highlightNav() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  document.querySelectorAll('#nav .nav-links a[data-path], #menu-overlay a[data-path]').forEach(a => {
    if (a.getAttribute('data-path') === path) a.classList.add('nav-active');
    else a.classList.remove('nav-active');
  });
}


function skelCards(n) {
  let s = '';
  for (let i = 0; i < n; i++) {
    s += `<div class="skel-card"><div class="skeleton skel-block"></div><div class="skeleton skel-line md"></div><div class="skeleton skel-line sm"></div></div>`;
  }
  return s;
}

function showSkeletons() {
  const map = { 'services-grid': 6, 'testi-grid': 3, 'team-grid': 3 };
  Object.entries(map).forEach(([id, n]) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = skelCards(n);
  });
}

function hideLoading() {
  const l = document.getElementById('loading');
  l.style.opacity = '0';
  setTimeout(() => l.style.display = 'none', 500);
}

function renderAll() {
  renderStats();
  renderMarquee();
  renderReels();
  renderTechStack();

  renderServices();
  renderCourses();
  renderProcess();
  renderTimelineHome();
  renderWhyUs();
  renderPortfolio();
  renderGallery();
  renderTestimonials();
  renderTeam();
  renderFAQs();
  renderContact();
  renderPricing();
  renderTestimonialSlider();
  animateCounters();
}

function renderStats() {
  const el = document.getElementById('hero-stats');
  if (!el || !DATA.stats) return;
  el.innerHTML = DATA.stats.map(s => {
    const m = String(s.value).match(/^([^\d]*)([\d.]+)(.*)$/);
    const num = m ? parseFloat(m[2]) : null;
    const prefix = m ? m[1] : '';
    const suffix = m ? m[3] : '';
    return `<div class="hero-stat text-center">
      <div class="hero-stat-val" ${num!=null?`data-count="${num}" data-prefix="${prefix}" data-suffix="${suffix}"`:''}>${s.value}</div>
      <div class="hero-stat-label">${s.label}</div>
    </div>`;
  }).join('');
}

function animateCounters() {
  const els = document.querySelectorAll('[data-count]');
  if (!els.length) return;
  const done = new WeakSet();
  const run = (el) => {
    if (done.has(el)) return;
    done.add(el);
    const target = parseFloat(el.dataset.count);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const isInt = Number.isInteger(target);
    const dur = 1400;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = target * eased;
      el.textContent = prefix + (isInt ? Math.round(val) : val.toFixed(1)) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) run(e.target); });
  }, { threshold: 0.3 });
  els.forEach(el => io.observe(el));
}

function renderMarquee() {
  const el = document.getElementById('marquee-track');
  if (!el || !DATA.trustedClients) return;
  const icon = (p) => p === 'Instagram' ? '📸' : (p === 'Both' ? '🌐' : '▶');
  const pill = (c) => `<div class="marquee-pill">${icon(c.platform)} ${c.name}</div>`;
  const list = DATA.trustedClients.map(pill).join('');
  el.innerHTML = list + list;
}

function renderReels() {
  const el = document.getElementById('reels-grid');
  const reels = (DATA.reels || []).filter(r => r.published !== false);
  if (!el || !reels.length) { if (el) el.closest('.reels-section').style.display = 'none'; return; }
  el.innerHTML = reels.map((r, i) => `
    <div class="reel-card">
      <div class="reel-frame">
        <video class="reel-video" data-reel-index="${i}" muted loop playsinline preload="metadata" ${r.poster ? `poster="${r.poster}"` : ''}>
          <source src="${r.src}" type="video/mp4" />
        </video>
        <button class="reel-mute" aria-label="Toggle sound" onclick="toggleReelMute(this)">🔇</button>
      </div>
      ${r.title ? `<div class="reel-title">${r.title}</div>` : ''}
    </div>
  `).join('');
  const vids = el.querySelectorAll('.reel-video');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      const v = e.target;
      if (e.isIntersecting && e.intersectionRatio >= 0.5) {
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    });
  }, { threshold: [0, 0.5, 1] });
  vids.forEach(v => io.observe(v));
}

function toggleReelMute(btn) {
  const v = btn.parentElement.querySelector('video');
  if (!v) return;
  v.muted = !v.muted;
  btn.textContent = v.muted ? '🔇' : '🔊';
  if (!v.muted) v.play().catch(() => {});
}


function renderTechStack() {
  const el = document.getElementById('tech-track');
  if (!el || !DATA.techStack) return;
  const chip = (t) => `<div class="tech-chip"><span class="tc-ico">${t.icon}</span>${t.name}</div>`;
  const list = DATA.techStack.map(chip).join('');
  el.innerHTML = list + list;
}

function renderTimelineHome() {
  const el = document.getElementById('timeline-home');
  if (!el || !DATA.process) return;
  el.innerHTML = DATA.process.map(s => `
    <div class="tl-item">
      <div class="tl-dot" data-num="${s.num}">${s.icon || '⚡'}</div>
      <div class="tl-body">
        <h3>${s.title}</h3>
        <p>${s.desc}</p>
      </div>
    </div>`).join('');
}

const SERVICE_CAT = {
  'Content Marketing':'Content','Editing Support':'Content','Content Creation':'Content','UGC':'Content',
  'Hosting Services':'Tech','Inventory Software':'Software','Website Development':'Software','App Development':'Software','Software':'Software',
  'SEO Optimisation':'Marketing','Digital Marketing':'Marketing','Social Media':'Marketing','Ads':'Marketing','AI':'Tech','Cloud':'Tech','Analytics':'Tech'
};
function catFor(name){
  for (const k in SERVICE_CAT){ if (name.toLowerCase().includes(k.toLowerCase())) return SERVICE_CAT[k]; }
  return 'Tech';
}
function renderServices() {
  const el = document.getElementById('services-grid');
  if (!el || !DATA.services) return;
  const aris = (DATA.digitalProducts || []).find(product => product.id === 'aris');
  const services = DATA.services.slice();
  if (aris && !services.some(service => service.productId === 'aris')) {
    const ecommerceIndex = services.findIndex(service => service.name === 'E-commerce Software');
    const insertAt = ecommerceIndex >= 0 ? ecommerceIndex + 1 : services.length;
    services.splice(insertAt, 0, {
      icon: '◎',
      name: 'ARIS — Workforce Software',
      desc: aris.listingDescription,
      productId: 'aris'
    });
  }
  el.innerHTML = services.map((s,i) => s.productId === 'aris' ? `
    <button type="button" class="service-card service-card-product anim-in" data-cat="Software" aria-haspopup="dialog" aria-label="ARIS, view product details" onclick="openArisDetails()" style="animation-delay:${i*0.07}s">
      <span class="service-icon">${s.icon}</span>
      <span class="service-card-product-copy">
        <span class="service-product-kicker">Flagship digital product</span>
        <span class="service-name">${aris.name} <span class="service-product-arrow" aria-hidden="true">↗</span></span>
        <span class="service-desc">${s.desc}</span>
      </span>
    </button>` : `
    <div class="service-card anim-in" data-cat="${catFor(s.name)}" style="animation-delay:${i*0.07}s">
      <div class="service-icon">${s.icon}</div>
      <div>
        <div class="service-name">${s.name}</div>
        <div class="service-desc">${s.desc}</div>
      </div>
    </div>`).join('');
  applyHomeServiceFilters();
}

let arisPreviousFocus = null;
let arisPreviousOverflow = '';

function openArisDetails() {
  const product = (DATA.digitalProducts || []).find(item => item.id === 'aris');
  if (!product) return;
  arisPreviousFocus = document.activeElement;
  arisPreviousOverflow = document.body.style.overflow;
  let modal = document.getElementById('aris-details-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'aris-details-modal';
    modal.className = 'aris-modal';
    document.body.appendChild(modal);
  }
  modal.innerHTML = `
    <div class="aris-dialog" role="dialog" aria-modal="true" aria-labelledby="aris-title" aria-describedby="aris-summary" tabindex="-1">
      <button class="aris-close" type="button" aria-label="Close ARIS details" onclick="closeArisDetails()">✕</button>
      <section class="aris-hero">
        <div class="aris-hero-copy">
          <div class="aris-status"><span></span>${product.status} · Product preview</div>
          <div class="aris-eyebrow">${product.category}</div>
          <h2 id="aris-title">${product.name}</h2>
          <p class="aris-full-name">${product.fullName}</p>
          <p class="aris-tagline">${product.tagline}</p>
          <h3>${product.heroHeadline}</h3>
          <p id="aris-summary">${product.heroDescription}</p>
          <div class="aris-hero-actions">
            <button class="aris-secondary-cta" type="button" onclick="scrollToArisPackages()">Explore Packages <span aria-hidden="true">↓</span></button>
            <a class="aris-primary-cta" href="/contact">Request a demo <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <div class="aris-product-visual" aria-hidden="true">
          <div class="aris-visual-label">Illustrative product preview</div>
          <div class="aris-terminal">
            <div class="aris-terminal-camera"></div>
            <div class="aris-terminal-screen">
              <span class="aris-screen-brand">ARIS</span>
              <div class="aris-face-scan"><span></span><i></i></div>
              <span class="aris-screen-match">Recognising employee…</span>
              <div class="aris-terminal-clock">09:02 <small>CHECK-IN</small></div>
            </div>
            <div class="aris-terminal-base"></div>
          </div>
          <div class="aris-dashboard">
            <div class="aris-dashboard-top"><span><b>ARIS</b> Workforce</span><span class="aris-live"><i></i> Live</span></div>
            <div class="aris-dashboard-title">Attendance overview <small>Today · All locations</small></div>
            <div class="aris-dashboard-stats"><div><small>Present</small><b>128</b></div><div><small>On time</small><b>116</b></div><div><small>Late</small><b>12</b></div></div>
            <div class="aris-chart"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
            <div class="aris-dashboard-row"><i>RM</i><span>Ravi Mehta <small>Face matched · Checked in</small></span><b>09:02</b></div>
            <div class="aris-dashboard-row"><i>AK</i><span>Ananya Kumar <small>Face matched · Checked in</small></span><b>08:54</b></div>
          </div>
        </div>
      </section>
      <div class="aris-body">
        <section class="aris-intro"><div><span class="aris-section-label">A smarter way to track attendance</span><h3>Attendance, without the manual work.</h3></div><p>${product.description}</p></section>
        <section class="aris-section">
          <div class="aris-section-heading"><span class="aris-section-label">Built for everyday operations</span><h3>Everything your team needs</h3></div>
          <div class="aris-feature-grid">${product.features.map(feature => `<article class="aris-feature"><span class="aris-feature-icon">${feature.icon}</span><h4>${feature.title}</h4><p>${feature.description}</p></article>`).join('')}</div>
        </section>
        <section class="aris-benefits-section"><div class="aris-section-heading"><span class="aris-section-label">Clearer visibility. Less admin.</span><h3>Why choose ARIS?</h3></div><div class="aris-benefits">${product.benefits.map((benefit, index) => `<div><span>${String(index + 1).padStart(2, '0')}</span>${benefit}</div>`).join('')}</div></section>
        <section class="aris-section"><div class="aris-section-heading"><span class="aris-section-label">Simple from day one</span><h3>How it works</h3></div><div class="aris-steps">${product.steps.map((step, index) => `<article class="aris-step"><span>${index + 1}</span><h4>${step.title}</h4><p>${step.description}</p></article>`).join('')}</div></section>
        <section id="aris-product-packages" class="aris-section aris-packages-section">
          <div class="aris-section-heading"><span class="aris-section-label">Choose your configuration</span><h3>ARIS packages</h3><p>Indicative one-time starting prices. Final scope depends on your configuration.</p></div>
          ${renderArisPackagesTable(product)}
        </section>
        <section class="aris-end-cta"><div><span class="aris-section-label">Let's explore your setup</span><h3>${product.ctaTitle}</h3><p>${product.ctaDescription}</p></div><a class="aris-primary-cta" href="/contact">Book a demo <span aria-hidden="true">↗</span></a></section>
        <p class="aris-launch-note"><strong>${product.status}:</strong> ${product.launchNote}</p>
      </div>
    </div>`;
  modal.onclick = event => {
    if (event.target === modal) closeArisDetails();
  };
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  modal.querySelector('.aris-close')?.focus();
}

function closeArisDetails() {
  const modal = document.getElementById('aris-details-modal');
  if (!modal) return;
  modal.classList.remove('open');
  document.body.style.overflow = arisPreviousOverflow;
  if (arisPreviousFocus instanceof HTMLElement) arisPreviousFocus.focus();
}

function scrollToArisPackages() {
  const packages = document.querySelector('#aris-details-modal .aris-packages-section');
  if (!packages) return;
  packages.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    block: 'start'
  });
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.getElementById('aris-details-modal')?.classList.contains('open')) {
    closeArisDetails();
  }
});

let homeServiceCategory = 'All';
let homeServicesExpanded = false;

function filterHomeServices(category, btn) {
  if (category) {
    homeServiceCategory = category;
    homeServicesExpanded = false;
    document.querySelectorAll('#home-service-filters .home-filter-btn').forEach(button => {
      const active = button === btn;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  applyHomeServiceFilters();
}

function applyHomeServiceFilters() {
  const grid = document.getElementById('services-grid');
  if (!grid) return;
  const query = (document.getElementById('home-service-search')?.value || '').trim().toLowerCase();
  const filtered = homeServiceCategory !== 'All' || query.length > 0;
  const cards = [...grid.querySelectorAll('.service-card')];
  let matches = 0;
  cards.forEach(card => {
    const matchesCategory = homeServiceCategory === 'All' || card.dataset.cat === homeServiceCategory;
    const matchesQuery = !query || card.textContent.toLowerCase().includes(query);
    const visible = matchesCategory && matchesQuery;
    card.style.display = visible ? (filtered || homeServicesExpanded ? 'flex' : '') : 'none';
    if (visible) matches += 1;
  });
  grid.classList.toggle('is-filtered', filtered);
  grid.classList.toggle('show-all', homeServicesExpanded && !filtered);

  const count = document.getElementById('home-service-count');
  if (count) {
    const shown = filtered || homeServicesExpanded ? matches : Math.min(matches, 6);
    count.textContent = filtered ? `${matches} ${matches === 1 ? 'service' : 'services'} found` : `Showing ${shown} of ${matches} services`;
  }

  const toggle = document.getElementById('home-show-services');
  if (toggle) {
    const canExpand = !filtered && matches > 6;
    toggle.hidden = !canExpand;
    toggle.textContent = homeServicesExpanded ? 'Show fewer services' : `Show all ${matches} services`;
    toggle.setAttribute('aria-expanded', String(homeServicesExpanded));
  }
}

function toggleHomeServices() {
  homeServicesExpanded = !homeServicesExpanded;
  applyHomeServiceFilters();
}
function filterServices(cat, btn) {
  document.querySelectorAll('#service-filters .filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('#services-grid .service-card').forEach(c => {
    c.style.display = (cat === 'All' || c.dataset.cat === cat) ? '' : 'none';
  });
}


function switchPortfolio(tab){
  const isCase = tab === 'case';
  document.getElementById('portfolio-case').style.display = isCase ? '' : 'none';
  document.getElementById('portfolio-gallery').style.display = isCase ? 'none' : '';
  document.getElementById('ptab-case').classList.toggle('active', isCase);
  document.getElementById('ptab-gallery').classList.toggle('active', !isCase);
}
function renderGallery(){
  const el = document.getElementById('gallery-grid');
  const empty = document.getElementById('gallery-empty');
  if (!el) return;
  const items = (DATA.gallery || []).slice().reverse();
  if (!items.length){ el.innerHTML=''; if(empty) empty.style.display='block'; return; }
  if (empty) empty.style.display='none';
  el.innerHTML = items.map((g,i) => {
    const ratio = g.ratio === '16:9' ? 'ratio-169' : 'ratio-916';
    const thumb = g.type === 'photo' && g.src
      ? `<img class="gallery-thumb" src="${g.src}" alt="${g.title||'Gallery'}" />`
      : `<div class="gallery-thumb">${g.type==='video'?'▶':'🖼️'}</div>`;
    return `<div class="gallery-item ${ratio}" onclick='openLightbox(${i})'>
      ${g.category?`<div class="gallery-cat">${g.category}</div>`:''}
      ${thumb}
      <div class="gallery-overlay">${g.type==='video'?'▶':'🔍'}</div>
    </div>`;
  }).join('');
  window.__GALLERY = items;
}
function openLightbox(i){
  const g = (window.__GALLERY||[])[i]; if(!g) return;
  const c = document.getElementById('lightbox-content');
  if (g.type==='video' && g.src){
    let embed = g.src;
    const yt = g.src.match(/(?:youtu\.be\/|v=)([\w-]+)/);
    if (yt) embed = `https://www.youtube.com/embed/${yt[1]}`;
    c.innerHTML = (embed.includes('youtube.com/embed')||embed.includes('player'))
      ? `<iframe src="${embed}" allowfullscreen></iframe>`
      : `<video src="${g.src}" controls autoplay></video>`;
  } else {
    c.innerHTML = `<img src="${g.src||''}" alt="${g.title||''}" />`;
  }
  document.getElementById('gallery-lightbox').classList.add('open');
  document.body.style.overflow='hidden';
}
function closeLightbox(){
  document.getElementById('gallery-lightbox').classList.remove('open');
  document.getElementById('lightbox-content').innerHTML='';
  document.body.style.overflow='';
}

function renderCourses() {
  const grid = document.getElementById('courses-preview-grid');
  if (!grid || !DATA.courses) return;
  grid.innerHTML = DATA.courses.map(c => `
    <div class="course-preview-card" onclick="toggleCourseDetail()">
      <div class="course-icon" style="background:${c.iconBg}">${c.icon}</div>
      <div class="course-preview-name">${c.name}</div>
    </div>`).join('');
  const detail = document.getElementById('courses-detail-grid');
  if (detail) detail.innerHTML = DATA.courses.map(c => `
    <div class="course-card ${c.popular ? 'popular' : ''}">
      ${c.popular ? '<div class="pop-badge">⭐ Most Popular</div>' : ''}
      <div class="course-card-head">
        <div class="course-card-icon" style="background:${c.iconBg}">${c.icon}</div>
        <div>
          <div class="course-card-name">${c.name}</div>
          <div class="course-card-dur">Duration: ${c.duration}</div>
        </div>
      </div>
      <div class="course-price-row">${(c.pricing||[]).map(p => `<div class="course-price-box"><div class="course-price-label">${p.label}</div><div class="course-price-val">${p.price}</div></div>`).join('')}</div>
      <ul class="course-feat">${(c.features||[]).map(f => `<li>${f}</li>`).join('')}</ul>
      <a class="course-cta" href="/contact" style="display:block;text-align:center;text-decoration:none">${c.cta}</a>
    </div>`).join('');
}

function toggleCourseDetail(close) {
  const d = document.getElementById('courses-detail');
  if (!d) return;
  if (close === true) {
    d.classList.remove('open');
    navScroll('courses');
    return;
  }
  if (!d.classList.contains('open')) {
    d.classList.add('open');
    setTimeout(() => navScroll('courses-detail'), 60);
  } else {
    d.classList.remove('open');
  }
}

function renderProcess() {
  const el = document.getElementById('process-list');
  if (!el || !DATA.process) return;
  const icons = ['💬','📊','🚀','📄'];
  el.innerHTML = DATA.process.map((s,i) => `
    <div class="process-item">
      <div class="process-left">
        <div class="process-icon-wrap" style="position:relative">
          <span>${icons[i]||s.icon||'⚡'}</span>
          <div class="process-num">${s.num}</div>
        </div>
        ${i < DATA.process.length-1 ? '<div class="process-line"></div>' : ''}
      </div>
      <div style="flex:1">
        <div class="process-content">
          <h3>${s.title}</h3>
          <p>${s.desc}</p>
        </div>
      </div>
    </div>`).join('');
}

function renderWhyUs() {
  const el = document.getElementById('why-cards');
  if (!el || !DATA.whyUs) return;
  el.innerHTML = DATA.whyUs.map(w => `
    <div class="why-card">
      <div class="why-card-icon">${w.icon}</div>
      <div>
        <div class="why-card-title">${w.title}</div>
        <div class="why-card-desc">${w.desc}</div>
      </div>
    </div>`).join('');
}

function renderTestimonials() {
  const el = document.getElementById('testi-grid');
  if (!el || !DATA.testimonials) return;
  el.innerHTML = DATA.testimonials.map((t,i) => `
    <div class="testi-card anim-in" style="animation-delay:${i*0.08}s">
      <div class="testi-text">"${t.text}"</div>
      <div class="testi-stars">${'★'.repeat(t.stars)}</div>
      <div class="testi-footer">
        <div class="testi-author">
          <div class="testi-avatar">${t.initials}</div>
          <div>
            <div class="testi-name">${t.name}</div>
            <div class="testi-role">${t.role}</div>
          </div>
        </div>
        <button style="background:var(--white);border:1px solid var(--border);border-radius:50px;padding:4px 12px;font-size:11px;color:var(--gray);cursor:pointer">Visit ↗</button>
      </div>
    </div>`).join('');
}

function renderArisPackagesTable(product) {
  return `
    <div class="aris-table-wrap"><table class="aris-packages-table"><thead><tr><th>Package</th><th>Indicative price</th><th>Capacity &amp; setup</th><th>Included features</th><th></th></tr></thead><tbody>${product.packages.map(plan => `<tr class="${plan.popular ? 'aris-plan-popular' : ''}"><th scope="row"><span>${plan.popular ? '<em>Most popular</em>' : ''}${plan.name}</span><small>${plan.description}</small></th><td class="aris-plan-price">${plan.price}<small>one-time · indicative</small></td><td>${plan.capacity}<small>${plan.locations}</small></td><td><ul>${plan.features.map(feature => `<li>${feature}</li>`).join('')}</ul></td><td><a class="aris-plan-cta ${plan.popular ? 'featured' : ''}" href="/contact">${plan.cta}</a></td></tr>`).join('')}</tbody></table></div>
    <p class="aris-pricing-note">${product.pricingNote}</p>`;
}

function renderPricing() {
  if (!DATA.pricing) return;
  const P = DATA.pricing;
  const setHTML = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  const courseGrid = document.getElementById('pricing-courses-grid');
  if (courseGrid && Array.isArray(DATA.courses)) {
    courseGrid.innerHTML = DATA.courses.map(c => `
      <article class="course-card pricing-course-card ${c.popular ? 'popular' : ''}">
        ${c.popular ? '<div class="pop-badge">⭐ Most Popular</div>' : ''}
        <div class="course-card-head">
          <div class="course-card-icon" style="background:${c.iconBg}">${c.icon}</div>
          <div>
            <h3 class="course-card-name">${c.name}</h3>
            <div class="course-card-dur">Duration: ${c.duration}</div>
          </div>
        </div>
        <div class="course-price-row">${(c.pricing || []).map(p => `<div class="course-price-box"><div class="course-price-label">${p.label}</div><div class="course-price-val">${p.price}</div></div>`).join('')}</div>
        <ul class="course-feat">${(c.features || []).map(f => `<li>${f}</li>`).join('')}</ul>
        <a class="course-cta" href="/contact">${c.cta || 'Enroll Now'}</a>
      </article>`).join('');
  }
  // Content Marketing
  setHTML('panel-content', `<div class="pricing-grid">${(P.content||[]).map(p => `
    <div class="pricing-card ${p.popular?'popular':''}">
      <div class="pricing-name">${p.name}</div>
      <div class="pricing-sub">${p.subtitle||''}</div>
      <div class="pricing-price">${p.price}<span class="pricing-period">${p.period||''}</span></div>
      <ul class="pricing-features">${(p.features||[]).map(f=>`<li>${f}</li>`).join('')}</ul>
      <button class="btn-pricing ${p.popular?'btn-pricing-fill':'btn-pricing-out'}" onclick="navScroll('contact')">Get Started</button>
    </div>`).join('')}</div>`);
  // App Development
  setHTML('panel-app', `<div class="pricing-grid">${(P.app||[]).map(p => `
    <div class="pricing-card ${p.popular?'popular':''}">
      <div class="pricing-name">${p.name}</div>
      <div class="pricing-sub">${p.subtitle||''}</div>
      <div class="pricing-price">${p.price}<span class="pricing-period"> ${p.period||''}</span></div>
      <ul class="pricing-features">${(p.features||[]).map(f=>`<li>${f}</li>`).join('')}</ul>
      <button class="btn-pricing ${p.popular?'btn-pricing-fill':'btn-pricing-out'}" onclick="navScroll('contact')">Get Started</button>
    </div>`).join('')}</div>
    ${P.appCompare ? `
    <div class="app-compare-wrap">
      <h3 class="app-compare-title">Feature-by-Feature Comparison</h3>
      <div class="app-compare-scroll">
        <table class="app-compare">
          <thead>
            <tr>
              <th>Feature / Differentiation</th>
              ${P.appCompare.tiers.map((t,i)=>`<th>${i+1}. ${t}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${P.appCompare.rows.map(r=>`
              <tr>
                <td class="app-compare-feat">${r.feature}</td>
                ${r.values.map(v=>`<td>${v}</td>`).join('')}
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>` : ''}
  `);
  const arisProduct = (DATA.digitalProducts || []).find(product => product.id === 'aris');
  setHTML('panel-aris', arisProduct ? `
    <div class="aris-pricing-page">
      <div class="aris-pricing-page-intro">
        <span class="aris-section-label">Workforce attendance platform</span>
        <h2>ARIS packages</h2>
        <p>Compare the three configurations side by side. Prices are indicative one-time starting prices; final scope depends on your setup.</p>
      </div>
      ${renderArisPackagesTable(arisProduct)}
    </div>` : '<p class="aris-pricing-empty">ARIS package details are currently unavailable.</p>');
  // One Time
  setHTML('panel-onetime', `<div class="pricing-grid">${(P.onetime||[]).map(p => `
    <div class="pricing-card ${p.best?'best':''}">
      <div class="pricing-name">${p.name}</div>
      <div class="pricing-price">${p.price}<span class="pricing-period"> one-time</span></div>
      <p style="font-size:12px;color:#888;margin:10px 0 14px;line-height:1.6">${p.desc||''}</p>
      <ul class="pricing-features"><li>One-time setup</li><li>No monthly charges</li></ul>
      <button class="btn-pricing ${p.best?'btn-pricing-fill':'btn-pricing-out'}" onclick="navScroll('contact')">Get Started</button>
    </div>`).join('')}</div>`);
}


function renderPortfolio() {
  const el = document.getElementById('portfolio-grid');
  if (!el || !DATA.portfolio) return;
  const items = DATA.portfolio.filter(p => p.published !== false);
  window.__visiblePortfolio = items;
  el.innerHTML = items.map((p, i) => `
    <div class="portfolio-card" onclick="openCaseStudy(${i})">
      <div class="portfolio-banner">${p.icon}</div>
      <div class="portfolio-body">
        <div class="portfolio-cat">${p.category}</div>
        <div class="portfolio-title">${p.title}</div>
        <div class="portfolio-desc">${p.desc}</div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px">
          <span class="portfolio-result">📈 ${p.result}</span>
          <span class="portfolio-link">Read case →</span>
        </div>
      </div>
    </div>`).join('');
}

function openCaseStudy(i) {
  const p = (window.__visiblePortfolio || DATA.portfolio || [])[i]; if (!p) return;
  let modal = document.getElementById('cs-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'cs-modal';
    modal.className = 'cs-modal';
    modal.onclick = closeCaseStudy;
    modal.innerHTML = `<div class="cs-inner" onclick="event.stopPropagation()">
      <button class="cs-close" onclick="closeCaseStudy()" aria-label="Close">✕</button>
      <div class="cs-hero" id="cs-hero"></div>
      <div class="cs-body" id="cs-body"></div>
    </div>`;
    document.body.appendChild(modal);
  }
  document.getElementById('cs-hero').textContent = p.icon;
  const resultNum = (p.result.match(/[\d,.]+/g) || ['—'])[0];
  document.getElementById('cs-body').innerHTML = `
    <div class="cs-cat">${p.category}</div>
    <div class="cs-title">${p.title}</div>
    <div class="cs-result-badge">📈 ${p.result}</div>
    <div class="cs-metrics">
      <div class="cs-metric"><div class="cs-metric-val">${resultNum}</div><div class="cs-metric-label">Outcome</div></div>
      <div class="cs-metric"><div class="cs-metric-val">3–6 mo</div><div class="cs-metric-label">Timeline</div></div>
      <div class="cs-metric"><div class="cs-metric-val">5★</div><div class="cs-metric-label">Client rating</div></div>
    </div>
    <div class="cs-desc">${p.desc}</div>
    <div class="cs-desc"><strong>What we did:</strong> Strategy, content production, analytics-driven iteration, and platform-specific optimization to compound growth week over week.</div>
    <a class="btn-primary" href="/contact" style="margin-top:6px">Start a similar project →</a>`;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeCaseStudy() {
  const m = document.getElementById('cs-modal');
  if (m) m.classList.remove('open');
  document.body.style.overflow = '';
}

function renderTeam() {
  const el = document.getElementById('team-grid');
  if (!el || !DATA.team) return;
  el.innerHTML = DATA.team.map((m,i) => `
    <div class="team-card anim-in" style="animation-delay:${i*0.08}s">
      <div class="team-avatar">${m.initials}</div>
      <div class="team-name">${m.name}</div>
      <div class="team-role">${m.role}</div>
    </div>`).join('');
}

function renderFAQs() {
  const el = document.getElementById('faq-list');
  if (!el || !DATA.faqs) return;
  el.innerHTML = DATA.faqs.map((f,i) => `
    <div class="faq-item" id="faq-${i}">
      <button class="faq-q" onclick="toggleFAQ(${i})">
        ${f.q}
        <span class="faq-arrow">▼</span>
      </button>
      <div class="faq-a">${f.a}</div>
    </div>`).join('');
}

function renderContact() {
  if (!DATA.brand) return;
  const b = DATA.brand;
  const els = {
    'contact-phone': b.phone,
    'contact-email': b.email,
    'contact-insta': b.instagram,
    'footer-phone': b.phone,
    'footer-email': b.email,
    'footer-insta': b.instagram,
    'founder-name': b.founderName,
    'founder-role': b.founderTitle,
  };
  Object.entries(els).forEach(([id,val]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  });
  // WhatsApp / email / instagram links (only present on contact page)
  const cw = document.getElementById('c-whatsapp');
  if (cw) cw.onclick = () => window.open(`https://wa.me/${b.phone.replace(/\D/g,'')}`, '_blank');
  const ce = document.getElementById('c-email');
  if (ce) ce.onclick = () => window.open(`mailto:${b.email}`, '_blank');
  const ci = document.getElementById('c-insta');
  const instagramHandle = String(b.instagram || '').trim().replace(/^@/, '').replace(/\/$/, '');
  const instagramUrl = `https://www.instagram.com/${instagramHandle}/`;
  if (ci) ci.href = instagramUrl;
  const footerInstagram = document.getElementById('footer-insta-link');
  if (footerInstagram) footerInstagram.href = instagramUrl;
}

// ─── UI FUNCTIONS ─────────────────────────────────────────────────────────
const SECTION_PAGE = {
  hero: '/', home: '/',
  services: '/services',
  about: '/about', founder: '/about', team: '/about', process: '/about', whyus: '/about', ecosystem: '/about',
  portfolio: '/portfolio', gallery: '/portfolio',
  pricing: '/pricing',
  contact: '/contact', consultation: '/contact', faq: '/contact'
};
function navScroll(id) {
  const el = document.getElementById(id);
  if (!el) {
    // section lives on another page — navigate there with a hash so it can scroll
    const page = SECTION_PAGE[id] || '/';
    window.location.href = page === '/' ? '/' : page + '#' + id;
    return;
  }
  const navHeight = 64;
  const top = el.getBoundingClientRect().top + window.pageYOffset - navHeight;
  window.scrollTo({ top: top, behavior: 'smooth' });
}

function scrollToTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }
function openMenu() { document.getElementById('menu-overlay').classList.add('open'); }
function closeMenu() { document.getElementById('menu-overlay').classList.remove('open'); }
function openVideo() { document.getElementById('video-modal').classList.add('open'); document.body.style.overflow = 'hidden'; }
function closeVideo() { document.getElementById('video-modal').classList.remove('open'); document.body.style.overflow = ''; }

/* ─── HERO SLIDESHOW ─── */
(function initSlideshow() {
  var slides = document.querySelectorAll('.hero-slide');
  if (!slides.length) return;
  var dotsWrap = document.getElementById('hero-dots');
  var idx = 0, timer;
  slides.forEach(function(_, i) {
    var d = document.createElement('button');
    d.className = 'hero-dot' + (i === 0 ? ' active' : '');
    d.onclick = function() { go(i); reset(); };
    dotsWrap.appendChild(d);
  });
  var dots = dotsWrap.querySelectorAll('.hero-dot');
  function go(n) {
    slides[idx].classList.remove('active'); dots[idx].classList.remove('active');
    idx = (n + slides.length) % slides.length;
    slides[idx].classList.add('active'); dots[idx].classList.add('active');
  }
  function reset() { clearInterval(timer); timer = setInterval(function() { go(idx + 1); }, 4000); }
  reset();
})();

function switchTab(tab, btn) {
  document.querySelectorAll('.pricing-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.pricing-panel').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('panel-' + tab).classList.add('active');
}

function toggleFAQ(i) {
  const item = document.getElementById('faq-' + i);
  const isOpen = item.classList.contains('open');
  document.querySelectorAll('.faq-item').forEach(f => f.classList.remove('open'));
  if (!isOpen) item.classList.add('open');
}

async function submitForm() {
  const name = document.getElementById('f-name').value.trim();
  const email = document.getElementById('f-email').value.trim();
  const platform = document.getElementById('f-platform').value.trim();
  const message = document.getElementById('f-msg').value.trim();
  if (!name || !email) { alert('Please fill in your name and email.'); return; }
  const btn = document.querySelector('.btn-submit');
  const orig = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
  try {
    const res = await fetch('/api/public/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, platform, message })
    });
    if (!res.ok) throw new Error('failed');
    showToast("✅ Message sent! We'll get back to you within 24 hours.");
    ['f-name','f-email','f-platform','f-msg'].forEach(id => document.getElementById(id).value = '');
  } catch (e) {
    showToast('⚠️ Could not send right now. Please try again or WhatsApp us.');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = orig; }
  }
}

function showToast(msg) {
  const t = document.getElementById('toast');
  if (msg) t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 4000);
}

function toggleDark() {
  const dark = document.body.classList.toggle('dark');
  try { localStorage.setItem('alevoor-theme', dark ? 'dark' : 'light'); } catch(e) {}
  const tgl = document.querySelector('[onclick="toggleDark()"]');
  if (tgl) tgl.textContent = dark ? '☀' : '☽';
}
(function initTheme(){
  try {
    if (localStorage.getItem('alevoor-theme') === 'dark') {
      document.body.classList.add('dark');
      const tgl = document.querySelector('[onclick="toggleDark()"]');
      if (tgl) tgl.textContent = '☀';
    }
  } catch(e) {}
})();

// ─── SCROLL BEHAVIORS ─────────────────────────────────────────────────────
function revealFadeUp() {
  document.querySelectorAll('.fade-up').forEach(el => {
    if (el.getBoundingClientRect().top < window.innerHeight - 40) el.classList.add('visible');
  });
}
window.addEventListener('scroll', () => {
  const nav = document.getElementById('nav');
  if (nav) nav.style.boxShadow = window.scrollY > 10 ? '0 2px 20px rgba(0,0,0,0.08)' : 'none';
  revealFadeUp();
});

// ─── INIT ─────────────────────────────────────────────────────────────────
loadData();
// ─── TESTIMONIAL SLIDESHOW (homepage) ──────────────────────────────────────
function renderTestimonialSlider() {
  const track = document.getElementById('testi-slider-track');
  if (!track || !DATA.testimonials || !DATA.testimonials.length) return;
  const items = DATA.testimonials;
  track.innerHTML = items.map(t => `
    <div class="ts-card">
      <div class="ts-quote-mark">"</div>
      <div class="testi-stars">${'★'.repeat(t.stars||5)}</div>
      <div class="ts-text">"${t.text}"</div>
      <div class="ts-author">
        <div class="testi-avatar">${t.initials}</div>
        <div>
          <div class="testi-name">${t.name}</div>
          <div class="testi-role">${t.role}</div>
        </div>
      </div>
    </div>`).join('');

  let idx = 0, timer;
  function perView() {
    const w = window.innerWidth;
    return w < 640 ? 1 : (w < 980 ? 2 : 3);
  }
  function maxIdx() { return Math.max(0, items.length - perView()); }
  function update() {
    idx = Math.min(idx, maxIdx());
    const card = track.querySelector('.ts-card');
    if (!card) return;
    const style = getComputedStyle(track);
    const gap = parseFloat(style.gap) || 16;
    const step = card.getBoundingClientRect().width + gap;
    track.style.transform = `translateX(${-idx * step}px)`;
  }
  function go(n) { idx = (n < 0) ? maxIdx() : (n > maxIdx() ? 0 : n); update(); }
  function reset() { clearInterval(timer); timer = setInterval(() => go(idx + 1), 4000); }
  window.__tsNext = () => { go(idx + 1); reset(); };
  window.__tsPrev = () => { go(idx - 1); reset(); };
  window.addEventListener('resize', update);
  const wrap = document.getElementById('testi-slider');
  if (wrap) { wrap.addEventListener('mouseenter', () => clearInterval(timer)); wrap.addEventListener('mouseleave', reset); }
  update(); reset();
}
