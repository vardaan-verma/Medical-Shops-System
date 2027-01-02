let appConfig = null;
let appStock = null;
let appDocs = [];
let currentCategory = 'All';

async function initPortal() {
  try {
    const cfgRes = await fetch('config.json', { cache: 'no-store' });
    const staticConfig = await cfgRes.json();
    const apiBase = (localStorage.getItem('fsda_api_base') || staticConfig.apiBaseUrl || '').replace(/\/+$/, '');

    let serverConfig = staticConfig;
    let serverStock = null;
    let serverDocs = null;

    if (apiBase) {
      try {
        const portalRes = await fetch(`${apiBase}/api/portal`, { cache: 'no-store' });
        if (portalRes.ok) {
          const bundle = await portalRes.json();
          if (bundle.config && bundle.config.store) serverConfig = bundle.config;
          if (bundle.stock && bundle.stock.medicines) serverStock = bundle.stock;
          if (bundle.documents) serverDocs = bundle.documents;
        }
      } catch (apiErr) {
        console.warn('Render backend unreachable, falling back to static JSON:', apiErr);
      }
    }

    if (!serverStock || !serverDocs) {
      const [stkRes, docRes] = await Promise.all([
        fetch('stock.json', { cache: 'no-store' }),
        fetch('documents.json', { cache: 'no-store' })
      ]);
      if (!serverStock) serverStock = await stkRes.json();
      if (!serverDocs) serverDocs = await docRes.json();
    }

    const localConfig = JSON.parse(localStorage.getItem('fsda_store_config') || 'null');
    const localStock = JSON.parse(localStorage.getItem('fsda_store_stock') || 'null');
    const localDocs = JSON.parse(localStorage.getItem('fsda_store_docs') || 'null');

    appConfig = (localConfig && (localConfig.savedAt || 0) > (serverConfig.savedAt || 0))
      ? localConfig
      : serverConfig;
    appStock = (localStock && (localStock.savedAt || 0) > (serverStock.savedAt || 0))
      ? localStock
      : serverStock;
    const docsPayload = (localDocs && (localDocs.savedAt || 0) > (serverDocs.savedAt || 0))
      ? localDocs
      : serverDocs;
    appDocs = docsPayload.documents || [];

    // Hide shimmer & reveal workspace with 0.2s pop-in
    const shimmer = document.getElementById('loading-shimmer');
    const mainEl = document.getElementById('main-workspace');
    if (shimmer) shimmer.hidden = true;
    if (mainEl) mainEl.hidden = false;

    populatePortal();
    setupSearchDropdown();
    renderPosterQr();
  } catch (err) {
    console.error('Error initializing portal:', err);
  }
}

