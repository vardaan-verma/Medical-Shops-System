/**
 * Returns vibrant, multi-color visual SVG icon badges tailored to each medicine's form/category.
 */
function getMedicineIconHtml(med) {
  const name = ((med && (med.name || med.brandName)) || '').toLowerCase();
  const cat = ((med && med.category) || '').toLowerCase();

  let bg = 'linear-gradient(135deg, #CCFBF1 0%, #99F6E4 100%)';
  let border = '#5EEAD4';
  let svg = '';

  if (cat.includes('injection') || name.includes('injection') || name.includes('insulin') || name.includes('penfill') || name.includes(' iv')) {
    bg = 'linear-gradient(135deg, #EDE9FE 0%, #DDD6FE 100%)';
    border = '#C4B5FD';
    svg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M18.5 2.5L21.5 5.5" stroke="#6D28D9" stroke-width="2" stroke-linecap="round"/>
      <path d="M16.5 4.5L19.5 7.5" stroke="#8B5CF6" stroke-width="2" stroke-linecap="round"/>
      <path d="M14.5 6.5L17.5 9.5L9.2 17.8C8.4 18.6 7.1 18.6 6.3 17.8L6.2 17.7C5.4 16.9 5.4 15.6 6.2 14.8L14.5 6.5Z" fill="#A78BFA" stroke="#5B21B6" stroke-width="1.6"/>
      <path d="M12.2 8.8L15.2 11.8L9.2 17.8C8.4 18.6 7.1 18.6 6.3 17.8L6.2 17.7C5.4 16.9 5.4 15.6 6.2 14.8L12.2 8.8Z" fill="#06B6D4"/>
      <path d="M6 18L2.5 21.5" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
      <path d="M10.5 11.5L12.5 13.5" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`;
  } else if (cat.includes('ointment') || name.includes('ointment') || name.includes('gel') || name.includes('cream')) {
    bg = 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)';
    border = '#FCD34D';
    svg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <rect x="9" y="18" width="6" height="3.5" rx="1" fill="#EF4444" stroke="#B91C1C" stroke-width="1.3"/>
      <path d="M6 3H18L16 18H8L6 3Z" fill="#FB923C" stroke="#C2410C" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M7.5 8H16.5L16 13H8L7.5 8Z" fill="#FFFBEB"/>
      <path d="M12 9.2V11.8M10.7 10.5H13.3" stroke="#EA580C" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M5.5 3H18.5" stroke="#9A3412" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  } else if (cat.includes('syrup') || name.includes('syrup') || name.includes('suspension') || name.includes('liquid') || name.includes('drops')) {
    bg = 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)';
    border = '#7DD3FC';
    svg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <rect x="9.5" y="2" width="5" height="3.2" rx="1" fill="#EF4444" stroke="#B91C1C" stroke-width="1.3"/>
      <path d="M10 5.2V7.2L6.8 10.2C6.3 10.7 6 11.4 6 12.1V19.5C6 20.9 7.1 22 8.5 22H15.5C16.9 22 18 20.9 18 19.5V12.1C18 11.4 17.7 10.7 17.2 10.2L14 7.2V5.2H10Z" fill="#0EA5E9" stroke="#0369A1" stroke-width="1.5"/>
      <rect x="7.5" y="12.5" width="9" height="6" rx="1.2" fill="#FFFFFF"/>
      <path d="M12 13.8V17.2M10.3 15.5H13.7" stroke="#0284C7" stroke-width="1.7" stroke-linecap="round"/>
    </svg>`;
  } else if (cat.includes('cardiac')) {
    bg = 'linear-gradient(135deg, #FFE4E6 0%, #FECDD3 100%)';
    border = '#FDA4AF';
    svg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M12 20.5C12 20.5 4 15.2 4 9.5C4 6.8 6.1 4.5 8.8 4.5C10.4 4.5 11.5 5.3 12 6.3C12.5 5.3 13.6 4.5 15.2 4.5C17.9 4.5 20 6.8 20 9.5C20 15.2 12 20.5 12 20.5Z" fill="#F43F5E" stroke="#BE123C" stroke-width="1.5"/>
      <path d="M7.5 11H10L11.3 8.5L13 13.5L14.3 11H16.5" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  } else if (cat.includes('pediatric') || cat.includes('general') || name.includes('ors') || name.includes('powder') || name.includes('antiseptic')) {
    bg = 'linear-gradient(135deg, #FCE7F3 0%, #FBCFE8 100%)';
    border = '#F9A8D4';
    svg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M8.5 7V5C8.5 3.9 9.4 3 10.5 3H13.5C14.6 3 15.5 3.9 15.5 5V7" stroke="#9D174D" stroke-width="1.8"/>
      <rect x="3" y="7" width="18" height="13.5" rx="3" fill="#EC4899" stroke="#9D174D" stroke-width="1.5"/>
      <circle cx="12" cy="13.75" r="4.5" fill="#FFFFFF"/>
      <path d="M12 11.5V16M9.75 13.75H14.25" stroke="#10B981" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  } else {
    svg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <g transform="rotate(-45 12 12)">
        <rect x="4" y="7.5" width="8" height="9" rx="4" fill="#EF4444"/>
        <rect x="12" y="7.5" width="8" height="9" rx="4" fill="#F59E0B"/>
        <rect x="10.5" y="7.5" width="3" height="9" fill="#FFFFFF" opacity="0.35"/>
        <rect x="4" y="7.5" width="16" height="9" rx="4.5" stroke="#0F172A" stroke-width="1.4"/>
        <line x1="12" y1="7.5" x2="12" y2="16.5" stroke="#0F172A" stroke-width="1.4"/>
      </g>
    </svg>`;
  }

  return `<span class="inline-flex items-center justify-center w-9 h-9 rounded-md shrink-0" style="background:${bg};border:1px solid ${border};box-shadow:0 2px 6px -1px rgba(15,23,42,0.1);" aria-hidden="true">${svg}</span>`;
}
