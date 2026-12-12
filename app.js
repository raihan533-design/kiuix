'use strict';

const FALLBACK = {
  settings: {
    heroHeadline: 'AI automation & UGC ads that help brands grow.',
    heroSubtext: 'kiuix builds practical AI systems and scroll-stopping UGC ad creative for businesses worldwide — faster replies, smarter follow-up, and ads people actually watch.',
    heroCtaText: 'Start a conversation', heroCtaLink: 'https://wa.me/8801643684240', heroVideoUrl: '/assets/hero.mp4',
    services: [
      { group: 'AI automation', title: 'WhatsApp & Instagram AI replies', description: 'Fast, on-brand first replies that answer common questions and hand over to you when a human should step in.' },
      { group: 'AI automation', title: 'Lead follow-up', description: 'Automatic follow-up for new enquiries so warm leads do not go cold while you are busy.' },
      { group: 'AI automation', title: 'Appointment booking', description: 'Booking flows that collect the right details and confirm appointments without endless back-and-forth.' },
      { group: 'AI automation', title: 'Email & CRM automation', description: 'Simple workflows that organise contacts, send the right email at the right time, and keep records tidy.' },
      { group: 'UGC ads', title: 'AI UGC video ads', description: 'Creator-style short video ads built around a clear hook, a real problem, and one strong call to action.' },
      { group: 'UGC ads', title: 'Product demo & review videos', description: 'Short demo and review-style videos that show what your product does and why it matters.' },
      { group: 'UGC ads', title: 'Ad hooks & scripts', description: 'Multiple opening hooks and tight scripts so you can test angles instead of guessing.' },
    ],
    founderName: 'Tanzil Ahammad',
    founderBio: 'Founder of kiuix. I help brands worldwide save time with AI automation and win attention with UGC-style ad creative.',
    founderPhotoUrl: '/assets/founder.jpg',
    whatsapp: 'https://wa.me/8801643684240', instagram: 'https://instagram.com/kiui_x',
    instagramHandle: '@kiui_x', email: 'hello@kiuix.shop',
  },
  ugc: [
    ['Skincare routine demo', 'Beauty', '“I stopped layering five products after this…”'],
    ['Fashion fit check', 'Fashion', '“Three ways to style one piece this week.”'],
    ['Gadget problem-solver', 'Gadget', '“This tiny gadget fixed my daily annoyance.”'],
    ['Food first bite', 'Food', '“Wait for the crunch at the end…”'],
    ['App walkthrough', 'App', '“I organise my whole day in 30 seconds.”'],
    ['Fitness habit demo', 'Fitness', '“Day 1 of making mornings easier.”'],
  ].map((x, i) => ({ id: i + 1, title: x[0], category: x[1], hook: x[2], videoUrl: '', thumbnailUrl: '', sortOrder: i + 1, visible: true, demo: true })),
};

let siteData = structuredClone(FALLBACK);
let activeCategory = 'All';
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (v, fallback = '#') => {
  const s = String(v || '').trim();
  if (/^(https?:\/\/|mailto:|\/)/i.test(s)) return s;
  return fallback;
};

