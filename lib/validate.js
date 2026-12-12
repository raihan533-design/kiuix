'use strict';

// Mirrors the preview artifact's zod settingsSchema / saveUgc validation
// (kiuix-agency-website server/src/actions.ts) without a zod dependency.

const { DEFAULT_SETTINGS } = require('./defaults');

function isLink(v) {
  return (
    v === '' ||
    v.startsWith('https://') ||
    v.startsWith('http://') ||
    v.startsWith('mailto:') ||
    v.startsWith('#') ||
    v.startsWith('/')
  );
}

// [maxLength, minLength, isLinkField]
const TEXT_FIELDS = {
  heroEyebrow: [80, 0, false],
  heroHeadline: [140, 1, false],
  heroSubtext: [420, 0, false],
  heroCtaText: [50, 0, false],
  heroCtaLink: [600, 0, true],
  heroSecondaryText: [50, 0, false],
  heroVideoUrl: [900, 0, true],
  automationTitle: [90, 0, false],
  automationIntro: [420, 0, false],
  ugcTitle: [90, 0, false],
  ugcIntro: [420, 0, false],
  collectionTitle: [90, 0, false],
  collectionIntro: [420, 0, false],
  founderName: [80, 0, false],
  founderRole: [90, 0, false],
  founderBio: [700, 0, false],
  founderPhotoUrl: [900, 0, true],
  whatsappUrl: [600, 0, true],
  instagramUrl: [600, 0, true],
  instagramHandle: [60, 0, false],
  email: [120, 0, false],
  contactTitle: [120, 0, false],
  contactText: [420, 0, false],
  footerText: [200, 0, false],
};

const SERVICE_FIELDS = ['automationServices', 'ugcServices'];

function cleanText(value, max, min, link, label) {
  if (typeof value !== 'string') throw new Error(`${label} must be text.`);
  const v = value.trim();
  if (v.length < min) throw new Error(`${label} is required.`);
  if (v.length > max) throw new Error(`${label} is too long (max ${max} characters).`);
  if (link && !isLink(v)) {
    throw new Error('Use a full link starting with https:// (or leave it empty).');
  }
  return v;
}

function cleanServices(value, label) {
  if (!Array.isArray(value) || value.length > 12) {
    throw new Error(`${label} must be a list of at most 12 services.`);
  }
  return value.map((s) => {
    if (!s || typeof s !== 'object') throw new Error(`${label} entries must be services.`);
    return {
      title: cleanText(s.title, 90, 1, false, 'Service title'),
      description: cleanText(s.description ?? '', 320, 0, false, 'Service description'),
    };
  });
}

/** Returns a full settings object with only known keys, or throws. */
function validateSettings(input) {
  if (!input || typeof input !== 'object') throw new Error('Settings are missing.');
  const out = {};
  for (const [key, [max, min, link]] of Object.entries(TEXT_FIELDS)) {
    out[key] = cleanText(input[key] ?? DEFAULT_SETTINGS[key], max, min, link, key);
  }
  for (const key of SERVICE_FIELDS) {
    out[key] = cleanServices(input[key] ?? DEFAULT_SETTINGS[key], key);
  }
  // Preserve preview field order for readable stored JSON.
  const ordered = {};
  for (const key of Object.keys(DEFAULT_SETTINGS)) ordered[key] = out[key];
  return ordered;
}

/** True when stored settings use the full preview schema (not the old
 *  reduced live schema that shipped the wrong design). */
function hasPreviewSchema(data) {
  return Boolean(
    data &&
      typeof data === 'object' &&
      typeof data.heroEyebrow === 'string' &&
      Array.isArray(data.automationServices) &&
      Array.isArray(data.ugcServices) &&
      !('services' in data),
  );
}

function validateUgc(item) {
  if (!item || typeof item !== 'object') throw new Error('UGC ad is missing.');
  const id =
    item.id === null || item.id === undefined
      ? null
      : Number.isInteger(Number(item.id)) && Number(item.id) > 0
        ? Number(item.id)
        : (() => {
            throw new Error('Invalid UGC ad id.');
          })();
  return {
    id,
    title: cleanText(item.title ?? '', 120, 1, false, 'Give the ad a title.'),
    category: cleanText(item.category ?? '', 60, 1, false, 'Pick or write a category.'),
    hook: cleanText(item.hook ?? '', 200, 0, false, 'Hook'),
    videoUrl: cleanText(item.videoUrl ?? '', 900, 0, true, 'Video link'),
    thumbnailUrl: cleanText(item.thumbnailUrl ?? '', 900, 0, true, 'Thumbnail link'),
    visible: item.visible !== false,
  };
}

module.exports = { validateSettings, validateUgc, hasPreviewSchema, isLink };