function populatePortal() {
  if (!appConfig || !appStock) return;
  const s = appConfig.store;
  const l = appConfig.licences;
  const p = appConfig.pharmacist;
  const meds = appStock.medicines || [];

  document.getElementById('header-store-name').textContent = s.tradeName;
  document.getElementById('header-store-subtitle').textContent = 'Hazratganj, Lucknow • Tap logo for menu';
  document.getElementById('header-last-update').textContent = `Last Stock Update: ${appStock.lastUpdatedIST}`;

  document.getElementById('m1-validity-pill').textContent = l.validityDate;
  document.getElementById('m2-pharm-sub').textContent = `${p.uppcRegNumber} • ${p.dutyHours}`;
  document.getElementById('m3-stock-val').textContent = `Updated Weekly • ${meds.length} Medicines Listed`;
  document.getElementById('m3-stock-sub').textContent = `Reconciled: ${appStock.lastUpdatedIST}`;

  document.getElementById('lic-legal-firm').textContent = s.legalFirmName;
  document.getElementById('lic-proprietor').textContent = s.proprietorName;
  document.getElementById('lic-form20').textContent = `${l.form20} / Form 20 (Retail Allopathic)`;
  document.getElementById('lic-form21').textContent = `${l.form21} / Form 21 (Retail Specified Schedule C/C1)`;
  const optWrap = document.getElementById('lic-optional-wrap');
  if (l.form20B || l.form21B) {
    optWrap.hidden = false;
    document.getElementById('lic-form20b21b').textContent = `Form 20B: ${l.form20B || '—'}  |  Form 21B: ${l.form21B || '—'}`;
  } else {
    optWrap.hidden = true;
  }
  document.getElementById('lic-validity').textContent = `Issued: ${l.issueDate} | Valid upto: ${l.validityDate}`;
  document.getElementById('lic-authority').textContent = l.licensingAuthority;
  document.getElementById('lic-address').textContent = s.premisesAddress;
  document.getElementById('lic-maps-btn').href = s.googleMapsUrl || '#';

  document.getElementById('modal-firm').textContent = s.legalFirmName;
  document.getElementById('modal-prop').textContent = s.proprietorName;
  document.getElementById('modal-f20').textContent = l.form20;
  document.getElementById('modal-f21').textContent = l.form21;
  document.getElementById('modal-pharm').textContent = `${p.name} (${p.uppcRegNumber})`;

  if (p.photoUrl) document.getElementById('pharm-photo').src = p.photoUrl;
  document.getElementById('pharm-name').textContent = p.name;
  document.getElementById('pharm-role').textContent = p.roleTitle || 'Chief Dispensing & Supervising Pharmacist';
  document.getElementById('pharm-reg').textContent = `${p.uppcRegNumber} (Uttar Pradesh Pharmacy Council)`;
  document.getElementById('pharm-qual').textContent = p.qualification;
  document.getElementById('pharm-valid').textContent = p.validityStatus;
  document.getElementById('pharm-hours').textContent = p.dutyHours;

  document.getElementById('dir-last-verified').textContent =
    `Last Stock Verification: ${appStock.lastUpdatedIST}${appStock.nextUpdateDue ? ' • Next Update Due by: ' + appStock.nextUpdateDue : ''}`;
  const cleanPhone = (s.phone || '').replace(/[^+\d]/g, '');
  const callBtn = document.getElementById('ask-med-call-btn');
  if (callBtn && cleanPhone) callBtn.href = `tel:${cleanPhone}`;

  document.getElementById('poster-store-name').textContent = s.tradeName;
  document.getElementById('poster-store-addr').textContent = s.premisesAddress;
  document.getElementById('poster-f20').textContent = `${l.form20}`;
  document.getElementById('poster-pharm-reg').textContent = p.uppcRegNumber;
  document.getElementById('poster-url').textContent = window.location.href;

  document.getElementById('contact-address').textContent = s.premisesAddress;
  document.getElementById('contact-timings').textContent = s.timings;
  document.getElementById('contact-phone').textContent = s.phone;
  document.getElementById('contact-maps-btn').href = s.googleMapsUrl || '#';

  renderPublicCategoryChips();
  renderPublicDocuments();
  renderMedicines();
}

function renderPublicCategoryChips() {
  const wrap = document.getElementById('public-category-chips');
  if (!wrap || typeof MEDICINE_CATEGORIES === 'undefined') return;
  const chips = [
    `<button type="button" onclick="setCategory('All')" data-cat="All" class="cat-chip px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-all border ${currentCategory === 'All' ? 'bg-primary text-on-primary border-primary' : 'bg-surface-subtle text-on-surface-muted border-outline-subtle'}">All Medicines</button>`,
    ...MEDICINE_CATEGORIES.map(c => {
      const isMatch = currentCategory === c.key;
      return `<button type="button" onclick="setCategory('${c.key}')" data-cat="${c.key}" class="cat-chip px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-all border ${isMatch ? 'bg-primary text-on-primary border-primary' : 'bg-surface-subtle text-on-surface-muted border-outline-subtle'}">${c.label}</button>`;
    })
  ];
  wrap.innerHTML = chips.join('');
}

const cascadeState = {
  licences: { index: 0, timer: null, docs: [] },
  pharmacist: { index: 0, timer: null, docs: [] }
};