function embedUrl(url) {
  const s = String(url || '').trim();
  if (!s) return null;
  let m = s.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/i);
  if (m) return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0` };
  m = s.match(/vimeo\.com\/(\d+)/i);
  if (m) return { type: 'iframe', src: `https://player.vimeo.com/video/${m[1]}?autoplay=1` };
  m = s.match(/drive\.google\.com\/file\/d\/([\w-]+)/i);
  if (m) return { type: 'iframe', src: `https://drive.google.com/file/d/${m[1]}/preview` };
  if (/\.mp4(\?|#|$)/i.test(s)) return { type: 'video', src: s };
  return { type: 'link', src: s };
}

function render() {
  const s = siteData.settings;
  $('#heroHeadline').textContent = s.heroHeadline;
  $('#heroSubtext').textContent = s.heroSubtext;
  const cta = $('#heroCta');
  cta.textContent = s.heroCtaText;
  cta.href = safeUrl(s.heroCtaLink, s.whatsapp);
  const video = $('#heroVideo');
  const wanted = safeUrl(s.heroVideoUrl, '/assets/hero.mp4');
  if (!video.src.endsWith(wanted)) {
    video.innerHTML = `<source src="${esc(wanted)}" type="video/mp4">`;
    video.load();
    video.play().catch(() => {});
  }
  $('#servicesGrid').innerHTML = (s.services || []).map((item) => `
    <article class="service reveal"><small>${esc(item.group)}</small><h3>${esc(item.title)}</h3><p>${esc(item.description)}</p></article>`).join('');
  $('#founderName').textContent = s.founderName;
  $('#founderBio').textContent = s.founderBio;
  $('#founderPhoto').src = safeUrl(s.founderPhotoUrl, '/assets/founder.jpg');
  $('#contactWhatsApp').href = safeUrl(s.whatsapp);
  const ig = $('#contactInstagram');
  ig.href = safeUrl(s.instagram);
  ig.textContent = `Instagram ${s.instagramHandle || ''}`.trim();
  const em = $('#contactEmail');
  em.href = `mailto:${s.email}`;
  em.textContent = s.email;
  renderFilters();
  renderUgc();
  observeReveals();
}

function renderFilters() {
  const cats = ['All', ...new Set(siteData.ugc.map((x) => x.category).filter(Boolean))];
  if (!cats.includes(activeCategory)) activeCategory = 'All';
  $('#filters').innerHTML = cats.map((cat) =>
    `<button type="button" class="filter ${cat === activeCategory ? 'active' : ''}" data-cat="${esc(cat)}">${esc(cat)}</button>`).join('');
  document.querySelectorAll('.filter').forEach((btn) => btn.addEventListener('click', () => {
    activeCategory = btn.dataset.cat;
    renderFilters();
    renderUgc();
  }));
}

function renderUgc() {
  const items = siteData.ugc.filter((x) => activeCategory === 'All' || x.category === activeCategory);
  $('#ugcGrid').innerHTML = items.map((item) => `
    <article class="ugc-card reveal">
      <div class="ugc-media" data-media="${item.id}">
        ${item.demo ? '<span class="ugc-badge">DEMO CONCEPT</span>' : ''}
        <span class="ugc-cat">${esc(item.category)}</span>
        ${item.thumbnailUrl ? `<img src="${esc(safeUrl(item.thumbnailUrl, ''))}" alt="">` : ''}
        ${item.videoUrl ? `<button type="button" class="play" data-play="${item.id}" aria-label="Play ${esc(item.title)}">▶</button>` : ''}
      </div>
      <div class="ugc-body"><h3>${esc(item.title)}</h3><p>${esc(item.hook)}</p></div>
    </article>`).join('') || '<p class="section-note">No UGC ads in this category yet.</p>';
  document.querySelectorAll('[data-play]').forEach((btn) => btn.addEventListener('click', () => {
    const item = siteData.ugc.find((x) => String(x.id) === btn.dataset.play);
    const media = document.querySelector(`[data-media="${btn.dataset.play}"]`);
    const embed = embedUrl(item && item.videoUrl);
    if (!media || !embed) return;
    if (embed.type === 'iframe') {
      media.innerHTML = `<iframe src="${esc(embed.src)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="${esc(item.title)}"></iframe>`;
    } else if (embed.type === 'video') {
      media.innerHTML = `<video src="${esc(embed.src)}" controls autoplay playsinline></video>`;
    } else {
      window.open(embed.src, '_blank', 'noopener');
    }
  }));
  observeReveals();
}

let observer;
function observeReveals() {
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add('in'); });
    }, { threshold: 0.12 });
  }
  document.querySelectorAll('.reveal:not(.in)').forEach((el) => observer.observe(el));
}

