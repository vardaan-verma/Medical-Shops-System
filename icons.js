/**
 * Shared 14-category medicine visual registry (category images, card tints, filter metadata)
 * and Medicine Type badge helpers.
 * Used across Sell Medicines, Update Stock, Full Inventory, and Public View Stock.
 */
const MEDICINE_CATEGORIES = [
  {
    key: 'Tablets',
    label: 'Tablets',
    image: 'images/categories/tablets.svg',
    border: 'border-teal-300',
    badgeBg: 'bg-teal-50',
    badgeText: 'text-teal-900',
    cardAccent: '#CCFBF1',
    bodyBg: '#ECFDF5',
    footerBg: '#D1FAE5'
  },
  {
    key: 'Syrups',
    label: 'Syrups',
    image: 'images/categories/syrups.svg',
    border: 'border-sky-300',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-900',
    cardAccent: '#E0F2FE',
    bodyBg: '#F0F9FF',
    footerBg: '#E0F2FE'
  },
  {
    key: 'Generic Medicines',
    label: 'Generic Medicines',
    image: 'images/categories/generic.svg',
    border: 'border-indigo-300',
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-900',
    cardAccent: '#E0E7FF',
    bodyBg: '#EEF2FF',
    footerBg: '#E0E7FF'
  },
  {
    key: 'Injections',
    label: 'Injections',
    image: 'images/categories/injections.svg',
    border: 'border-purple-300',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-900',
    cardAccent: '#F3E8FF',
    bodyBg: '#FAF5FF',
    footerBg: '#F3E8FF'
  },
  {
    key: 'Vials',
    label: 'Vials',
    image: 'images/categories/vials.svg',
    border: 'border-cyan-300',
    badgeBg: 'bg-cyan-50',
    badgeText: 'text-cyan-900',
    cardAccent: '#ECFEFF',
    bodyBg: '#E6FFFA',
    footerBg: '#CFFAFE'
  },
  {
    key: 'ORSL',
    label: 'ORSL',
    image: 'images/categories/orsl.svg',
    border: 'border-amber-300',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-900',
    cardAccent: '#FEF3C7',
    bodyBg: '#FFFBEB',
    footerBg: '#FEF3C7'
  },
  {
    key: 'Supplements',
    label: 'Supplements',
    image: 'images/categories/supplements.svg',
    border: 'border-lime-400',
    badgeBg: 'bg-lime-50',
    badgeText: 'text-lime-900',
    cardAccent: '#ECFCCB',
    bodyBg: '#F7FEE7',
    footerBg: '#ECFCCB'
  },
  {
    key: 'Ointments',
    label: 'Ointments',
    image: 'images/categories/ointments.svg',
    border: 'border-orange-300',
    badgeBg: 'bg-orange-50',
    badgeText: 'text-orange-900',
    cardAccent: '#FFEDD5',
    bodyBg: '#FFF7ED',
    footerBg: '#FFEDD5'
  },
  {
    key: 'Baby Medicines',
    label: 'Baby Medicines',
    image: 'images/categories/baby_medicines.svg',
    border: 'border-pink-300',
    badgeBg: 'bg-pink-50',
    badgeText: 'text-pink-900',
    cardAccent: '#FCE7F3',
    bodyBg: '#FDF2F8',
    footerBg: '#FCE7F3'
  },
  {
    key: 'Baby Food',
    label: 'Baby Food',
    image: 'images/categories/baby_food.svg',
    border: 'border-yellow-400',
    badgeBg: 'bg-yellow-50',
    badgeText: 'text-yellow-900',
    cardAccent: '#FEF9C3',
    bodyBg: '#FEFCE8',
    footerBg: '#FEF9C3'
  },
  {
    key: 'Bandages',
    label: 'Bandages',
    image: 'images/categories/bandages.svg',
    border: 'border-rose-300',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-900',
    cardAccent: '#FFE4E6',
    bodyBg: '#FFF1F2',
    footerBg: '#FFE4E6'
  },
  {
    key: 'Surgical Equipment',
    label: 'Surgical Equipment',
    image: 'images/categories/surgical.svg',
    border: 'border-slate-300',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-900',
    cardAccent: '#E2E8F0',
    bodyBg: '#F1F5F9',
    footerBg: '#E2E8F0'
  },
  {
    key: 'Antiseptics',
    label: 'Antiseptics',
    image: 'images/categories/antiseptics.svg',
    border: 'border-green-300',
    badgeBg: 'bg-green-50',
    badgeText: 'text-green-900',
    cardAccent: '#DCFCE7',
    bodyBg: '#F0FDF4',
    footerBg: '#DCFCE7'
  },
  {
    key: 'General Medicines',
    label: 'General Medicines',
    image: 'images/categories/general.svg',
    border: 'border-emerald-300',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-900',
    cardAccent: '#D1FAE5',
    bodyBg: '#ECFDF5',
    footerBg: '#D1FAE5'
  }
];