function renderDocumentCascade(sectionKey) {
  const isLic = sectionKey === 'licences';
  const container = document.getElementById(isLic ? 'lic-documents-cascade' : 'pharm-documents-cascade');
  const counterEl = document.getElementById(isLic ? 'lic-cascade-counter' : 'pharm-cascade-counter');
  if (!container) return;

  const docs = appDocs.filter(d => d.section === sectionKey);
  const st = cascadeState[sectionKey];
  st.docs = docs;

  if (st.timer) {
    clearInterval(st.timer);
    st.timer = null;
  }

  if (docs.length === 0) {
    if (counterEl) counterEl.textContent = '0 / 0';
    container.innerHTML = `
      <div class="flex-1 bg-surface-subtle border-2 border-dashed border-outline rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-2 min-h-[260px]">
        <span class="material-symbols-outlined text-4xl text-on-surface-muted">folder_off</span>
        <p class="font-headline text-sm font-bold text-on-surface">No Documents Uploaded Yet</p>
        <p class="font-body text-xs text-on-surface-muted">Upload verified documents from the Admin Portal to display them in this rotating viewer.</p>
      </div>`;
    return;
  }

  if (st.index >= docs.length) st.index = 0;
  if (st.index < 0) st.index = docs.length - 1;

  const doc = docs[st.index];
  const globalIdx = appDocs.indexOf(doc);
  if (counterEl) counterEl.textContent = `${st.index + 1} / ${docs.length}`;

  const docSrc = doc.fileUrl || doc.fileData || '';
  const isPdf = (doc.mimeType === 'application/pdf') ||
    (doc.fileData && doc.fileData.startsWith('data:application/pdf')) ||
    ((doc.fileName || '').toLowerCase().endsWith('.pdf'));

  let previewHtml = '';
  if (docSrc && isPdf) {
    previewHtml = `
      <div class="w-full h-52 bg-surface-mint flex flex-col items-center justify-center gap-2 text-primary p-4">
        <span class="material-symbols-outlined text-5xl">picture_as_pdf</span>
        <span class="font-headline text-xs font-bold uppercase tracking-wider">PDF Compliance Document</span>
        <span class="font-body text-[11px] text-on-surface-muted truncate max-w-full">${doc.fileName || doc.title}</span>
      </div>`;
  } else if (docSrc) {
    previewHtml = `<img src="${docSrc}" alt="${doc.title}" class="w-full h-52 object-cover bg-white" />`;
  } else {
    previewHtml = `
      <div class="w-full h-52 bg-surface-subtle flex items-center justify-center text-on-surface-muted text-xs">
        Preview available on click
      </div>`;
  }

  const stackBehind = docs.length > 1
    ? `<div aria-hidden="true" class="absolute inset-x-4 top-0 h-6 rounded-t-2xl bg-primary-container border border-brand-teal/40"></div>
       <div aria-hidden="true" class="absolute inset-x-2 top-1.5 h-6 rounded-t-2xl bg-surface-mint border border-caduceus-green/50"></div>`
    : '';

  container.innerHTML = `
    <div class="relative ${docs.length > 1 ? 'pt-3.5' : ''}">
      ${stackBehind}
      <div onclick="openDocModal(${globalIdx})" role="button" tabindex="0" class="relative z-10 bg-surface border-2 border-brand-teal rounded-2xl overflow-hidden shadow-md cursor-pointer hover:shadow-xl transition-all group pop-in">
        <div class="relative border-b border-outline-subtle">
          ${previewHtml}
          <span class="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary/75 text-white text-[11px] font-semibold backdrop-blur-sm group-hover:bg-primary transition-colors">
            <span class="material-symbols-outlined text-sm">zoom_in</span>
            <span>Open Viewer</span>
          </span>
        </div>
        <div class="p-4 flex flex-col gap-1.5 bg-surface">
          <div class="font-headline text-base font-bold text-on-surface truncate">${doc.title}</div>
          <div class="font-body text-xs text-on-surface-muted tabular-nums">Valid till: ${doc.validity || 'Active'}</div>
          <div class="pt-1 flex flex-wrap items-center gap-1.5">
            <span class="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container border border-brand-teal/30 text-[11px] font-semibold">${doc.docType}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-2.5 pt-1">
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="stepCascade('${sectionKey}', -1)" ${docs.length <= 1 ? 'disabled' : ''} class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-outline bg-surface text-xs font-semibold text-on-surface hover:bg-primary-container hover:text-primary disabled:opacity-40 transition-colors">
          <span class="material-symbols-outlined text-base">chevron_left</span>
          <span>Previous</span>
        </button>

        <div class="flex items-center gap-1.5 overflow-x-auto px-1">
          ${docs.map((d, i) => `
            <button type="button" onclick="goCascade('${sectionKey}', ${i})" title="${d.docType}: ${d.title}" class="h-2 rounded-full transition-all ${i === st.index ? 'w-6 bg-primary' : 'w-2 bg-outline hover:bg-brand-teal'}"></button>
          `).join('')}
        </div>

        <button type="button" onclick="stepCascade('${sectionKey}', 1)" ${docs.length <= 1 ? 'disabled' : ''} class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-outline bg-surface text-xs font-semibold text-on-surface hover:bg-primary-container hover:text-primary disabled:opacity-40 transition-colors">
          <span>Next</span>
          <span class="material-symbols-outlined text-base">chevron_right</span>
        </button>
      </div>
    </div>`;

  if (docs.length > 1) {
    st.timer = setInterval(() => {
      st.index = (st.index + 1) % st.docs.length;
      renderDocumentCascade(sectionKey);
    }, 30000);
  }
}

