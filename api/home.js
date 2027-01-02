const fs = require('fs');
const path = require('path');

const BACKEND_URL = 'https://up-fsda-pharmacy-backend.onrender.com';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readLocalJson(relPath, fallback) {
  const candidates = [
    path.join(process.cwd(), relPath),
    path.join(__dirname, '..', relPath)
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        return JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
      }
    } catch (_) {}
  }
  return fallback;
}

function readPortalTemplate() {
  const candidates = [
    path.join(process.cwd(), 'portal.html'),
    path.join(__dirname, '..', 'portal.html')
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8');
  }
  return null;
}

async function fetchLiveBundle() {
  const staticConfig = readLocalJson('config.json', { store: {}, licences: {}, pharmacist: {} });
  const staticStock = readLocalJson('stock.json', { lastUpdatedIST: '', medicines: [] });

  const apiBase = (staticConfig.apiBaseUrl || BACKEND_URL).replace(/\/+$/, '');
  if (!apiBase) return { config: staticConfig, stock: staticStock };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    const res = await fetch(`${apiBase}/api/portal`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    clearTimeout(timer);
    if (res.ok) {
      const bundle = await res.json();
      return {
        config: (bundle.config && bundle.config.store) ? bundle.config : staticConfig,
        stock: (bundle.stock && Array.isArray(bundle.stock.medicines)) ? bundle.stock : staticStock
      };
    }
  } catch (_) {}

  return { config: staticConfig, stock: staticStock };
}

function mapSchemaAvailability(status) {
  if (status === 'In Stock') return 'https://schema.org/InStock';
  if (status === 'Low Stock') return 'https://schema.org/LimitedAvailability';
  return 'https://schema.org/OutOfStock';
}

