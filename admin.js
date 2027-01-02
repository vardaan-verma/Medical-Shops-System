let adminConfig = null;
let adminStock = null;
let adminDocs = [];
let salesLog = [];
let consCategory = 'All';

const addStockDrafts = new Map();
const consumptionCounts = new Map();

const CATEGORY_THEMES = {
  'Tablets & Capsules': {
    bg: 'bg-primary-container', border: 'border-brand-teal', text: 'text-on-primary-container', iconColor: 'text-primary',
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="w-24 h-24"><rect x="14" y="24" width="36" height="16" rx="8" transform="rotate(-35 32 32)"/><line x1="27" y1="25" x2="37" y2="39"/></svg>`
  },
  'Syrups & Liquids': {
    bg: 'bg-secondary-container', border: 'border-brand-blue-teal', text: 'text-on-secondary-container', iconColor: 'text-secondary',
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="w-24 h-24"><path d="M25 10h14v7H25z"/><path d="M23 17h18l4 8v25a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4V25l4-8z"/><path d="M32 32c-3 4-5 6.5-5 9a5 5 0 0 0 10 0c0-2.5-2-5-5-9z"/></svg>`
  },
  'Injections & Vials': {
    bg: 'bg-error-container', border: 'border-error', text: 'text-on-error-container', iconColor: 'text-error',
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="w-24 h-24"><path d="M44 12l8 8"/><path d="M48 16l-6 6"/><path d="M36 16l12 12"/><path d="M39 19L19 39l6 6 20-20"/><path d="M19 39l-7 13 13-7"/></svg>`
  },
  'Ointments & Creams': {
    bg: 'bg-warning-container', border: 'border-brand-amber', text: 'text-on-warning-container', iconColor: 'text-warning',
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="w-24 h-24"><path d="M26 10h12v6H26z"/><path d="M21 16h22l-3 34H24l-3-34z"/><line x1="19" y1="54" x2="45" y2="54"/><line x1="32" y1="28" x2="32" y2="40"/><line x1="26" y1="34" x2="38" y2="34"/></svg>`
  },
  'Cardiac / Diabetic': {
    bg: 'bg-success-container', border: 'border-caduceus-green', text: 'text-on-success-container', iconColor: 'text-success',
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="w-24 h-24"><path d="M32 52S12 39 12 24a11 11 0 0 1 20-6 11 11 0 0 1 20 6c0 15-20 28-20 28z"/><polyline points="20 30 27 30 30 24 34 36 37 30 44 30"/></svg>`
  },
  'Pediatric': {
    bg: 'bg-surface-mint', border: 'border-caduceus-green', text: 'text-on-primary-container', iconColor: 'text-brand-teal',
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="w-24 h-24"><circle cx="32" cy="32" r="18"/><line x1="32" y1="22" x2="32" y2="42"/><line x1="22" y1="32" x2="42" y2="32"/></svg>`
  }
};

const ADMIN_USER = 'admin_1';
const ADMIN_PASS = '7017';

function checkAdminAuth() {
  const isAuthed = sessionStorage.getItem('fsda_admin_auth') === '1';
  const loginScreen = document.getElementById('admin-login-screen');
  const appShell = document.getElementById('admin-app-shell');
  if (isAuthed) {
    loginScreen.hidden = true;
    appShell.hidden = false;
    loadAdminData();
  } else {
    loginScreen.hidden = false;
    appShell.hidden = true;
  }
}

function adminLogout() {
  sessionStorage.removeItem('fsda_admin_auth');
  location.reload();
}

async function initAdmin() {
  document.getElementById('adminLoginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const uid = (document.getElementById('loginUserId').value || '').trim();
    const pwd = document.getElementById('loginPassword').value || '';
    const errEl = document.getElementById('loginErrorMsg');
    if (uid === ADMIN_USER && pwd === ADMIN_PASS) {
      errEl.hidden = true;
      sessionStorage.setItem('fsda_admin_auth', '1');
      checkAdminAuth();
    } else {
      errEl.hidden = false;
    }
  });
  checkAdminAuth();
}

let pendingMargAnalysis = null;

function getApiBase() {
  const fromStore = localStorage.getItem('fsda_api_base');
  const fromCfg = adminConfig && adminConfig.apiBaseUrl;
  return (fromStore !== null ? fromStore : (fromCfg || '')).trim().replace(/\/+$/, '');
}

async function loadAdminData() {
  try {
    const cfgRes = await fetch('config.json', { cache: 'no-store' });
    const staticConfig = await cfgRes.json();
    const apiBase = (localStorage.getItem('fsda_api_base') || staticConfig.apiBaseUrl || '').trim().replace(/\/+$/, '');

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
        console.warn('Backend unreachable, using static JSON fallback:', apiErr);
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

    const localConfig = JSON.parse(localStorage.getItem('fsda_demo_config') || 'null');
    const localStock = JSON.parse(localStorage.getItem('fsda_demo_stock') || 'null');
    const localDocs = JSON.parse(localStorage.getItem('fsda_demo_docs') || 'null');

    adminConfig = (localConfig && (localConfig.savedAt || 0) > (serverConfig.savedAt || 0)) ? localConfig : serverConfig;
    adminStock = (localStock && (localStock.savedAt || 0) > (serverStock.savedAt || 0)) ? localStock : serverStock;
    const docsPayload = (localDocs && (localDocs.savedAt || 0) > (serverDocs.savedAt || 0)) ? localDocs : serverDocs;
    adminDocs = docsPayload.documents || [];
    salesLog = JSON.parse(localStorage.getItem('fsda_demo_sales')) || [];

    (adminStock.medicines || []).forEach((m, i) => {
      if (!m.id) m.id = `m${i + 1}`;
    });

    populateAll();
  } catch (err) {
    console.error('Failed to load admin data:', err);
  }
}

function populateAll() {
  document.getElementById('adminLastUpdated').textContent = adminStock.lastUpdatedIST;
  const apiEl = document.getElementById('editApiBaseUrl');
  if (apiEl) apiEl.value = getApiBase();
  document.getElementById('hospitalModeToggle').checked = Boolean(adminConfig.hospitalPharmacyMode);
  document.getElementById('editTradeName').value = adminConfig.store.tradeName || '';
  document.getElementById('editLegalName').value = adminConfig.store.legalFirmName || '';
  document.getElementById('editForm20').value = adminConfig.licences.form20 || '';
  document.getElementById('editForm21').value = adminConfig.licences.form21 || '';
  document.getElementById('editPharmName').value = adminConfig.pharmacist.name || '';
  document.getElementById('editPharmReg').value = adminConfig.pharmacist.uppcRegNumber || '';
  document.getElementById('editPharmHours').value = adminConfig.pharmacist.dutyHours || '';
  document.getElementById('editPhone').value = adminConfig.store.phone || '';

  renderKPIs();
  renderAddStockTab();
  renderConsumptionCatalog();
  renderConsumptionTally();
  renderSalesLog();
  renderAdminStockTable();
  renderAdminDocsList();
}