function stepCascade(sectionKey, delta) {
  const st = cascadeState[sectionKey];
  if (!st || st.docs.length <= 1) return;
  st.index = (st.index + delta + st.docs.length) % st.docs.length;
  renderDocumentCascade(sectionKey);
}

function goCascade(sectionKey, idx) {
  const st = cascadeState[sectionKey];
  if (!st || !st.docs.length) return;
  st.index = Math.max(0, Math.min(idx, st.docs.length - 1));
  renderDocumentCascade(sectionKey);
}

function renderPublicDocuments() {
  renderDocumentCascade('licences');
  renderDocumentCascade('pharmacist');
}

function openDocModal(idx) {
  const doc = appDocs[idx];
  if (!doc) return;
  document.getElementById('doc-modal-type').textContent = doc.docType;
  document.getElementById('doc-modal-title').textContent = doc.title;
  document.getElementById('doc-modal-validity').textContent = `Validity: ${doc.validity || 'Active'} • Uploaded: ${doc.uploadedAt || ''}`;
  const body = document.getElementById('doc-modal-body');

  const docSrc = doc.fileUrl || doc.fileData || '';
  const isPdf = (doc.mimeType === 'application/pdf') ||
    (doc.fileData && doc.fileData.startsWith('data:application/pdf')) ||
    ((doc.fileName || '').toLowerCase().endsWith('.pdf'));

  if (docSrc && isPdf) {
    body.innerHTML = `<iframe src="${docSrc}" class="w-full h-[65vh] rounded-lg border-0"></iframe>`;
  } else if (docSrc) {
    body.innerHTML = `<img src="${docSrc}" alt="${doc.title}" class="max-h-[65vh] w-auto rounded-lg object-contain" />`;
  } else {
    body.innerHTML = `<p class="text-body-md text-on-surface-muted">Preview unavailable.</p>`;
  }
  document.getElementById('doc-preview-modal').hidden = false;
}

function closeDocModal() {
  document.getElementById('doc-preview-modal').hidden = true;
}

function renderPosterQr() {
  const qrEl = document.getElementById('poster-qr-code');
  if (!qrEl) return;
  qrEl.innerHTML = '';
  if (typeof QRCode !== 'undefined') {
    new QRCode(qrEl, {
      text: window.location.href,
      width: 172,
      height: 172,
      colorDark: '#0F172A',
      colorLight: '#FFFFFF',
      correctLevel: QRCode.CorrectLevel.H
    });
  }
}

function toggleSideDrawer(open) {
  const drawer = document.getElementById('mobile-side-drawer');
  const backdrop = document.getElementById('mobile-drawer-backdrop');
  if (!drawer || !backdrop) return;
  if (open) {
    backdrop.hidden = false;
    drawer.classList.add('open');
  } else {
    drawer.classList.remove('open');
    backdrop.hidden = true;
  }
}