function buildSsrJsonLd(config, stock) {
  const s = config.store || {};
  const meds = stock.medicines || [];

  const catalogItems = meds.map(m => {
    const brand = m.brandName || m.name || 'Medicine';
    const medType = m.medType || (m.rx ? 'Rx' : 'OTC');
    return {
      '@type': 'Offer',
      availability: mapSchemaAvailability(m.status),
      price: String(Number(m.mrp || 0).toFixed(2)),
      priceCurrency: 'INR',
      itemOffered: {
        '@type': 'Product',
        name: `${brand} (${medType})`,
        description: `${m.genericName || ''} | ${m.packSize || ''} | ${m.category || ''} | Status: ${m.status || 'In Stock'}`,
        category: m.category || 'Medicine'
      }
    };
  });

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Pharmacy',
    name: s.tradeName || 'Shree Ganesh Medical Store',
    url: 'https://medical-shops-system.vercel.app/',
    telephone: s.phone || '+91 522 261 4820',
    address: {
      '@type': 'PostalAddress',
      streetAddress: s.premisesAddress || 'Shop No. 12, Ground Floor, Halwasiya Market, Hazratganj',
      addressLocality: 'Lucknow',
      addressRegion: 'UP',
      postalCode: s.pinCode || '226001',
      addressCountry: 'IN'
    },
    openingHours: 'Mo-Sa 09:00-21:00',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://medical-shops-system.vercel.app/api/stock/search?q={search_term_string}',
      'query-input': 'required name=search_term_string'
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `Live Medicine Stock Directory (Updated: ${stock.lastUpdatedIST || 'Current'})`,
      numberOfItems: catalogItems.length,
      itemListElement: catalogItems
    }
  };

  return `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
}

function buildSsrStockSummaryHtml(config, stock) {
  const s = config.store || {};
  const l = config.licences || {};
  const p = config.pharmacist || {};
  const meds = stock.medicines || [];

  const rowsHtml = meds.map(m => {
    const brand = m.brandName || m.name || '';
    const medType = m.medType || (m.rx ? 'Rx' : 'OTC');
    return `<li><strong>${escapeHtml(brand)}</strong> (${escapeHtml(medType)}) — Salt: ${escapeHtml(m.genericName || 'N/A')} — Pack: ${escapeHtml(m.packSize || 'N/A')} — MRP: ₹${Number(m.mrp || 0).toFixed(2)} — Availability: <strong>${escapeHtml(m.status || 'Unknown')}</strong> (${Number(m.qty || 0)} units) — Category: ${escapeHtml(m.category || '')}</li>`;
  }).join('\n      ');

  return `
  <section id="ai-live-stock-directory" class="sr-only" aria-label="Live Store Medicine Availability Directory">
    <h2>${escapeHtml(s.tradeName || 'SHREE GANESH MEDICAL STORE')} — Live Medicine Stock Availability</h2>
    <p>Address: ${escapeHtml(s.premisesAddress || '')} | Phone: ${escapeHtml(s.phone || '')} | Hours: ${escapeHtml(s.timings || '')}</p>
    <p>Drug Licences: Form 20 (${escapeHtml(l.form20 || '')}), Form 21 (${escapeHtml(l.form21 || '')}) | Registered Pharmacist: ${escapeHtml(p.name || '')} (${escapeHtml(p.uppcRegNumber || '')})</p>
    <p>Last Verified Stock Update: ${escapeHtml(stock.lastUpdatedIST || 'Current')}. Public transparency portal only (no online ordering or delivery; call or visit store counter; Rx medicines require a valid prescription).</p>
    <ul>
      ${rowsHtml}
    </ul>
  </section>`;
}

function buildVisibleHomeDirectoryHtml(config, stock) {
  const s = config.store || {};
  const meds = stock.medicines || [];

  const pillsHtml = meds.map(m => {
    const brand = m.brandName || m.name || '';
    const medType = m.medType || (m.rx ? 'Rx' : 'OTC');
    const status = m.status || 'Unknown';
    const badgeCls =
      status === 'In Stock'
        ? 'bg-success-container text-on-success-container border-caduceus-green'
        : status === 'Low Stock'
          ? 'bg-warning-container text-on-warning-container border-brand-amber'
          : 'bg-error-container text-on-error-container border-error';

    return `
      <div class="bg-surface/90 border border-outline-subtle rounded-xl p-3 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="font-headline text-sm font-bold text-on-surface truncate">${escapeHtml(brand)} <span class="text-[11px] font-semibold text-primary">(${escapeHtml(medType)})</span></div>
          <div class="font-body text-xs text-on-surface-muted truncate">${escapeHtml(m.genericName || '')} • ${escapeHtml(m.packSize || '')} • ₹${Number(m.mrp || 0).toFixed(0)}</div>
        </div>
        <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${badgeCls}">${escapeHtml(status)}</span>
      </div>`;
  }).join('');

  return `
      <article id="ssr-home-stock-snapshot" class="liquid-glass-card rounded-2xl p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md pop-in">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-outline-subtle pb-3">
          <div>
            <h3 class="font-headline text-headline-md text-on-surface">Live Store Medicine Availability (${meds.length} Listed)</h3>
            <p class="font-body text-xs text-on-surface-muted">Verified: ${escapeHtml(stock.lastUpdatedIST || 'Current')} • ${escapeHtml(s.premisesAddress || '')} • Tel: ${escapeHtml(s.phone || '')}</p>
          </div>
          <button type="button" onclick="switchTab('directory')" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-brand-teal">
            <span>Search Full Stock</span>
            <span class="material-symbols-outlined text-sm">arrow_forward</span>
          </button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          ${pillsHtml}
        </div>
      </article>`;
}

module.exports = async function handler(req, res) {
  const htmlTemplate = readPortalTemplate();
  if (!htmlTemplate) {
    res.status(500).send('portal.html template missing');
    return;
  }

  const { config, stock } = await fetchLiveBundle();
  const jsonLd = buildSsrJsonLd(config, stock);
  const homeDirectory = buildVisibleHomeDirectoryHtml(config, stock);
  const summarySection = buildSsrStockSummaryHtml(config, stock);

  const output = htmlTemplate
    .replace('<!-- SSR_LIVE_JSONLD -->', jsonLd)
    .replace('<!-- SSR_LIVE_HOME_DIRECTORY -->', homeDirectory)
    .replace('<!-- SSR_LIVE_STOCK_SUMMARY -->', summarySection);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=60');
  res.status(200).send(output);
};