function toggleAdminDrawer(open) {
  const drawer = document.getElementById('admin-side-drawer');
  const backdrop = document.getElementById('admin-drawer-backdrop');
  if (!drawer || !backdrop) return;
  if (open) {
    backdrop.hidden = false;
    drawer.classList.add('open');
  } else {
    drawer.classList.remove('open');
    backdrop.hidden = true;
  }
}

function switchAdminTab(tabName, btn) {
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.remove('bg-primary', 'text-on-primary');
    b.classList.add('text-on-surface-muted', 'hover:bg-surface-subtle');
  });
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  if (btn) {
    btn.classList.remove('text-on-surface-muted', 'hover:bg-surface-subtle');
    btn.classList.add('bg-primary', 'text-on-primary');
  }
  document.getElementById(`tab-${tabName}`).classList.add('active');
  toggleAdminDrawer(false);
}

function switchStockSubtab(tab) {
  const isAdd = tab === 'add';
  document.getElementById('subpanel-add-stock').hidden = !isAdd;
  document.getElementById('subpanel-consumption').hidden = isAdd;

  const track = document.getElementById('stock-slider-track');
  if (track) track.setAttribute('data-active', isAdd ? 'add' : 'consumption');

  const addBtn = document.getElementById('subtab-add-stock');
  const consBtn = document.getElementById('subtab-consumption');
  addBtn.setAttribute('aria-selected', String(isAdd));
  consBtn.setAttribute('aria-selected', String(!isAdd));

  if (isAdd) {
    addBtn.classList.add('text-on-primary');
    addBtn.classList.remove('text-on-surface-muted');
    consBtn.classList.remove('text-on-primary');
    consBtn.classList.add('text-on-surface-muted');
  } else {
    consBtn.classList.add('text-on-primary');
    consBtn.classList.remove('text-on-surface-muted');
    addBtn.classList.remove('text-on-primary');
    addBtn.classList.add('text-on-surface-muted');
  }
}

function getISTTimestamp() {
  const now = new Date();
  const formatted = now.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true
  });
  return `${formatted} IST`;
}

function computeStatus(qty) {
  if (qty <= 0) return 'Out of Stock';
  if (qty <= 5) return 'Low Stock';
  return 'In Stock';
}

function isNearExpiry(expiryStr) {
  if (!expiryStr) return false;
  const [y, m] = expiryStr.split('-').map(Number);
  if (!y || !m) return false;
  const expDate = new Date(y, m - 1, 28);
  const diffDays = (expDate - new Date()) / (1000 * 60 * 60 * 24);
  return diffDays <= 90;
}

function saveStockState() {
  adminStock.lastUpdatedIST = getISTTimestamp();
  adminStock.savedAt = Date.now();
  localStorage.setItem('fsda_demo_stock', JSON.stringify(adminStock));
  const apiBase = getApiBase();
  fetch(`${apiBase}/api/save-stock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(adminStock)
  }).catch(() => {});
  document.getElementById('adminLastUpdated').textContent = adminStock.lastUpdatedIST;
  populateAll();
}

function saveDocsState() {
  const payload = { savedAt: Date.now(), documents: adminDocs };
  localStorage.setItem('fsda_demo_docs', JSON.stringify(payload));
  const apiBase = getApiBase();
  fetch(`${apiBase}/api/save-documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }).catch(() => {});
  renderAdminDocsList();
}

function renderKPIs() {
  const meds = adminStock.medicines || [];
  const lowOut = meds.filter(m => m.status === 'Low Stock' || m.status === 'Out of Stock').length;
  const nearExp = meds.filter(m => isNearExpiry(m.expiryDate)).length;
  const totalSales = salesLog.reduce((sum, s) => sum + s.total, 0);

  document.getElementById('kpiTotal').textContent = meds.length;
  document.getElementById('kpiLowOut').textContent = lowOut;
  document.getElementById('kpiExpiry').textContent = nearExp;
  document.getElementById('kpiSales').textContent = `₹${totalSales.toFixed(2)}`;
}

// =====================================================================
// UPDATE STOCK (Search Existing + Set Total Present Qty + New Medicine)
// =====================================================================
function toggleAddStockSelection(id) {
  const feedbackEl = document.getElementById('add-stock-feedback');
  if (feedbackEl) feedbackEl.hidden = true;

  if (addStockDrafts.has(id)) {
    addStockDrafts.delete(id);
  } else {
    const med = (adminStock.medicines || []).find(m => m.id === id);
    if (!med) return;
    addStockDrafts.set(id, {
      isNew: false,
      batchNo: med.batchNo || `BTH-2026-${med.id.toUpperCase()}`,
      mfgDate: med.mfgDate || '2026-10',
      expDate: med.expiryDate || '2028-10',
      price: med.mrp || 50,
      qty: Number(med.qty) || 0
    });
  }
  renderAddStockTab();
}

function addNewMedicineDraft(initialName) {
  const feedbackEl = document.getElementById('add-stock-feedback');
  if (feedbackEl) feedbackEl.hidden = true;

  const tempId = 'new_' + Date.now();
  const cleanName = (initialName || '').trim();
  addStockDrafts.set(tempId, {
    isNew: true,
    brandName: cleanName,
    genericName: '',
    category: 'Tablets & Capsules',
    rx: true,
    packSize: 'Strip of 10',
    manufacturer: '',
    batchNo: 'BTH-2026-NEW',
    mfgDate: '2026-12',
    expDate: '2028-11',
    price: 50,
    qty: 20
  });
  renderAddStockTab();
}

function updateAddStockField(id, field, value) {
  const draft = addStockDrafts.get(id);
  if (!draft) return;
  if (field === 'price' || field === 'qty') {
    draft[field] = Math.max(0, parseFloat(value) || 0);
  } else if (field === 'rx') {
    draft.rx = value === 'true';
  } else {
    draft[field] = value;
  }
}

function stepAddStockQty(id, delta) {
  const draft = addStockDrafts.get(id);
  if (!draft) return;
  const nextVal = Math.max(0, (Number(draft.qty) || 0) + delta);
  draft.qty = nextVal;
  const inputEl = document.getElementById(`qty-input-${id}`);
  if (inputEl) inputEl.value = nextVal;
}

