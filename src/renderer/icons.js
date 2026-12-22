// Icon module. The 3D set from the designer lives in assets/icons/*.svg and is
// loaded as <img> so each file keeps its own gradients and filters isolated.
// Swapping the set = replacing the files; no code change needed.

export const MARK = '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><circle cx="10" cy="50" r="7.5"/><rect x="21" y="44.5" width="32" height="11" rx="5.5"/><path d="M50 22 L88 50 L50 78 Z" stroke="currentColor" stroke-width="12" stroke-linejoin="round"/></svg>';

export const ICON_NAMES = [
  'platform-youtube', 'platform-facebook', 'platform-instagram', 'platform-tiktok',
  'add-channel', 'add-platform', 'type-shorts', 'type-long-video', 'type-post',
  'edit', 'delete', 'postpone', 'move-day', 'publish-time',
  'montage-none', 'montage-progress', 'montage-done',
  'assistant', 'settings', 'export', 'import', 'week-prev', 'week-next',
  'ai-distribute', 'ai-explain', 'open-montage', 'saved-ideas', 'another-idea',
  'close', 'chevron-down', 'check', 'swap'
];

// size: 'lg' (40) | '' (32) | 'sm' (20) | 'xs' (16)
export function ic(name, size) {
  return '<img class="ico' + (size ? ' ico-' + size : '') + '" src="../../assets/icons/' + name + '.svg" alt="" draggable="false">';
}

const PLATFORM_BY_ID = { youtube: 'platform-youtube', facebook: 'platform-facebook', instagram: 'platform-instagram', tiktok: 'platform-tiktok' };
const PLATFORM_BY_NAME = { 'يوتيوب': 'platform-youtube', 'فيسبوك': 'platform-facebook', 'إنستجرام': 'platform-instagram', 'انستجرام': 'platform-instagram', 'تيك توك': 'platform-tiktok' };
export function platformIcon(platform) {
  if (!platform) return 'add-platform';
  return PLATFORM_BY_ID[platform.id] || PLATFORM_BY_NAME[String(platform.name || '').trim()] || 'add-platform';
}

export function typeIcon(type) {
  const name = String((type && type.name) || '').trim();
  const id = String((type && type.id) || '');
  if (/شورت|short/i.test(name) || /short/i.test(id)) return 'type-shorts';
  if (/طويل|long/i.test(name) || /long/i.test(id)) return 'type-long-video';
  return 'type-post';
}

export function montageIcon(state) {
  if (state === 'done') return 'montage-done';
  if (state === 'progress') return 'montage-progress';
  return 'montage-none';
}

// Small line glyphs that stay inline (they sit inside controls, not part of the icon set).
export const I = {
  play: '<svg viewBox="0 0 16 16"><path d="M5 3.4l7.2 4.6L5 12.6z"/></svg>',
  send: '<svg viewBox="0 0 16 16"><path d="M2.6 8h10.2M9.2 4.4L12.8 8l-3.6 3.6"/></svg>',
  copy: '<svg viewBox="0 0 16 16"><rect x="5.4" y="5.4" width="8" height="8" rx="1.4"/><path d="M10.6 5.4V3.8A1.4 1.4 0 0 0 9.2 2.4H3.8A1.4 1.4 0 0 0 2.4 3.8v5.4a1.4 1.4 0 0 0 1.4 1.4h1.6"/></svg>',
  tick: '<svg viewBox="0 0 16 16"><path d="M3.2 8.4l3.1 3.1 6.5-6.9"/></svg>',
  image: '<svg viewBox="0 0 16 16"><rect x="2.4" y="3.2" width="11.2" height="9.6" rx="1.6"/><path d="M2.6 10.4l3.2-3 2.4 2.2 2-1.8 3.2 2.8"/></svg>',
  key: '<svg viewBox="0 0 16 16"><circle cx="5.6" cy="8" r="2.6"/><path d="M8.2 8H13.4M11.4 8v2M13.4 8v1.6"/></svg>'
};