function switchTab(tabId) {
  const panels = ['home', 'licences', 'pharmacist', 'directory', 'poster', 'contact'];
  panels.forEach(p => {
    const panelEl = document.getElementById('panel-' + p);
    const btnEl = document.getElementById('nav-tab-' + p);
    if (p === tabId) {
      panelEl.hidden = false;
      panelEl.classList.remove('pop-in');
      void panelEl.offsetWidth;
      panelEl.classList.add('pop-in');
      btnEl.setAttribute('aria-selected', 'true');
      btnEl.classList.remove('text-on-surface-muted', 'hover:bg-surface-subtle', 'hover:text-on-surface');
      btnEl.classList.add('bg-primary', 'text-on-primary');
    } else {
      panelEl.hidden = true;
      btnEl.setAttribute('aria-selected', 'false');
      btnEl.classList.remove('bg-primary', 'text-on-primary');
      btnEl.classList.add('text-on-surface-muted', 'hover:bg-surface-subtle', 'hover:text-on-surface');
    }
  });

  document.querySelectorAll('.drawer-tab-btn').forEach(btn => {
    const isMatch = btn.getAttribute('data-drawer-tab') === tabId;
    btn.classList.toggle('bg-primary', isMatch);
    btn.classList.toggle('text-on-primary', isMatch);
    btn.classList.toggle('text-on-surface-muted', !isMatch);
  });

  toggleSideDrawer(false);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('.cat-chip').forEach(chip => {
    const isMatch = chip.getAttribute('data-cat') === cat;
    if (isMatch) {
      chip.classList.remove('bg-surface-subtle', 'text-on-surface-muted', 'border-outline-subtle');
      chip.classList.add('bg-primary', 'text-on-primary', 'border-primary');
    } else {
      chip.classList.remove('bg-primary', 'text-on-primary', 'border-primary');
      chip.classList.add('bg-surface-subtle', 'text-on-surface-muted', 'border-outline-subtle');
    }
  });
  renderMedicines();
}

function filterMedicines() {
  renderMedicines();
  renderSearchDropdown();
}

function setupSearchDropdown() {
  const input = document.getElementById('medicine-search');
  const dropdown = document.getElementById('search-dropdown');
  input.addEventListener('focus', () => {
    if (input.value.trim()) renderSearchDropdown();
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#search-box-wrap')) {
      dropdown.hidden = true;
    }
  });
}

function renderSearchDropdown() {
  const input = document.getElementById('medicine-search');
  const dropdown = document.getElementById('search-dropdown');
  const q = (input.value || '').toLowerCase().trim();
  if (!q) {
    dropdown.hidden = true;
    dropdown.innerHTML = '';
    return;
  }

  const matches = (appStock.medicines || []).filter(m =>
    (m.brandName || m.name || '').toLowerCase().includes(q) ||
    (m.genericName || '').toLowerCase().includes(q) ||
    (m.category || '').toLowerCase().includes(q)
  ).slice(0, 7);

  if (matches.length === 0) {
    dropdown.innerHTML = `<div class="p-gutter-md text-body-md text-on-surface-muted">No matching medicines found. Use the call button below to ask our pharmacist.</div>`;
    dropdown.hidden = false;
    return;
  }

  dropdown.innerHTML = '';
  matches.forEach(m => {
    const iconHtml = typeof getMedicineIconHtml === 'function' ? getMedicineIconHtml(m) : '';
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'w-full text-left px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md hover:bg-surface-mint transition-colors';
    const typeBadge = typeof getMedicineTypeBadgeHtml === 'function' ? getMedicineTypeBadgeHtml(m) : '';
    item.innerHTML = `
      <div class="flex items-center gap-gutter-sm min-w-0">
        ${iconHtml}
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-body text-title-md text-on-surface">${m.brandName || m.name}</span>
            ${typeBadge}
          </div>
          <div class="font-body text-body-sm text-on-surface-muted">${m.genericName || ''} • ${m.packSize || ''}</div>
        </div>
      </div>
      ${getStatusBadge(m.status)}
    `;
    item.addEventListener('click', () => {
      input.value = m.brandName || m.name;
      dropdown.hidden = true;
      renderMedicines();
    });
    dropdown.appendChild(item);
  });
  dropdown.hidden = false;
}