function clearAddStockSelections() {
  addStockDrafts.clear();
  const feedbackEl = document.getElementById('add-stock-feedback');
  if (feedbackEl) feedbackEl.hidden = true;
  renderAddStockTab();
}

function renderAddStockSearchResults() {
  const input = document.getElementById('add-stock-search');
  const qRaw = (input.value || '').trim();
  const q = qRaw.toLowerCase();
  const meds = adminStock ? (adminStock.medicines || []) : [];

  const matches = meds.filter(m =>
    !q ||
    (m.brandName || m.name || '').toLowerCase().includes(q) ||
    (m.genericName || '').toLowerCase().includes(q) ||
    (m.category || '').toLowerCase().includes(q)
  ).slice(0, 7);

  const hasExactMatch = q && meds.some(m => (m.brandName || m.name || '').toLowerCase() === q);
  const container = document.getElementById('add-stock-search-results');

  let html = '';
  if (matches.length === 0) {
    html += `
      <div class="p-gutter-md bg-surface-subtle border border-outline-subtle rounded-xl text-center flex flex-col items-center gap-gutter-sm">
        <span class="font-body text-body-sm text-on-surface-muted">No existing medicine matching "<strong>${qRaw}</strong>".</span>
        <button type="button" onclick="addNewMedicineDraft('${qRaw.replace(/'/g, "\\'")}')" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-label-md font-label hover:bg-brand-teal">
          <span class="material-symbols-outlined text-title-md">add_circle</span>
          <span>Create New Medicine: "${qRaw}"</span>
        </button>
      </div>`;
  } else {
    html += matches.map(m => {
      const isSelected = addStockDrafts.has(m.id);
      const iconHtml = typeof getMedicineIconHtml === 'function' ? getMedicineIconHtml(m) : '';
      return `
        <button
          type="button"
          onclick="toggleAddStockSelection('${m.id}')"
          class="w-full text-left px-3 py-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 ${isSelected ? 'bg-primary-container border-brand-teal' : 'bg-surface-subtle border-outline-subtle hover:bg-surface'}"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            ${iconHtml}
            <div class="min-w-0">
              <div class="font-label text-label-md text-on-surface truncate">${m.brandName || m.name}</div>
              <div class="font-body text-body-sm text-on-surface-muted truncate">${m.genericName || ''}</div>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="font-label text-label-sm text-on-surface-muted tabular-nums">${m.qty ?? 0}</span>
            <span class="font-label text-label-sm px-2.5 py-0.5 rounded-full ${isSelected ? 'bg-primary text-on-primary' : 'bg-surface text-primary border border-outline'}">
              ${isSelected ? 'Selected' : '+ Select'}
            </span>
          </div>
        </button>`;
    }).join('');

    if (qRaw && !hasExactMatch) {
      html += `
        <button type="button" onclick="addNewMedicineDraft('${qRaw.replace(/'/g, "\\'")}')" class="mt-1 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border border-dashed border-brand-teal bg-surface-mint text-on-primary-container text-label-md font-label hover:bg-primary-container">
          <span class="material-symbols-outlined text-title-md">add_circle</span>
          <span>Create New Medicine "${qRaw}"</span>
        </button>`;
    }
  }
  container.innerHTML = html;
}