async function loadSite() {
  try {
    const res = await fetch('/api/site', { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const data = await res.json();
      if (data && data.settings) siteData = data;
    }
  } catch (_) { /* embedded defaults keep the public site working */ }
  render();
}

/* ---------- Hidden admin ---------- */
let tapCount = 0;
let tapTimer = null;
$('#wordmark').addEventListener('click', () => {
  tapCount += 1;
  clearTimeout(tapTimer);
  tapTimer = setTimeout(() => { tapCount = 0; }, 3000);
  if (tapCount >= 5) {
    tapCount = 0;
    openAdmin();
  } else if (tapCount === 1) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});
if (location.hash === '#admin') window.addEventListener('load', openAdmin);
$('#adminClose').addEventListener('click', closeAdmin);

function closeAdmin() {
  $('#adminShell').hidden = true;
  if (location.hash === '#admin') history.replaceState(null, '', location.pathname);
}

async function adminApi(method, body) {
  const res = await fetch('/api/admin', {
    method,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || 'Request failed');
  return data;
}

function adminMessage(text, error = false) {
  return `<p class="admin-msg ${error ? 'error' : ''}">${esc(text)}</p>`;
}

async function openAdmin() {
  $('#adminShell').hidden = false;
  $('#adminBody').innerHTML = '<p class="admin-msg">Loading…</p>';
  try {
    const status = await adminApi('GET');
    if (!status.databaseConfigured) {
      $('#adminBody').innerHTML = adminMessage(status.setupNeeded || 'Database is not configured yet.', true);
      return;
    }
    if (!status.passwordSet) return renderSetup(status);
    if (!status.loggedIn) return renderLogin();
    renderAdmin(status);
  } catch (err) {
    $('#adminBody').innerHTML = adminMessage(err.message, true);
  }
}

function renderSetup(status) {
  $('#adminBody').innerHTML = `
    <div class="admin-grid">
      ${adminMessage('First-time setup: enter the SETUP_TOKEN from Vercel environment variables, then choose your admin password. Keep the password safe — there is no reset.')}
      ${!status.setupTokenConfigured ? adminMessage('SETUP_TOKEN is missing in Vercel. Add it and redeploy first.', true) : ''}
      <form id="setupForm" class="admin-card">
        <label>Setup token<input name="setupToken" type="password" autocomplete="off" required></label>
        <label>New admin password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
        <label>Repeat password<input name="password2" type="password" autocomplete="new-password" minlength="8" required></label>
        <button class="admin-btn primary" type="submit">Set password &amp; open admin</button>
        <div id="setupMsg"></div>
      </form>
    </div>`;
  $('#setupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (f.get('password') !== f.get('password2')) {
      $('#setupMsg').innerHTML = adminMessage('Passwords do not match.', true);
      return;
    }
    try {
      await adminApi('POST', { action: 'setup', setupToken: f.get('setupToken'), password: f.get('password') });
      openAdmin();
    } catch (err) { $('#setupMsg').innerHTML = adminMessage(err.message, true); }
  });
}

function renderLogin() {
  $('#adminBody').innerHTML = `
    <form id="loginForm" class="admin-card">
      <label>Admin password<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="admin-btn primary" type="submit">Log in</button>
      <div id="loginMsg"></div>
    </form>`;
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await adminApi('POST', { action: 'login', password: new FormData(e.target).get('password') });
      openAdmin();
    } catch (err) { $('#loginMsg').innerHTML = adminMessage(err.message, true); }
  });
}

function servicesToText(services) {
  return (services || []).map((s) => `${s.group} | ${s.title} | ${s.description}`).join('\n');
}
function textToServices(text) {
  return String(text || '').split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
    const [group = 'Service', title = '', description = ''] = line.split('|').map((x) => x.trim());
    return { group, title, description };
  });
}

