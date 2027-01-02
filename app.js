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
  document.getElementById('viewer-lic-nos').textContent = `${l.form20} & ${l.form21}`;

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

function renderPublicDocuments() {
  const licContainer = document.getElementById('lic-documents-list');
  const pharmContainer = document.getElementById('pharm-documents-list');

  const licDocs = appDocs.filter(d => d.section === 'licences');
  const pharmDocs = appDocs.filter(d => d.section === 'pharmacist');

  const renderList = (docs, emptyText) => {
    if (docs.length === 0) {
      return `<div class="col-span-full bg-surface-subtle border border-outline-subtle rounded-xl p-gutter-md text-center text-body-sm text-on-surface-muted">${emptyText}</div>`;
    }
    return docs.map((d) => {
      const globalIdx = appDocs.indexOf(d);
      return `
        <div class="bg-surface border border-outline-subtle rounded-xl p-gutter-md flex items-center justify-between gap-3 shadow-sm">
          <div class="min-w-0">
            <span class="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold">${d.docType}</span>
            <div class="font-headline text-title-md text-on-surface truncate mt-1">${d.title}</div>
            <div class="font-body text-body-sm text-on-surface-muted tabular-nums">Valid till: ${d.validity || 'Active'}</div>
          </div>
          <button type="button" onclick="openDocModal(${globalIdx})" class="shrink-0 inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-brand-teal">
            <span class="material-symbols-outlined text-base">visibility</span>
            <span>View</span>
          </button>
        </div>`;
    }).join('');
  };

  if (licContainer) licContainer.innerHTML = renderList(licDocs, 'No uploaded licence documents yet. Upload via Admin Portal → Documents & Certificates.');
  if (pharmContainer) pharmContainer.innerHTML = renderList(pharmDocs, 'No uploaded pharmacist documents yet. Upload via Admin Portal → Documents & Certificates.');
}

function openDocModal(idx) {
  const doc = appDocs[idx];
  if (!doc) return;
  document.getElementById('doc-modal-type').textContent = doc.docType;
  document.getElementById('doc-modal-title').textContent = doc.title;
  document.getElementById('doc-modal-validity').textContent = `Validity: ${doc.validity || 'Active'} • Uploaded: ${doc.uploadedAt || ''}`;
  const body = document.getElementById('doc-modal-body');

  if (doc.fileData && doc.fileData.startsWith('data:application/pdf')) {
    body.innerHTML = `<iframe src="${doc.fileData}" class="w-full h-[65vh] rounded-lg border-0"></iframe>`;
  } else if (doc.fileData) {
    body.innerHTML = `<img src="${doc.fileData}" alt="${doc.title}" class="max-h-[65vh] w-auto rounded-lg object-contain" />`;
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
    item.innerHTML = `
      <div class="flex items-center gap-gutter-sm">
        ${iconHtml}
        <div>
          <div class="font-body text-title-md text-on-surface">${m.brandName || m.name}</div>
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
  const isHospital = Boolean(appConfig && appConfig.hospitalPharmacyMode);
  const thead = document.getElementById('medicine-table-head');

  if (isHospital) {
    thead.innerHTML = `
      <tr>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Type</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Brand Name</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Generic Salt</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Manufacturer</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">PTR</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">PTC</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">MRP</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md text-center">Stock Status</th>
      </tr>`;
  } else {
    thead.innerHTML = `
      <tr>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Type</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Brand Name</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Generic Salt / Composition</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Category</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Pack / MRP</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md text-center">Stock Status</th>
      </tr>`;
  }

  const filtered = meds.filter(m => {
    const normalizedCat = typeof normalizeCategoryKey === 'function' ? normalizeCategoryKey(m.category, m) : m.category;
    const catOk = currentCategory === 'All' || normalizedCat === currentCategory;
    const brand = (m.brandName || m.name || '').toLowerCase();
    const salt = (m.genericName || '').toLowerCase();
    const cat = `${m.category || ''} ${normalizedCat}`.toLowerCase();
    const mfg = (m.manufacturer || '').toLowerCase();
    const searchOk = !q || brand.includes(q) || salt.includes(q) || cat.includes(q) || mfg.includes(q);
    return catOk && searchOk;
  });

  const tbody = document.getElementById('medicine-table-body');
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${isHospital ? 8 : 6}" class="px-gutter-md py-gutter-xl text-center text-on-surface-muted font-body text-body-md">No matching medicines found in this category.</td></tr>`;
  } else {
    tbody.innerHTML = filtered.map(m => {
      const iconHtml = typeof getMedicineIconHtml === 'function' ? getMedicineIconHtml(m) : '';
      const brand = m.brandName || m.name;
      const rxBadge = `<span class="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-DEFAULT ${m.rx ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-subtle text-on-surface-muted'}">${m.rx ? 'Rx' : 'OTC'}</span>`;

      if (isHospital) {
        return `
          <tr class="hover:bg-surface-mint transition-colors">
            <td class="px-gutter-md py-gutter-md">${rxBadge}</td>
            <td class="px-gutter-md py-gutter-md"><div class="flex items-center gap-gutter-sm">${iconHtml}<div><span class="font-body text-title-md text-on-surface">${brand}</span><div class="font-body text-body-sm text-on-surface-muted">${m.packSize || ''}</div></div></div></td>
            <td class="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-muted">${m.genericName || '—'}</td>
            <td class="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-muted">${m.manufacturer || '—'}</td>
            <td class="px-gutter-md py-gutter-md font-body text-body-sm tabular-nums">₹${Number(m.ptr || 0).toFixed(2)}</td>
            <td class="px-gutter-md py-gutter-md font-body text-body-sm tabular-nums">₹${Number(m.ptc || 0).toFixed(2)}</td>
            <td class="px-gutter-md py-gutter-md font-body text-title-md tabular-nums">₹${Number(m.mrp || 0).toFixed(2)}</td>
            <td class="px-gutter-md py-gutter-md text-center">${getStatusBadge(m.status)}</td>
          </tr>`;
      }

      return `
        <tr class="hover:bg-surface-mint transition-colors">
          <td class="px-gutter-md py-gutter-md">${rxBadge}</td>
          <td class="px-gutter-md py-gutter-md"><div class="flex items-center gap-gutter-sm">${iconHtml}<span class="font-body text-title-md text-on-surface">${brand}</span></div></td>
          <td class="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-muted">${m.genericName || '—'}</td>
          <td class="px-gutter-md py-gutter-md"><span class="inline-flex items-center whitespace-nowrap px-gutter-sm py-gutter-xs rounded-full bg-surface-subtle border border-outline-subtle font-label text-label-sm text-on-surface-muted">${m.category}</span></td>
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