function renderAddStockForms() {
  const container = document.getElementById('add-stock-forms-container');
  const pillEl = document.getElementById('add-stock-selected-pill');
  const summaryEl = document.getElementById('add-stock-footer-summary');
  const submitBtn = document.getElementById('submit-add-stock-btn');

  const count = addStockDrafts.size;
  if (pillEl) pillEl.textContent = `${count} selected`;
  if (summaryEl) summaryEl.textContent = `${count} medicine${count === 1 ? '' : 's'} ready`;
  if (submitBtn) submitBtn.disabled = count === 0;

  if (count === 0) {
    container.innerHTML = `<div class="p-gutter-xl bg-surface-subtle border border-outline-subtle rounded-xl text-center text-on-surface-muted"><span class="font-body text-body-md">Select medicines from the left to edit total stock quantities, or click <strong>+ New Medicine</strong>.</span></div>`;
    return;
  }

  const cards = [];
  addStockDrafts.forEach((draft, id) => {
    if (draft.isNew) {
      cards.push(`
        <div class="bg-surface-mint border-2 border-brand-teal rounded-2xl p-gutter-md flex flex-col gap-gutter-md pop-in">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-caduceus-green/40 pb-2">
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-full bg-primary text-on-primary text-label-sm font-label">NEW MEDICINE</span>
              <span class="font-headline text-title-md text-on-surface">${draft.brandName || 'New Entry'}</span>
            </div>
            <button type="button" onclick="toggleAddStockSelection('${id}')" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-error hover:bg-error-container text-xs font-semibold">
              <span class="material-symbols-outlined text-base">close</span>Remove
            </button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            <div><label class="font-label text-label-sm text-on-surface-muted">Brand Name *</label><input type="text" value="${draft.brandName}" oninput="updateAddStockField('${id}', 'brandName', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm" /></div>
            <div><label class="font-label text-label-sm text-on-surface-muted">Generic Salt</label><input type="text" value="${draft.genericName}" oninput="updateAddStockField('${id}', 'genericName', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm" /></div>
            <div><label class="font-label text-label-sm text-on-surface-muted">Category</label>
              <select onchange="updateAddStockField('${id}', 'category', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm">
                ${['Tablets & Capsules','Syrups & Liquids','Injections & Vials','Ointments & Creams','Cardiac / Diabetic','Pediatric'].map(c => `<option value="${c}" ${draft.category === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            <div><label class="font-label text-label-sm text-on-surface-muted">Type</label>
              <select onchange="updateAddStockField('${id}', 'rx', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm">
                <option value="true" ${draft.rx ? 'selected' : ''}>Rx</option>
                <option value="false" ${!draft.rx ? 'selected' : ''}>OTC</option>
              </select>
            </div>
            <div><label class="font-label text-label-sm text-on-surface-muted">Pack Size</label><input type="text" value="${draft.packSize}" oninput="updateAddStockField('${id}', 'packSize', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm" /></div>
            <div><label class="font-label text-label-sm text-on-surface-muted">Batch No.</label><input type="text" value="${draft.batchNo}" oninput="updateAddStockField('${id}', 'batchNo', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm" /></div>
            <div><label class="font-label text-label-sm text-on-surface-muted">Mfg Date</label><input type="month" value="${draft.mfgDate}" oninput="updateAddStockField('${id}', 'mfgDate', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm" /></div>
            <div><label class="font-label text-label-sm text-on-surface-muted">Expiry Date</label><input type="month" value="${draft.expDate}" oninput="updateAddStockField('${id}', 'expDate', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm" /></div>
            <div><label class="font-label text-label-sm text-on-surface-muted">MRP (₹)</label><input type="number" min="1" step="0.01" value="${draft.price}" oninput="updateAddStockField('${id}', 'price', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm" /></div>
            <div>
              <label class="font-label text-label-sm text-primary font-semibold">Initial Total Qty</label>
              <div class="flex items-center gap-1 mt-0.5">
                <button type="button" onclick="stepAddStockQty('${id}', -1)" class="w-8 h-8 rounded-lg border border-outline bg-surface hover:bg-error-container hover:text-error font-bold shrink-0">−</button>
                <input id="qty-input-${id}" type="number" min="0" value="${draft.qty}" oninput="updateAddStockField('${id}', 'qty', this.value)" class="w-full px-2 py-1.5 bg-surface border-2 border-brand-teal rounded-lg text-sm text-center font-bold tabular-nums" />
                <button type="button" onclick="stepAddStockQty('${id}', 1)" class="w-8 h-8 rounded-lg bg-primary text-on-primary hover:bg-brand-teal font-bold shrink-0">+</button>
              </div>
            </div>
          </div>
        </div>`);
      return;
    }

    const med = (adminStock.medicines || []).find(m => m.id === id);
    if (!med) return;
    cards.push(`
      <div class="bg-surface-subtle border border-outline-subtle rounded-2xl p-gutter-md flex flex-col gap-gutter-md pop-in">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-outline-subtle pb-2">
          <div class="flex flex-col gap-0.5">
            <span class="font-headline text-title-md text-on-surface">${med.brandName || med.name}</span>
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-body text-body-sm text-on-surface-muted">${med.category}</span>
              <span class="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm tabular-nums">
                Current Stock: ${med.qty ?? 0} units
              </span>
            </div>
          </div>
          <button type="button" onclick="toggleAddStockSelection('${med.id}')" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-error hover:bg-error-container text-xs font-semibold">
            <span class="material-symbols-outlined text-base">close</span>Remove
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2.5 items-end">
          <div class="md:col-span-2"><label class="font-label text-label-sm text-on-surface-muted">Batch Number</label><input type="text" value="${draft.batchNo}" oninput="updateAddStockField('${med.id}', 'batchNo', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm" /></div>
          <div><label class="font-label text-label-sm text-on-surface-muted">Mfg Date</label><input type="month" value="${draft.mfgDate}" oninput="updateAddStockField('${med.id}', 'mfgDate', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm" /></div>
          <div><label class="font-label text-label-sm text-on-surface-muted">Expiry Date</label><input type="month" value="${draft.expDate}" oninput="updateAddStockField('${med.id}', 'expDate', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm" /></div>
          <div><label class="font-label text-label-sm text-on-surface-muted">MRP (₹)</label><input type="number" min="1" step="0.01" value="${draft.price}" oninput="updateAddStockField('${med.id}', 'price', this.value)" class="w-full px-2.5 py-1.5 bg-surface border border-outline rounded-lg text-sm" /></div>
          <div>
            <label class="font-label text-label-sm text-primary font-semibold">Total Present Qty</label>
            <div class="flex items-center gap-1 mt-0.5">
              <button type="button" onclick="stepAddStockQty('${med.id}', -1)" aria-label="Subtract quantity" class="w-8 h-8 rounded-lg border border-outline bg-surface hover:bg-error-container hover:text-error font-bold shrink-0">−</button>
              <input id="qty-input-${med.id}" type="number" min="0" value="${draft.qty}" oninput="updateAddStockField('${med.id}', 'qty', this.value)" class="w-full px-2 py-1.5 bg-surface border-2 border-brand-teal rounded-lg text-sm text-center font-bold tabular-nums" />
              <button type="button" onclick="stepAddStockQty('${med.id}', 1)" aria-label="Add quantity" class="w-8 h-8 rounded-lg bg-primary text-on-primary hover:bg-brand-teal font-bold shrink-0">+</button>
            </div>
          </div>
        </div>
      </div>`);
  });
  container.innerHTML = cards.join('');
}

function submitDynamicAddStock() {
  if (addStockDrafts.size === 0) return;
  let updatedCount = 0;
  let newCreatedCount = 0;

  addStockDrafts.forEach((draft, id) => {
    if (draft.isNew) {
      const bName = (draft.brandName || '').trim();
      if (!bName) return;
      const initQty = Math.max(0, Number(draft.qty) || 0);
      const newMed = {
        id: 'm_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        rx: Boolean(draft.rx),
        name: bName,
        brandName: bName,
        genericName: (draft.genericName || '').trim() || 'Generic Formulation',
        manufacturer: (draft.manufacturer || '').trim() || 'Standard Pharma',
        category: draft.category || 'Tablets & Capsules',
        packSize: (draft.packSize || '').trim() || 'Strip of 10',
        batchNo: (draft.batchNo || '').trim() || 'BTH-2026-NEW',
        mfgDate: draft.mfgDate || '2026-12',
        expiryDate: draft.expDate || '2028-11',
        qty: initQty,
        status: computeStatus(initQty),
        ptr: Number((draft.price * 0.78).toFixed(2)),
        ptc: Number((draft.price * 0.90).toFixed(2)),
        mrp: draft.price || 50
      };
      adminStock.medicines.unshift(newMed);
      newCreatedCount++;
      updatedCount++;
      return;
    }

    const med = (adminStock.medicines || []).find(m => m.id === id);
    if (!med) return;
    med.qty = Math.max(0, Number(draft.qty) || 0);
    med.batchNo = (draft.batchNo || '').trim() || med.batchNo;
    med.mfgDate = draft.mfgDate || med.mfgDate;
    med.expiryDate = draft.expDate || med.expiryDate;
    if (draft.price > 0) med.mrp = draft.price;
    med.status = computeStatus(med.qty);
    updatedCount++;
  });

  if (updatedCount === 0) return;
  addStockDrafts.clear();
  document.getElementById('add-stock-search').value = '';
  saveStockState();

  const feedbackEl = document.getElementById('add-stock-feedback');
  if (feedbackEl) {
    feedbackEl.textContent = `Stock updated for ${updatedCount} medicine${updatedCount > 1 ? 's' : ''}${newCreatedCount > 0 ? ` (${newCreatedCount} new medicine created)` : ''}.`;
    feedbackEl.hidden = false;
  }
  showToast('Stock updated & synced to Public View!');
}

function renderAddStockTab() {
  renderAddStockSearchResults();
  renderAddStockForms();
}

// =====================================================================
// DAILY CONSUMPTION (Sales Deduction Only)
// =====================================================================
function setConsCategory(cat) {
  consCategory = cat;
  document.querySelectorAll('.cons-cat-chip').forEach(chip => {
    const isMatch = chip.getAttribute('data-cat') === cat;
    chip.classList.toggle('bg-primary', isMatch);
    chip.classList.toggle('text-on-primary', isMatch);
    chip.classList.toggle('border-primary', isMatch);
    chip.classList.toggle('bg-surface-subtle', !isMatch);
    chip.classList.toggle('text-on-surface-muted', !isMatch);
  });
  renderConsumptionCatalog();
}

function incrementConsumption(id) {
  const med = (adminStock.medicines || []).find(m => m.id === id);
  if (!med || (med.qty ?? 0) <= 0) return;
  const current = consumptionCounts.get(id) || 0;
  if (current < med.qty) consumptionCounts.set(id, current + 1);
  renderConsumptionCatalog();
  renderConsumptionTally();
}

function decrementConsumption(id) {
  const current = consumptionCounts.get(id) || 0;
  if (current <= 1) consumptionCounts.delete(id);
  else consumptionCounts.set(id, current - 1);
  renderConsumptionCatalog();
  renderConsumptionTally();
}

function clearConsumptionTally() {
  consumptionCounts.clear();
  renderConsumptionCatalog();
  renderConsumptionTally();
}

function commitDailyConsumptionSold() {
  if (consumptionCounts.size === 0) return;
  let totalDeducted = 0;
  let itemsSold = 0;
  const nowTime = new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });

  consumptionCounts.forEach((qty, id) => {
    const med = (adminStock.medicines || []).find(m => m.id === id);
    if (med && qty > 0) {
      const deduct = Math.min(med.qty ?? 0, qty);
      med.qty = Math.max(0, (med.qty ?? 0) - deduct);
      med.status = computeStatus(med.qty);
      totalDeducted += deduct;
      itemsSold++;
      const unitMrp = Number(med.mrp || 0);
      salesLog.unshift({ time: nowTime, name: med.brandName || med.name, qty: deduct, mrp: unitMrp, total: unitMrp * deduct });
    }
  });

  localStorage.setItem('fsda_demo_sales', JSON.stringify(salesLog));
  consumptionCounts.clear();
  saveStockState();
  showToast(`Sold ${totalDeducted} unit(s) across ${itemsSold} item(s)!`);
}

function renderConsumptionCatalog() {
  const gridEl = document.getElementById('consumption-catalog-grid');
  const q = (document.getElementById('consumption-search').value || '').toLowerCase().trim();
  const filtered = (adminStock.medicines || []).filter(m => {
    const catOk = consCategory === 'All' || m.category === consCategory;
    const brand = (m.brandName || m.name || '').toLowerCase();
    const salt = (m.genericName || '').toLowerCase();
    return catOk && (!q || brand.includes(q) || salt.includes(q));
  });

  if (filtered.length === 0) {
    gridEl.innerHTML = `<div class="col-span-full bg-surface border border-outline-subtle rounded-2xl p-gutter-xl text-center text-on-surface-muted">No matching medicines found.</div>`;
    return;
  }

  gridEl.innerHTML = filtered.map(m => {
    const count = consumptionCounts.get(m.id) || 0;
    const stockQty = Number(m.qty) || 0;
    const isOut = stockQty <= 0;
    const theme = CATEGORY_THEMES[m.category] || CATEGORY_THEMES['Tablets & Capsules'];
    const brand = m.brandName || m.name;

    return `
      <article onclick="${isOut ? '' : `incrementConsumption('${m.id}')`}" class="bg-surface border ${count > 0 ? 'border-primary ring-2 ring-primary' : theme.border} rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between ${isOut ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:shadow-md'} transition-all h-full">
        <div class="relative overflow-hidden p-gutter-md flex flex-col justify-between gap-gutter-md flex-1 min-h-36 ${theme.bg}">
          <div class="absolute -right-2 -bottom-2 opacity-20 pointer-events-none ${theme.iconColor}">${theme.svg}</div>
          <div class="relative z-10 flex items-center justify-between gap-1">
            <span class="font-label text-label-sm px-2.5 py-0.5 rounded-full ${count > 0 ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface-muted border border-outline-subtle'} tabular-nums">${count > 0 ? `×${count} selected` : (isOut ? 'Unavailable' : 'Tap to add')}</span>
            <span class="font-label text-label-sm px-2.5 py-0.5 rounded-full bg-surface text-on-surface border border-outline-subtle tabular-nums">${stockQty} left</span>
          </div>
          <div class="relative z-10 flex flex-col gap-1">
            <h4 class="font-headline text-headline-md font-bold ${theme.text} leading-tight">${brand}</h4>
            <div class="flex flex-wrap items-center gap-1">
              <span class="font-label text-label-sm px-1.5 py-0.5 rounded-sm bg-surface/80 ${theme.text}">${m.rx ? 'Rx' : 'OTC'}</span>
              <span class="font-body text-body-sm ${theme.text} opacity-85">${m.packSize || ''} • ₹${Number(m.mrp || 0).toFixed(0)}</span>
            </div>
          </div>
        </div>
        <div class="p-2.5 flex items-center justify-between gap-1 bg-surface border-t border-outline-subtle">
          <span class="font-body text-body-sm text-on-surface-muted tabular-nums">${m.status}</span>
          ${count > 0 ? `
            <div class="inline-flex items-center gap-1" onclick="event.stopPropagation()">
              <button type="button" onclick="decrementConsumption('${m.id}')" class="px-2.5 py-1 rounded-full bg-surface-subtle border border-outline-subtle text-on-surface hover:bg-error-container hover:text-error font-label text-label-sm">-1</button>
              <button type="button" onclick="incrementConsumption('${m.id}')" class="px-2.5 py-1 rounded-full bg-primary text-on-primary hover:bg-brand-teal font-label text-label-sm">+1</button>
            </div>
          ` : `<span class="font-label text-label-sm text-primary">${isOut ? 'Out of Stock' : '+1 on tap'}</span>`}
        </div>
      </article>`;
  }).join('');
}

function renderConsumptionTally() {
  const summaryEl = document.getElementById('consumption-tally-summary');
  const chipsEl = document.getElementById('consumption-tally-chips');
  const soldBtn = document.getElementById('consumption-sold-btn');

  let totalUnits = 0;
  const chips = [];
  consumptionCounts.forEach((qty, id) => {
    const med = (adminStock.medicines || []).find(m => m.id === id);
    if (!med || qty <= 0) return;
    totalUnits += qty;
    chips.push(`<span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container border border-brand-teal font-label text-label-sm">${med.brandName || med.name} ×${qty}</span>`);
  });

  if (summaryEl) summaryEl.textContent = `${consumptionCounts.size} item${consumptionCounts.size === 1 ? '' : 's'} selected • ${totalUnits} unit${totalUnits === 1 ? '' : 's'} total`;
  if (chipsEl) chipsEl.innerHTML = chips.length > 0 ? chips.join('') : `<span class="font-body text-body-sm text-on-surface-muted">Click any medicine card above to increment its dispensed quantity.</span>`;
  if (soldBtn) soldBtn.disabled = totalUnits === 0;
}

function renderSalesLog() {
  const tbody = document.getElementById('salesLogBody');
  if (!tbody) return;
  if (salesLog.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="px-3 py-4 text-center text-on-surface-muted">No sales recorded today.</td></tr>';
    return;
  }
  tbody.innerHTML = salesLog.map(s => `
    <tr><td class="px-3 py-2">${s.time}</td><td class="px-3 py-2"><strong>${s.name}</strong></td><td class="px-3 py-2 tabular-nums">${s.qty}</td><td class="px-3 py-2 tabular-nums">₹${Number(s.mrp).toFixed(2)}</td><td class="px-3 py-2 tabular-nums"><strong>₹${Number(s.total).toFixed(2)}</strong></td></tr>`).join('');
}

function clearSalesLog() {
  salesLog = [];
  localStorage.removeItem('fsda_demo_sales');
  renderKPIs();
  renderSalesLog();
}

// =====================================================================
// DOCUMENTS & CERTIFICATES UPLOADER
// =====================================================================
document.getElementById('docUploadForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const file = document.getElementById('docFileInput').files[0];
  if (!file) return;
  if (file.size > 3 * 1024 * 1024) {
    showToast('File must be under 3 MB.');
    return;
  }

  const reader = new FileReader();
  reader.onload = (evt) => {
    adminDocs.unshift({
      id: 'doc_' + Date.now(),
      docType: document.getElementById('docType').value,
      section: document.getElementById('docSection').value,
      title: document.getElementById('docTitle').value.trim(),
      validity: document.getElementById('docValidity').value.trim(),
      fileName: file.name,
      fileData: evt.target.result,
      uploadedAt: getISTTimestamp()
    });
    saveDocsState();
    document.getElementById('docUploadForm').reset();
    showToast('Document uploaded & published publicly!');
  };
  reader.readAsDataURL(file);
});

function renderAdminDocsList() {
  const container = document.getElementById('adminDocsList');
  if (!container) return;
  if (adminDocs.length === 0) {
    container.innerHTML = '<div class="col-span-full bg-surface-subtle border border-outline-subtle rounded-xl p-4 text-center text-sm text-on-surface-muted">No documents uploaded yet.</div>';
    return;
  }
  container.innerHTML = adminDocs.map((d, idx) => `
    <div class="bg-surface-subtle border border-outline-subtle rounded-xl p-4 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <div class="flex flex-wrap gap-1.5">
          <span class="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold">${d.docType}</span>
          <span class="px-2 py-0.5 rounded-full bg-surface border border-outline text-[11px] font-semibold">${d.section === 'licences' ? 'Drug Licences' : 'Pharmacist Profile'}</span>
        </div>
        <div class="font-headline text-sm font-bold text-on-surface truncate mt-1">${d.title}</div>
        <div class="text-xs text-on-surface-muted">Validity: ${d.validity} • ${d.fileName || ''}</div>
      </div>
      <button type="button" onclick="deleteAdminDoc(${idx})" class="px-3 py-1.5 rounded-full bg-error-container text-error text-xs font-semibold hover:bg-error hover:text-on-error">Delete</button>
    </div>`).join('');
}

function deleteAdminDoc(idx) {
  adminDocs.splice(idx, 1);
  saveDocsState();
  showToast('Document removed.');
}

// =====================================================================
// FULL INVENTORY LEDGER & CSV
// =====================================================================
function renderAdminStockTable() {
  const tbody = document.getElementById('adminStockBody');
  const q = (document.getElementById('adminSearchInput').value || '').trim().toLowerCase();
  tbody.innerHTML = '';

  (adminStock.medicines || []).forEach((m, idx) => {
    if (q && !((m.brandName || m.name || '').toLowerCase().includes(q) || (m.genericName || '').toLowerCase().includes(q))) return;
    const expAlert = isNearExpiry(m.expiryDate);
    const statusBadge =
      m.status === 'In Stock' ? '<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-success-container text-on-success-container border border-caduceus-green">In Stock</span>'
      : m.status === 'Low Stock' ? '<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-warning-container text-on-warning-container border border-brand-amber">Low Stock</span>'
      : '<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-error-container text-on-error-container border border-error">Out of Stock</span>';
    const iconHtml = typeof getMedicineIconHtml === 'function' ? getMedicineIconHtml(m) : '';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="px-3 py-2.5"><div class="flex items-center gap-2">${iconHtml}<div><strong>${m.brandName || m.name}</strong><br><small class="text-on-surface-muted">${m.genericName || ''} • ${m.packSize || ''}</small></div></div></td>
      <td class="px-3 py-2.5 tabular-nums">${m.batchNo || '—'}</td>
      <td class="px-3 py-2.5 tabular-nums"><small class="text-on-surface-muted">Mfg: ${m.mfgDate || '—'}</small><br><span class="font-semibold ${expAlert ? 'text-error' : ''}">Exp: ${m.expiryDate || '—'} ${expAlert ? '⚠️' : ''}</span></td>
      <td class="px-3 py-2.5 tabular-nums"><div class="inline-flex items-center gap-1.5"><button type="button" class="w-6 h-6 rounded border border-outline bg-surface-subtle font-bold" onclick="adjustQty(${idx}, -1)">-</button><strong>${m.qty ?? 0}</strong><button type="button" class="w-6 h-6 rounded border border-outline bg-surface-subtle font-bold" onclick="adjustQty(${idx}, 1)">+</button></div></td>
      <td class="px-3 py-2.5 tabular-nums">₹${Number(m.mrp || 0).toFixed(2)}</td>
      <td class="px-3 py-2.5">${statusBadge}</td>
      <td class="px-3 py-2.5"><button type="button" class="px-2.5 py-1 rounded-full border border-outline text-xs font-semibold text-error hover:bg-error-container" onclick="deleteMedicine(${idx})">Del</button></td>`;
    tbody.appendChild(tr);
  });
}

function adjustQty(idx, delta) {
  const m = adminStock.medicines[idx];
  const nextQty = Math.max(0, (Number(m.qty) || 0) + delta);
  m.qty = nextQty;
  m.status = computeStatus(nextQty);
  saveStockState();
}

function deleteMedicine(idx) {
  adminStock.medicines.splice(idx, 1);
  saveStockState();
  showToast('Medicine removed from inventory.');
}

function confirmNoChange() {
  saveStockState();
  showToast('Weekly stock timestamp updated (IST)!');
}

document.getElementById('margFileInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const statusEl = document.getElementById('margStatusText');
  statusEl.textContent = `Analyzing "${file.name}"...`;

  const apiBase = getApiBase();
  if (apiBase) {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${apiBase}/api/marg/analyze`, { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Marg analysis failed');
      pendingMargAnalysis = data;
      renderMargAnalysisPreview(data);
      statusEl.textContent = `Analyzed via Render backend: "${file.name}"`;
      return;
    } catch (err) {
      if (file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xlsm')) {
        statusEl.textContent = `Error: ${err.message}`;
        showToast('Excel (.xlsx) requires Render backend URL in Settings.');
        return;
      }
    }
  }

  // Fallback client-side Marg CSV analyzer when running statically without Render
  if (file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xlsm')) {
    statusEl.textContent = 'Connect your Render Backend URL in Settings to analyze .xlsx Excel files (or upload .csv).';
    showToast('Connect Render Backend URL for .xlsx support!');
    return;
  }

  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const analysis = analyzeMargCsvLocally(evt.target.result);
      pendingMargAnalysis = analysis;
      renderMargAnalysisPreview(analysis);
      statusEl.textContent = `Analyzed locally: "${file.name}"`;
    } catch (err) {
      statusEl.textContent = err.message;
      showToast(err.message);
    }
  };
  reader.readAsText(file);
});

