'use strict';

// Exact copy of DEFAULT_SETTINGS + DEMO_UGC from the approved preview
// artifact (kiuix-agency-website server/src/actions.ts). Do not rewrite.

const DEFAULT_SETTINGS = {
  heroEyebrow: 'AI automation · UGC ads · Worldwide',
  heroHeadline: 'Content that sells. Systems that never sleep.',
  heroSubtext:
    'kiuix builds AI automation and UGC ad creative for brands anywhere in the world — fast replies, followed-up leads, and short-form ads made to stop the scroll.',
  heroCtaText: 'Start on WhatsApp',
  heroCtaLink: 'https://wa.me/8801643684240',
  heroSecondaryText: 'See UGC ads',
  heroVideoUrl: '',
  automationTitle: 'AI automation',
  automationIntro:
    'The busywork between a customer message and a sale, handled automatically — so no lead waits and no follow-up is forgotten.',
  automationServices: [
    {
      title: 'WhatsApp & Instagram AI replies',
      description:
        'Instant, on-brand answers to common questions on WhatsApp and Instagram, day or night, with a human handover whenever it matters.',
    },
    {
      title: 'Lead follow-up',
      description:
        'Every new lead gets a timely, personal follow-up sequence until they reply, book, or buy — nothing falls through the cracks.',
    },
    {
      title: 'Appointment booking',
      description:
        'Customers book, reschedule, and get reminders automatically, straight from the chat they already use.',
    },
    {
      title: 'Email & CRM automation',
      description:
        'New contacts, orders, and enquiries flow into your CRM and inbox tools on their own — clean data, zero copy-paste.',
    },
  ],
  ugcTitle: 'UGC ads',
  ugcIntro:
    'Short, native-feeling video ads built for TikTok, Reels, and Shorts — the kind of creative people actually watch to the end.',
  ugcServices: [
    {
      title: 'AI UGC video ads',
      description:
        'Creator-style talking videos for your product, produced with AI presenters and edited for each platform.',
    },
    {
      title: 'Product demo & review videos',
      description:
        'Hands-on demos and honest review-style clips that show the product working, not just sitting pretty.',
    },
    {
      title: 'Ad hooks & scripts',
      description:
        'Scroll-stopping first-three-second hooks and full scripts written around your offer and audience.',
    },
  ],
  collectionTitle: 'UGC ad collection',
  collectionIntro:
    'Concept slots showing the formats we produce. Fresh client-ready cuts are added here as they are made.',
  founderName: 'Tanzil Ahammad',
  founderRole: 'Founder, kiuix',
  founderBio:
    'I started kiuix to give growing brands two things they usually have to hire separately: creative that gets watched, and automation that turns attention into conversations and sales. You talk to me directly — no account-manager telephone game.',
  founderPhotoUrl: '',
  whatsappUrl: 'https://wa.me/8801643684240',
  instagramUrl: 'https://instagram.com/kiui_x',
  instagramHandle: '@kiui_x',
  email: 'hello@kiuix.shop',
  contactTitle: "Tell us what you sell. We'll show you the angle.",
  contactText:
    'Send your product or service link on WhatsApp, Instagram, or email — wherever is easiest. Working with clients worldwide.',
  footerText: 'kiuix — AI automation & UGC ads, worldwide.',
};

const DEMO_UGC = [
  { title: 'Skincare routine concept', category: 'Beauty & skincare', hook: '“I stopped layering five products after this…”', videoUrl: '', thumbnailUrl: '', sortOrder: 0, visible: true, demo: true },
  { title: 'Outfit check concept', category: 'Fashion', hook: '“Three ways I wear this one piece…”', videoUrl: '', thumbnailUrl: '', sortOrder: 1, visible: true, demo: true },
  { title: 'Gadget demo concept', category: 'Gadget', hook: '“Watch what happens when I press this…”', videoUrl: '', thumbnailUrl: '', sortOrder: 2, visible: true, demo: true },
  { title: 'Taste-test concept', category: 'Food', hook: '“Rating this until I find a 10/10…”', videoUrl: '', thumbnailUrl: '', sortOrder: 3, visible: true, demo: true },
  { title: 'App walkthrough concept', category: 'App', hook: '“This app replaced three subscriptions…”', videoUrl: '', thumbnailUrl: '', sortOrder: 4, visible: true, demo: true },
  { title: 'Home workout concept', category: 'Fitness', hook: '“Day 1 of fixing my posture at home…”', videoUrl: '', thumbnailUrl: '', sortOrder: 5, visible: true, demo: true },
];

module.exports = { DEFAULT_SETTINGS, DEMO_UGC };