function getStatusBadge(status) {
  const base = 'inline-flex items-center justify-center whitespace-nowrap px-3 py-1 rounded-full font-label text-label-sm shrink-0 min-w-[92px] text-center';
  if (status === 'In Stock') {
    return `<span class="${base} bg-success-container text-on-success-container border border-caduceus-green">In Stock</span>`;
  }
  if (status === 'Low Stock') {
    return `<span class="${base} bg-warning-container text-on-warning-container border border-brand-amber">Low Stock</span>`;
  }
  if (status === 'Out of Stock') {
    return `<span class="${base} bg-error-container text-on-error-container border border-error">Out of Stock</span>`;
  }
  return `<span class="${base} bg-surface-subtle text-inactive border border-outline-subtle">Inactive</span>`;
}

function renderMedicines() {
  const meds = appStock.medicines || [];
  const q = (document.getElementById('medicine-search').value || '').toLowerCase().trim();
  const thead = document.getElementById('medicine-table-head');

  thead.innerHTML = `
    <tr>
      <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Brand Name &amp; Type</th>
      <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Generic Salt / Composition</th>
      <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Category</th>
      <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Pack / MRP</th>
      <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md text-center">Stock Status</th>
    </tr>`;

  const filtered = meds.filter(m => {
    const normalizedCat = typeof normalizeCategoryKey === 'function' ? normalizeCategoryKey(m.category, m) : m.category;
    const catOk = currentCategory === 'All' || normalizedCat === currentCategory;
    const brand = (m.brandName || m.name || '').toLowerCase();
    const salt = (m.genericName || '').toLowerCase();
    const cat = `${m.category || ''} ${normalizedCat}`.toLowerCase();
    const mfg = (m.manufacturer || '').toLowerCase();
    const typeLabel = typeof getMedicineTypeLabel === 'function' ? getMedicineTypeLabel(m).toLowerCase() : '';
    const searchOk = !q || brand.includes(q) || salt.includes(q) || cat.includes(q) || mfg.includes(q) || typeLabel.includes(q);
    return catOk && searchOk;
  });

  const tbody = document.getElementById('medicine-table-body');
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="px-gutter-md py-gutter-xl text-center text-on-surface-muted font-body text-body-md">No matching medicines found in this category.</td></tr>`;
  } else {
    tbody.innerHTML = filtered.map(m => {
      const iconHtml = typeof getMedicineIconHtml === 'function' ? getMedicineIconHtml(m) : '';
      const brand = m.brandName || m.name;
      const typeBadge = typeof getMedicineTypeBadgeHtml === 'function' ? getMedicineTypeBadgeHtml(m) : '';
      const normalizedLabel = typeof normalizeCategoryKey === 'function' ? normalizeCategoryKey(m.category, m) : m.category;

      return `
        <tr class="hover:bg-surface-mint transition-colors">
          <td class="px-gutter-md py-gutter-md">
            <div class="flex items-center gap-gutter-sm">
              ${iconHtml}
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="font-body text-title-md text-on-surface font-semibold">${brand}</span>
                ${typeBadge}
              </div>
            </div>
          </td>
          <td class="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-muted">${m.genericName || '—'}</td>
          <td class="px-gutter-md py-gutter-md"><span class="inline-flex items-center whitespace-nowrap px-gutter-sm py-gutter-xs rounded-full bg-surface-subtle border border-outline-subtle font-label text-label-sm text-on-surface-muted">${normalizedLabel}</span></td>
          <td class="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface tabular-nums whitespace-nowrap">${m.packSize || ''} • ₹${Number(m.mrp || 0).toFixed(0)}</td>
          <td class="px-gutter-md py-gutter-md text-center">${getStatusBadge(m.status)}</td>
        </tr>`;
    }).join('');
  }

  document.getElementById('stock-count-label').textContent = `Showing ${filtered.length} of ${meds.length} verified store ledger entries`;
}

function openLicenceModal() {
  document.getElementById('licence-modal').hidden = false;
}

function closeLicenceModal() {
  document.getElementById('licence-modal').hidden = true;
}

document.addEventListener('DOMContentLoaded', initPortal);