function analyzeMargCsvLocally(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  const rows = lines.map(l => l.split(',').map(c => c.trim().replace(/^"|"$/g, '')));
  let headerIdx = 0;
  let nameCol = -1, qtyCol = -1, batchCol = -1, expCol = -1, mrpCol = -1, ptrCol = -1, mfgCol = -1, saltCol = -1, packCol = -1;

  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const r = rows[i].map(c => c.toLowerCase());
    const nIdx = r.findIndex(c => ['item name', 'product name', 'particulars', 'name', 'brand name', 'item'].includes(c));
    if (nIdx !== -1) {
      headerIdx = i;
      nameCol = nIdx;
      qtyCol = r.findIndex(c => ['cl. qty', 'cl qty', 'closing qty', 'closing stock', 'qty', 'stock', 'bal qty', 'balance'].includes(c));
      batchCol = r.findIndex(c => ['batch', 'batch no', 'batch no.', 'b.no'].includes(c));
      expCol = r.findIndex(c => ['exp', 'expiry', 'exp date', 'expiry date'].includes(c));
      mrpCol = r.findIndex(c => ['mrp', 'm.r.p.', 'm.r.p'].includes(c));
      ptrCol = r.findIndex(c => ['ptr', 'p.rate', 'purchase rate'].includes(c));
      mfgCol = r.findIndex(c => ['company', 'mfg', 'manufacturer'].includes(c));
      saltCol = r.findIndex(c => ['salt', 'composition', 'generic'].includes(c));
      packCol = r.findIndex(c => ['pack', 'packing', 'pack size'].includes(c));
      break;
    }
  }
  if (nameCol === -1) throw new Error('Could not locate Item Name header in Marg CSV.');

  const existingByKey = new Map();
  (adminStock.medicines || []).forEach(m => {
    existingByKey.set((m.brandName || m.name || '').trim().toLowerCase(), { ...m });
  });

  const updatedItems = [];
  const newItems = [];
  const nearExpiryAlerts = [];
  let unchangedCount = 0;

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    const name = (r[nameCol] || '').trim();
    if (!name || ['total', 'grand total'].includes(name.toLowerCase())) continue;
    const key = name.toLowerCase();
    const qty = qtyCol >= 0 ? Math.max(0, parseInt(r[qtyCol], 10) || 0) : 0;
    const batchNo = batchCol >= 0 ? (r[batchCol] || 'MARG-26') : 'MARG-26';
    const rawExp = expCol >= 0 ? (r[expCol] || '2028-06') : '2028-06';
    const expMatch = rawExp.match(/^(\d{1,2})\/(\d{2,4})$/);
    const expiryDate = expMatch ? `${expMatch[2].length === 2 ? '20' + expMatch[2] : expMatch[2]}-${expMatch[1].padStart(2, '0')}` : rawExp;
    const mrp = mrpCol >= 0 ? (parseFloat(r[mrpCol]) || 0) : 0;
    const ptr = ptrCol >= 0 ? (parseFloat(r[ptrCol]) || 0) : Number((mrp * 0.78).toFixed(2));
    const manufacturer = mfgCol >= 0 ? (r[mfgCol] || '') : '';
    const genericName = saltCol >= 0 ? (r[saltCol] || '') : '';
    const packSize = packCol >= 0 ? (r[packCol] || 'Strip of 10') : 'Strip of 10';

    if (isNearExpiry(expiryDate)) nearExpiryAlerts.push({ name, batchNo, expiryDate, qty });

    if (existingByKey.has(key)) {
      const old = existingByKey.get(key);
      const oldQty = Number(old.qty) || 0;
      const merged = { ...old, qty, status: computeStatus(qty), batchNo, expiryDate };
      if (mrp > 0) { merged.mrp = mrp; merged.ptr = ptr; merged.ptc = Number((mrp * 0.9).toFixed(2)); }
      if (genericName) merged.genericName = genericName;
      if (manufacturer) merged.manufacturer = manufacturer;
      existingByKey.set(key, merged);
      if (qty !== oldQty || batchNo !== old.batchNo || expiryDate !== old.expiryDate) {
        updatedItems.push({ name, oldQty, newQty: qty, delta: qty - oldQty, batchNo, expiryDate, mrp: merged.mrp });
      } else {
        unchangedCount++;
      }
    } else {
      const newMed = {
        id: 'marg_' + Date.now() + '_' + i, rx: true, name, brandName: name,
        genericName: genericName || 'Generic Formulation', manufacturer: manufacturer || 'Standard Pharma',
        category: 'Tablets & Capsules', packSize, batchNo, mfgDate: '2026-06', expiryDate,
        qty, status: computeStatus(qty), ptr, ptc: Number((mrp * 0.9).toFixed(2)), mrp
      };
      existingByKey.set(key, newMed);
      newItems.push({ name, qty, batchNo, expiryDate, mrp });
    }
  }

  return {
    summary: {
      totalInReport: updatedItems.length + newItems.length + unchangedCount,
      updatedCount: updatedItems.length,
      newCount: newItems.length,
      unchangedCount,
      nearExpiryCount: nearExpiryAlerts.length
    },
    updatedItems,
    newItems,
    nearExpiryAlerts,
    mergedMedicines: Array.from(existingByKey.values())
  };
}