function renderAdmin(data) {
  const s = data.settings;
  const ugc = [...data.ugc].sort((a, b) => a.sortOrder - b.sortOrder);
  $('#adminBody').innerHTML = `
    <div class="admin-grid">
      <div class="admin-row">
        <button class="admin-btn" id="logoutBtn" type="button">Log out</button>
        <span id="adminMsg"></span>
      </div>

      <form class="admin-card" id="settingsForm">
        <h3>Website text &amp; contact</h3>
        <label>Hero headline<textarea name="heroHeadline">${esc(s.heroHeadline)}</textarea></label>
        <label>Hero subtext<textarea name="heroSubtext">${esc(s.heroSubtext)}</textarea></label>
        <label>Hero button text<input name="heroCtaText" value="${esc(s.heroCtaText)}"></label>
        <label>Hero button link<input name="heroCtaLink" value="${esc(s.heroCtaLink)}"></label>
        <label>Hero video link<input name="heroVideoUrl" value="${esc(s.heroVideoUrl)}"></label>
        <label>Services — one per line: Group | Title | Description<textarea name="services" rows="9">${esc(servicesToText(s.services))}</textarea></label>
        <label>Founder name<input name="founderName" value="${esc(s.founderName)}"></label>
        <label>Founder bio<textarea name="founderBio">${esc(s.founderBio)}</textarea></label>
        <label>Founder photo URL<input name="founderPhotoUrl" value="${esc(s.founderPhotoUrl)}"></label>
        <label>WhatsApp link<input name="whatsapp" value="${esc(s.whatsapp)}"></label>
        <label>Instagram link<input name="instagram" value="${esc(s.instagram)}"></label>
        <label>Instagram handle<input name="instagramHandle" value="${esc(s.instagramHandle)}"></label>
        <label>Email<input name="email" value="${esc(s.email)}"></label>
        <button class="admin-btn primary" type="submit">Save website</button>
      </form>

      <div class="admin-card">
        <h3>UGC ads</h3>
        <div class="admin-grid" id="ugcAdminList">
          ${ugc.map((item, idx) => ugcAdminForm(item, idx, ugc.length)).join('')}
        </div>
        <hr style="border-color:var(--line);margin:22px 0">
        <h3>Add UGC ad</h3>
        ${ugcAdminForm({ title: '', category: '', hook: '', videoUrl: '', thumbnailUrl: '', sortOrder: ugc.length + 1, visible: true, demo: false }, -1, ugc.length, true)}
      </div>
    </div>`;

  $('#logoutBtn').addEventListener('click', async () => {
    await adminApi('POST', { action: 'logout' }).catch(() => {});
    closeAdmin();
  });

  $('#settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target).entries());
    f.services = textToServices(f.services);
    try {
      await adminApi('POST', { action: 'saveSettings', settings: f });
      $('#adminMsg').innerHTML = adminMessage('Saved. Public site updated.');
      loadSite();
    } catch (err) { $('#adminMsg').innerHTML = adminMessage(err.message, true); }
  });

  document.querySelectorAll('[data-ugc-form]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const item = {
        id: f.get('id') ? Number(f.get('id')) : undefined,
        title: f.get('title'), category: f.get('category'), hook: f.get('hook'),
        videoUrl: f.get('videoUrl'), thumbnailUrl: f.get('thumbnailUrl'),
        sortOrder: Number(f.get('sortOrder') || 0),
        visible: f.get('visible') === 'on', demo: f.get('demo') === 'on',
      };
      try {
        await adminApi('POST', { action: 'saveUgc', item });
        await loadSite();
        openAdmin();
      } catch (err) { $('#adminMsg').innerHTML = adminMessage(err.message, true); }
    });
  });

  document.querySelectorAll('[data-delete]').forEach((btn) => btn.addEventListener('click', async () => {
    if (!confirm('Delete this UGC ad?')) return;
    await adminApi('POST', { action: 'deleteUgc', id: Number(btn.dataset.delete) });
    await loadSite();
    openAdmin();
  }));

  document.querySelectorAll('[data-move]').forEach((btn) => btn.addEventListener('click', async () => {
    const ids = ugc.map((x) => x.id);
    const i = Number(btn.dataset.index);
    const j = btn.dataset.move === 'up' ? i - 1 : i + 1;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await adminApi('POST', { action: 'reorderUgc', ids });
    await loadSite();
    openAdmin();
  }));
}

function ugcAdminForm(item, idx, total, isNew = false) {
  return `
  <form class="admin-card" data-ugc-form>
    <div class="ugc-admin-item">
      <strong>${isNew ? 'New UGC ad' : esc(item.title)}</strong>
      ${isNew ? '' : `<div class="admin-row">
        <button type="button" class="admin-btn" data-move="up" data-index="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
        <button type="button" class="admin-btn" data-move="down" data-index="${idx}" ${idx === total - 1 ? 'disabled' : ''}>↓</button>
        <button type="button" class="admin-btn danger" data-delete="${item.id}">Delete</button>
      </div>`}
    </div>
    <input type="hidden" name="id" value="${item.id || ''}">
    <label>Title<input name="title" value="${esc(item.title)}" required></label>
    <label>Category<input name="category" value="${esc(item.category)}" placeholder="Beauty, Fashion, Gadget…" required></label>
    <label>Hook line<input name="hook" value="${esc(item.hook)}"></label>
    <label>Video link — YouTube / Vimeo / Google Drive / MP4<input name="videoUrl" value="${esc(item.videoUrl)}" placeholder="Paste video link"></label>
    <label>Thumbnail image URL (optional)<input name="thumbnailUrl" value="${esc(item.thumbnailUrl)}"></label>
    <label>Order<input name="sortOrder" type="number" value="${item.sortOrder || 0}"></label>
    <label class="check"><input type="checkbox" name="visible" ${item.visible ? 'checked' : ''}> Show on website</label>
    <label class="check"><input type="checkbox" name="demo" ${item.demo ? 'checked' : ''}> DEMO CONCEPT label</label>
    <button class="admin-btn primary" type="submit">${isNew ? 'Add UGC ad' : 'Save UGC ad'}</button>
  </form>`;
}

loadSite();
