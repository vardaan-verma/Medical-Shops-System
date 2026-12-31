let appConfig = null;
let appStock = null;
let currentLang = 'en';
let currentCategory = 'All';

const I18N = {
  en: {
    top_alert: 'UP FSDA Statutory Compliance Portal — Circular Ref: FSDA/OC/2026-27/3208 (Effective 1 Nov 2026)',
    qr_notice: 'Counter QR Verified • No Online Sales / Public Disclosure Only',
    fsda_badge: 'FSDA Compliant Portal',
    nav_home: 'Home & Compliance',
    nav_licences: 'Drug Licences',
    nav_pharmacist: 'Pharmacist Profile',
    nav_directory: 'View Stock',
    nav_poster: 'Print Counter Poster',
    nav_contact: 'Store Location & Contact',
    hero_pill: 'UP FSDA Tier 1 Public Transparency Portal',
    hero_title: 'Official Public Transparency Portal',
    hero_subtitle: 'Registered Retail Medical Store under Food Safety & Drug Administration, Uttar Pradesh',
    hero_cta_stock: 'Browse Medicine Stock',
    hero_cta_licence: 'Inspect Drug Licences',
    m1_label: 'Licence Status',
    m1_value: 'Active & Valid (Form 20 & 21)',
    m2_label: 'R.Ph. On Duty',
    m2_value: 'Registered Pharmacist Verified',
    m3_label: 'Stock Freshness',
    m4_label: 'FSDA Audit ID',
    m4_sub: 'Lucknow Zone Inspectorate',
    circular_title: 'Notice for Citizens & Inspectors',
    circular_body: 'Issued in accordance with Commissioner Dr. Roshan Jacob’s October 2026 directive for retail pharmacy public transparency across Uttar Pradesh. This portal is strictly a public statutory disclosure and weekly stock availability directory — it is NOT an online pharmacy or e-commerce platform, and no medicines are sold or dispatched online.',
    lic_heading: 'Statutory Licensing & Firm Disclosures (Forms 20 & 21)',
    lic_subheading: 'Verified retail allopathic and specified Schedule C/C1 drug licences issued by UP FSDA, Lucknow Zone.',
    lic_card_left: 'Official Firm & Licence Registry',
    lic_trade_label: 'Legal Trade Name',
    lic_prop_label: 'Proprietor / Licence Holder',
    lic_f20_label: 'Retail Drug Licence No. (Form 20)',
    lic_f21_label: 'Retail Drug Licence No. (Form 21)',
    lic_valid_label: 'Date of Issue / Validity',
    lic_auth_label: 'Licensing Authority',
    lic_addr_label: 'Licensed Premises Address',
    lic_viewer_title: 'Digital Verification Viewer',
    lic_view_btn: 'Click to view full public licence registration',
    pharm_heading: 'Appointed Registered Pharmacist (R.Ph.) Details',
    pharm_subheading: 'Statutory supervision and dispensing authority verified under the Pharmacy Act, 1948 & UP Pharmacy Rules.',
    pharm_reg_label: 'Council Registration No.',
    pharm_qual_label: 'Qualification',
    pharm_valid_label: 'Registration Validity',
    pharm_hours_label: 'On-Duty Hours',
    pharm_notice: 'In compliance with UP Pharmacy Rule & FSDA Circular, the pharmacist remains physically present on premises during operational hours.',
    dir_heading: 'View Medicine Stock Directory (Updated Weekly)',
    dir_erp: 'Browse currently available medicines in store. Weekly stock list reconciled with store billing ledger.',
    ask_med_title: 'Need a specific medicine or batch check?',
    ask_med_sub: 'Call our Registered Pharmacist directly at the store counter.',
    ask_med_btn: 'Ask for a particular medicine'
  },
  hi: {
    top_alert: 'यूपी एफएसडीए वैधानिक अनुपालन पोर्टल — परिपत्र संदर्भ: FSDA/OC/2026-27/3208 (1 नवंबर 2026 से प्रभावी)',
    qr_notice: 'काउंटर क्यूआर सत्यापित • ऑनलाइन बिक्री नहीं / केवल सार्वजनिक प्रकटीकरण',
    fsda_badge: 'FSDA अनुपालित पोर्टल',
    nav_home: 'होम और अनुपालन',
    nav_licences: 'ड्रग लाइसेंस',
    nav_pharmacist: 'फार्मासिस्ट प्रोफ़ाइल',
    nav_directory: 'स्टॉक देखें',
    nav_poster: 'काउंटर पोस्टर प्रिंट',
    nav_contact: 'स्टोर स्थान और संपर्क',
    hero_pill: 'यूपी एफएसडीए टियर 1 सार्वजनिक पारदर्शिता पोर्टल',
    hero_title: 'आधिकारिक सार्वजनिक पारदर्शिता पोर्टल',
    hero_subtitle: 'खाद्य सुरक्षा एवं औषधि प्रशासन, उत्तर प्रदेश के अंतर्गत पंजीकृत खुदरा मेडिकल स्टोर',
    hero_cta_stock: 'दवा स्टॉक देखें',
    hero_cta_licence: 'ड्रग लाइसेंस जांचें',
    m1_label: 'लाइसेंस स्थिति',
    m1_value: 'सक्रिय एवं वैध (प्रपत्र 20 व 21)',
    m2_label: 'ड्यूटी पर आर.पीएच.',
    m2_value: 'पंजीकृत फार्मासिस्ट सत्यापित',
    m3_label: 'स्टॉक अद्यतन',
    m4_label: 'FSDA ऑडिट आईडी',
    m4_sub: 'लखनऊ ज़ोन निरीक्षणालय',
    circular_title: 'नागरिकों और निरीक्षकों के लिए सूचना',
    circular_body: 'उत्तर प्रदेश में खुदरा फार्मेसी सार्वजनिक पारदर्शिता के लिए आयुक्त डॉ. रोशन जैकब के अक्टूबर 2026 के निर्देश के अनुसार जारी। यह पोर्टल केवल एक सार्वजनिक वैधानिक प्रकटीकरण और साप्ताहिक स्टॉक उपलब्धता निर्देशिका है — यह कोई ऑनलाइन फ़ार्मेसी या ई-कॉमर्स प्लेटफ़ॉर्म नहीं है।',
    lic_heading: 'वैधानिक लाइसेंसिंग एवं फर्म प्रकटीकरण (प्रपत्र 20 व 21)',
    lic_subheading: 'यूपी एफएसडीए, लखनऊ ज़ोन द्वारा जारी सत्यापित खुदरा एलोपैथिक और अनुसूची C/C1 दवा लाइसेंस।',
    lic_card_left: 'आधिकारिक फर्म एवं लाइसेंस रजिस्ट्री',
    lic_trade_label: 'कानूनी व्यापार नाम',
    lic_prop_label: 'प्रोप्राइटर / लाइसेंस धारक',
    lic_f20_label: 'खुदरा ड्रग लाइसेंस संख्या (प्रपत्र 20)',
    lic_f21_label: 'खुदरा ड्रग लाइसेंस संख्या (प्रपत्र 21)',
    lic_valid_label: 'जारी करने की तिथि / वैधता',
    lic_auth_label: 'लाइसेंसिंग प्राधिकारी',
    lic_addr_label: 'लाइसेंस प्राप्त परिसर का पता',
    lic_viewer_title: 'डिजिटल सत्यापन दर्शक',
    lic_view_btn: 'पूर्ण सार्वजनिक लाइसेंस पंजीकरण देखने के लिए क्लिक करें',
    pharm_heading: 'नियुक्त पंजीकृत फार्मासिस्ट (R.Ph.) विवरण',
    pharm_subheading: 'फार्मेसी अधिनियम, 1948 और यूपी फार्मेसी नियमों के तहत सत्यापित वैधानिक पर्यवेक्षण।',
    pharm_reg_label: 'परिषद पंजीकरण संख्या',
    pharm_qual_label: 'शैक्षणिक योग्यता',
    pharm_valid_label: 'पंजीकरण वैधता',
    pharm_hours_label: 'ड्यूटी के घंटे',
    pharm_notice: 'यूपी फार्मेसी नियम और एफएसडीए परिपत्र के अनुपालन में, फार्मासिस्ट परिचालन घंटों के दौरान परिसर में शारीरिक रूप से उपस्थित रहते हैं।',
    dir_heading: 'दवा स्टॉक निर्देशिका देखें (साप्ताहिक अद्यतन)',
    dir_erp: 'स्टोर में उपलब्ध दवाइयाँ देखें। यह सूची साप्ताहिक रूप से अपडेट की जाती है।',
    ask_med_title: 'किसी विशेष दवा के बारे में पूछना है?',
    ask_med_sub: 'सीधे स्टोर काउंटर पर हमारे पंजीकृत फार्मासिस्ट से बात करें।',
    ask_med_btn: 'किसी विशेष दवा के लिए कॉल करें'
  }
};