function renderMargAnalysisPreview(data) {
  const s = data.summary || {};
  document.getElementById('margStatTotal').textContent = s.totalInReport || 0;
  document.getElementById('margStatUpdated').textContent = s.updatedCount || 0;
  document.getElementById('margStatNew').textContent = s.newCount || 0;
  document.getElementById('margStatExpiry').textContent = s.nearExpiryCount || 0;

  const rows = [];
  (data.updatedItems || []).forEach(u => {
    const deltaStr = u.delta >= 0 ? `+${u.delta}` : `${u.delta}`;
    const deltaColor = u.delta >= 0 ? 'text-success' : 'text-error';
    rows.push(`
      <tr>
        <td class="px-3 py-2 font-semibold">${u.name}</td>
        <td class="px-3 py-2 tabular-nums">${u.oldQty} &rarr; <strong>${u.newQty}</strong> <span class="${deltaColor} font-bold">(${deltaStr})</span></td>
        <td class="px-3 py-2 tabular-nums">${u.batchNo} • ${u.expiryDate}</td>
        <td class="px-3 py-2"><span class="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-semibold">Updated</span></td>
      </tr>`);
  });
  (data.newItems || []).forEach(n => {
    rows.push(`
      <tr>
        <td class="px-3 py-2 font-semibold">${n.name}</td>
        <td class="px-3 py-2 tabular-nums"><strong>${n.qty} units</strong></td>
        <td class="px-3 py-2 tabular-nums">${n.batchNo} • ${n.expiryDate}</td>
        <td class="px-3 py-2"><span class="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-semibold">New Entry</span></td>
      </tr>`);
  });
  if (rows.length === 0) {
    rows.push('<tr><td colspan="4" class="px-3 py-3 text-center text-on-surface-muted">All items in this Marg report already match current stock.</td></tr>');
  }
  document.getElementById('margPreviewBody').innerHTML = rows.join('');
  document.getElementById('margAnalysisBox').hidden = false;
}