function normalizeCategoryKey(rawCategory, med) {
  const cat = (rawCategory || '').trim().toLowerCase();
  const name = ((med && (med.brandName || med.name)) || '').toLowerCase();
  const pack = ((med && med.packSize) || '').toLowerCase();

  for (const item of MEDICINE_CATEGORIES) {
    if (cat === item.key.toLowerCase()) return item.key;
  }

  if (cat.includes('ors')) return 'ORSL';
  if (cat.includes('supplement') || cat.includes('vitamin')) return 'Supplements';
  if (cat.includes('baby food') || cat.includes('infant food')) return 'Baby Food';
  if (cat.includes('baby') || cat.includes('pediatric')) {
    if (name.includes('ors')) return 'ORSL';
    return 'Baby Medicines';
  }
  if (cat.includes('bandage') || cat.includes('dressing')) return 'Bandages';
  if (cat.includes('surgical')) return 'Surgical Equipment';
  if (cat.includes('antiseptic')) return 'Antiseptics';
  if (cat.includes('ointment') || cat.includes('cream') || cat.includes('gel')) return 'Ointments';
  if (cat.includes('vial')) return 'Vials';
  if (cat.includes('injection')) {
    if (name.includes('penfill') || pack.includes('vial') || pack.includes('cartridge')) return 'Vials';
    return 'Injections';
  }
  if (cat.includes('syrup') || cat.includes('liquid')) {
    if (name.includes('antiseptic') || name.includes('dettol') || name.includes('savlon')) return 'Antiseptics';
    return 'Syrups';
  }
  if (cat.includes('generic')) return 'Generic Medicines';
  if (cat.includes('general')) return 'General Medicines';
  if (cat.includes('cardiac') || cat.includes('diabetic')) return 'Generic Medicines';
  if (cat.includes('tablet') || cat.includes('capsule')) {
    if (name.includes('shelcal') || name.includes('becosules') || name.includes('vitamin')) return 'Supplements';
    return 'Tablets';
  }

  return 'General Medicines';
}

function getMedicineCategoryMeta(med) {
  const key = normalizeCategoryKey(med && med.category, med);
  return MEDICINE_CATEGORIES.find(c => c.key === key) || MEDICINE_CATEGORIES[MEDICINE_CATEGORIES.length - 1];
}

function getMedicineIconHtml(med) {
  const meta = getMedicineCategoryMeta(med);
  return `<img src="${meta.image}" alt="${meta.label}" class="w-11 h-8 rounded-md object-cover border shrink-0 shadow-sm ${meta.border}" />`;
}

function escapeMedHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getMedicineTypeLabel(med) {
  if (!med) return 'OTC';
  const custom = (med.medType || '').trim();
  if (custom) return custom;
  return med.rx ? 'Rx' : 'OTC';
}

function getMedicineTypeBadgeHtml(med) {
  const label = getMedicineTypeLabel(med);
  const lower = label.toLowerCase();
  let cls = 'bg-emerald-50 text-emerald-800 border-emerald-300';
  if (lower === 'rx' || lower.includes('schedule')) {
    cls = 'bg-secondary-container text-on-secondary-container border-sky-300';
  } else if (lower === 'otc') {
    cls = 'bg-amber-50 text-amber-800 border-amber-300';
  }
  return `<span class="inline-flex items-center px-2 py-0.5 rounded-full border font-label text-[11px] font-bold uppercase tracking-wide shrink-0 ${cls}">${escapeMedHtml(label)}</span>`;
}