async function initPortal() {
  try {
    const [cfgRes, stkRes] = await Promise.all([
      fetch('config.json', { cache: 'no-store' }),
      fetch('stock.json', { cache: 'no-store' })
    ]);
    const serverConfig = await cfgRes.json();
    const serverStock = await stkRes.json();

    const localConfig = JSON.parse(localStorage.getItem('fsda_demo_config') || 'null');
    const localStock = JSON.parse(localStorage.getItem('fsda_demo_stock') || 'null');

    appConfig = (localConfig && (localConfig.savedAt || 0) > (serverConfig.savedAt || 0))
      ? localConfig
      : serverConfig;
    appStock = (localStock && (localStock.savedAt || 0) > (serverStock.savedAt || 0))
      ? localStock
      : serverStock;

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

  document.getElementById('header-store-name').textContent =
    currentLang === 'hi' && s.tradeNameHi ? s.tradeNameHi : s.tradeName;
  document.getElementById('header-store-subtitle').textContent =
    currentLang === 'hi' && s.subtitleHi ? s.subtitleHi : (s.subtitle || s.premisesAddress);
  document.getElementById('header-last-update').textContent =
    currentLang === 'hi'
      ? `अंतिम स्टॉक अपडेट: ${appStock.lastUpdatedIST}`
      : `Last Stock Update: ${appStock.lastUpdatedIST}`;

  document.getElementById('m1-validity-pill').textContent = l.validityDate;
  document.getElementById('m2-pharm-sub').textContent = `${p.uppcRegNumber} • ${p.dutyHours}`;
  document.getElementById('m3-stock-val').textContent =
    currentLang === 'hi'
      ? `साप्ताहिक अद्यतन • ${meds.length} दवाइयां सूचीबद्ध`
      : `Updated Weekly • ${meds.length} Medicines Listed`;
  document.getElementById('m3-stock-sub').textContent = `Reconciled: ${appStock.lastUpdatedIST}`;

  document.getElementById('lic-legal-firm').textContent = s.legalFirmName;
  document.getElementById('lic-proprietor').textContent = s.proprietorName;
  document.getElementById('lic-form20').textContent = `${l.form20} / Form 20 (Retail Allopathic)`;
  document.getElementById('lic-form21').textContent = `${l.form21} / Form 21 (Retail Specified Schedule C/C1)`;
  const optWrap = document.getElementById('lic-optional-wrap');
  if (l.form20B || l.form21B) {
    optWrap.hidden = false;
    document.getElementById('lic-form20b21b').textContent =
      `Form 20B: ${l.form20B || '—'}  |  Form 21B: ${l.form21B || '—'}`;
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
  document.getElementById('poster-f20').textContent = l.form20;
  document.getElementById('poster-f21').textContent = l.form21;
  document.getElementById('poster-pharm-name').textContent = p.name;
  document.getElementById('poster-pharm-reg').textContent = `${p.uppcRegNumber} (${p.validityStatus})`;
  document.getElementById('poster-url').textContent = window.location.href;

  document.getElementById('contact-address').textContent = s.premisesAddress;
  document.getElementById('contact-timings').textContent = s.timings;
  document.getElementById('contact-phone').textContent = s.phone;
  document.getElementById('contact-maps-btn').href = s.googleMapsUrl || '#';

  renderMedicines();
}

function renderPosterQr() {
  const qrEl = document.getElementById('poster-qr-code');
  if (!qrEl) return;
  qrEl.innerHTML = '';
  if (typeof QRCode !== 'undefined') {
    new QRCode(qrEl, {
      text: window.location.href,
      width: 144,
      height: 144,
      colorDark: '#0F172A',
      colorLight: '#FFFFFF',
      correctLevel: QRCode.CorrectLevel.H
    });
  }
}

function toggleMobileNav(forceClose) {
  const nav = document.getElementById('primary-nav');
  const toggleBtn = document.getElementById('mobile-nav-toggle');
  const iconEl = document.getElementById('mobile-nav-icon');
  if (!nav || !toggleBtn) return;

  const isCurrentlyHidden = nav.classList.contains('hidden');
  const shouldOpen = forceClose === true ? false : isCurrentlyHidden;

  nav.classList.toggle('hidden', !shouldOpen);
  toggleBtn.setAttribute('aria-expanded', String(shouldOpen));
  if (iconEl) iconEl.textContent = shouldOpen ? 'close' : 'menu';
}

function switchTab(tabId) {
  const panels = ['home', 'licences', 'pharmacist', 'directory', 'poster', 'contact'];
  panels.forEach(p => {
    const panelEl = document.getElementById('panel-' + p);
    const btnEl = document.getElementById('nav-tab-' + p);
    if (p === tabId) {
      panelEl.hidden = false;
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
  toggleMobileNav(true);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleLanguage() {
  currentLang = currentLang === 'en' ? 'hi' : 'en';
  document.documentElement.classList.toggle('hindi-mode', currentLang === 'hi');
  const enLbl = document.getElementById('lang-label-en');
  const hiLbl = document.getElementById('lang-label-hi');
  if (enLbl) {
    enLbl.classList.toggle('underline', currentLang === 'en');
    enLbl.classList.toggle('opacity-80', currentLang !== 'en');
  }
  if (hiLbl) {
    hiLbl.classList.toggle('underline', currentLang === 'hi');
    hiLbl.classList.toggle('opacity-80', currentLang !== 'hi');
  }

  const dict = I18N[currentLang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  populatePortal();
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
  if (status === 'In Stock') {
    return `<span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container border border-caduceus-green"><span class="font-label text-label-sm">${currentLang === 'hi' ? 'उपलब्ध' : 'In Stock'}</span></span>`;
  }
  if (status === 'Low Stock') {
    return `<span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container border border-brand-amber"><span class="font-label text-label-sm">${currentLang === 'hi' ? 'कम स्टॉक' : 'Low Stock'}</span></span>`;
  }
  if (status === 'Out of Stock') {
    return `<span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-error-container text-on-error-container border border-error"><span class="font-label text-label-sm">${currentLang === 'hi' ? 'स्टॉक समाप्त' : 'Out of Stock'}</span></span>`;
  }
  return `<span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface-subtle text-inactive border border-outline-subtle"><span class="font-label text-label-sm">${currentLang === 'hi' ? 'निष्क्रिय' : 'Inactive'}</span></span>`;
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
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Generic Salt / Composition</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Manufacturer</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">PTR</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">PTC</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">MRP</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Stock Status</th>
      </tr>`;
  } else {
    thead.innerHTML = `
      <tr>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Type</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Brand Name</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Generic Salt / Composition</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Category</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Pack / MRP</th>
        <th class="px-gutter-md py-gutter-sm text-on-surface-muted font-label text-label-md">Stock Status</th>
      </tr>`;
  }

  const filtered = meds.filter(m => {
    const catOk = currentCategory === 'All' || m.category === currentCategory;
    const brand = (m.brandName || m.name || '').toLowerCase();
    const salt = (m.genericName || '').toLowerCase();
    const cat = (m.category || '').toLowerCase();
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
          <tr class="hover:bg-surface-mint transition-colors duration-state-change">
            <td class="px-gutter-md py-gutter-md">${rxBadge}</td>
            <td class="px-gutter-md py-gutter-md">
              <div class="flex items-center gap-gutter-sm">
                ${iconHtml}
                <div>
                  <span class="font-body text-title-md text-on-surface">${brand}</span>
                  <div class="font-body text-body-sm text-on-surface-muted">${m.packSize || ''}</div>
                </div>
              </div>
            </td>
            <td class="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-muted">${m.genericName || '—'}</td>
            <td class="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-muted">${m.manufacturer || '—'}</td>
            <td class="px-gutter-md py-gutter-md font-body text-body-sm tabular-nums">₹${Number(m.ptr || 0).toFixed(2)}</td>
            <td class="px-gutter-md py-gutter-md font-body text-body-sm tabular-nums">₹${Number(m.ptc || 0).toFixed(2)}</td>
            <td class="px-gutter-md py-gutter-md font-body text-title-md tabular-nums">₹${Number(m.mrp || 0).toFixed(2)}</td>
            <td class="px-gutter-md py-gutter-md">${getStatusBadge(m.status)}</td>
          </tr>`;
      }

      return `
        <tr class="hover:bg-surface-mint transition-colors duration-state-change">
          <td class="px-gutter-md py-gutter-md">${rxBadge}</td>
          <td class="px-gutter-md py-gutter-md">
            <div class="flex items-center gap-gutter-sm">
              ${iconHtml}
              <span class="font-body text-title-md text-on-surface">${brand}</span>
            </div>
          </td>
          <td class="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-muted">${m.genericName || '—'}</td>
          <td class="px-gutter-md py-gutter-md">
            <span class="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-surface-subtle border border-outline-subtle font-label text-label-sm text-on-surface-muted">${m.category}</span>
          </td>
          <td class="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface tabular-nums">${m.packSize || ''} • ₹${Number(m.mrp || 0).toFixed(0)}</td>
          <td class="px-gutter-md py-gutter-md">${getStatusBadge(m.status)}</td>
        </tr>`;
    }).join('');
  }

  document.getElementById('stock-count-label').textContent =
    currentLang === 'hi'
      ? `${meds.length} में से ${filtered.length} सत्यापित प्रविष्टियाँ दिखाई जा रही हैं`
      : `Showing ${filtered.length} of ${meds.length} verified store ledger entries`;
}

function openLicenceModal() {
  document.getElementById('licence-modal').hidden = false;
}

function closeLicenceModal() {
  document.getElementById('licence-modal').hidden = true;
}

document.addEventListener('DOMContentLoaded', initPortal);