function discardMargAnalysis() {
  pendingMargAnalysis = null;
  document.getElementById('margAnalysisBox').hidden = true;
  document.getElementById('margFileInput').value = '';
  document.getElementById('margStatusText').textContent = '';
}

function applyMargAnalysis() {
  if (!pendingMargAnalysis || !pendingMargAnalysis.mergedMedicines) return;
  adminStock.medicines = pendingMargAnalysis.mergedMedicines;
  saveStockState();
  discardMargAnalysis();
  showToast('Marg weekly stock report applied & synced!');
}

function downloadSampleMargCsv() {
  const csv = [
    'SHREE GANESH MEDICAL STORE - MARG ERP 9+ STOCK STATEMENT',
    'Stock Valuation Report As On 02-01-2027',
    '',
    'Item Name,Company,Salt,Pack,Batch No,Exp Date,Cl. Qty,PTR,MRP',
    'Dolo 650,Micro Labs Ltd,Paracetamol IP 650mg,Strip of 15,DL2609B,08/28,85,24.50,34.00',
    'Augmentin 625 Duo,GlaxoSmithKline,Amoxycillin 500mg + Clavulanic Acid 125mg,Strip of 10,AG2608C,09/27,42,162.00,223.00',
    'Glycomet-GP 2,USV Pvt Ltd,Glimepiride 2mg + Metformin 500mg SR,Strip of 15,GL2610A,02/27,18,148.00,208.00',
    'Mixtard 30 HM Penfill,Novo Nordisk,Human Insulin 30/70 100 IU/ml,3ml Cartridge,MX2611D,06/27,12,290.00,385.00',
    'Pantocid DSR Capsule,Sun Pharma,Pantoprazole 40mg + Domperidone 30mg,Strip of 15,PN2612E,11/28,36,152.00,218.00'
  ].join('\n');
  triggerDownload(csv, 'marg-erp-weekly-stock-sample.csv', 'text/csv');
}

document.getElementById('adminDetailsForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const apiUrlVal = (document.getElementById('editApiBaseUrl').value || '').trim().replace(/\/+$/, '');
  localStorage.setItem('fsda_api_base', apiUrlVal);
  adminConfig.apiBaseUrl = apiUrlVal;
  adminConfig.hospitalPharmacyMode = document.getElementById('hospitalModeToggle').checked;
  adminConfig.store.tradeName = document.getElementById('editTradeName').value.trim();
  adminConfig.store.legalFirmName = document.getElementById('editLegalName').value.trim();
  adminConfig.licences.form20 = document.getElementById('editForm20').value.trim();
  adminConfig.licences.form21 = document.getElementById('editForm21').value.trim();
  adminConfig.pharmacist.name = document.getElementById('editPharmName').value.trim();
  adminConfig.pharmacist.uppcRegNumber = document.getElementById('editPharmReg').value.trim();
  adminConfig.pharmacist.dutyHours = document.getElementById('editPharmHours').value.trim();
  adminConfig.store.phone = document.getElementById('editPhone').value.trim();

  adminConfig.savedAt = Date.now();
  localStorage.setItem('fsda_demo_config', JSON.stringify(adminConfig));
  const apiBase = getApiBase();
  fetch(`${apiBase}/api/save-config`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(adminConfig)
  }).catch(() => {});
  showToast('Settings & Render Backend URL saved!');
});

function downloadJson(type) {
  const data = type === 'config' ? adminConfig : adminStock;
  triggerDownload(JSON.stringify(data, null, 2), `${type}.json`, 'application/json');
}

function triggerDownload(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function resetDemoData() {
  localStorage.removeItem('fsda_demo_config');
  localStorage.removeItem('fsda_demo_stock');
  localStorage.removeItem('fsda_demo_sales');
  localStorage.removeItem('fsda_demo_docs');
  location.reload();
}

function showToast(msg) {
  const t = document.getElementById('toastMsg');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2600);
}

document.addEventListener('DOMContentLoaded', initAdmin);
