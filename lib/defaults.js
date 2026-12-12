'use strict';

const DEFAULT_SETTINGS = {
  heroHeadline: 'AI automation & UGC ads that help brands grow.',
  heroSubtext: 'kiuix builds practical AI systems and scroll-stopping UGC ad creative for businesses worldwide — faster replies, smarter follow-up, and ads people actually watch.',
  heroCtaText: 'Start a conversation',
  heroCtaLink: 'https://wa.me/8801643684240',
  heroVideoUrl: '/assets/hero.mp4',
  services: [
    { group: 'AI automation', title: 'WhatsApp & Instagram AI replies', description: 'Fast, on-brand first replies that answer common questions and hand over to you when a human should step in.' },
    { group: 'AI automation', title: 'Lead follow-up', description: 'Automatic follow-up for new enquiries so warm leads do not go cold while you are busy.' },
    { group: 'AI automation', title: 'Appointment booking', description: 'Booking flows that collect the right details and confirm appointments without endless back-and-forth.' },
    { group: 'AI automation', title: 'Email & CRM automation', description: 'Simple workflows that organise contacts, send the right email at the right time, and keep records tidy.' },
    { group: 'UGC ads', title: 'AI UGC video ads', description: 'Creator-style short video ads built around a clear hook, a real problem, and one strong call to action.' },
    { group: 'UGC ads', title: 'Product demo & review videos', description: 'Short demo and review-style videos that show what your product does and why it matters.' },
    { group: 'UGC ads', title: 'Ad hooks & scripts', description: 'Multiple opening hooks and tight scripts so you can test angles instead of guessing.' },
  ],
  founderName: 'Tanzil Ahammad',
  founderBio: 'Founder of kiuix. I help brands worldwide save time with AI automation and win attention with UGC-style ad creative.',
  founderPhotoUrl: '/assets/founder.jpg',
  whatsapp: 'https://wa.me/8801643684240',
  instagram: 'https://instagram.com/kiui_x',
  instagramHandle: '@kiui_x',
  email: 'hello@kiuix.shop',
};

const DEMO_UGC = [
  { title: 'Skincare routine demo', category: 'Beauty', hook: '“I stopped layering five products after this…”', videoUrl: '', thumbnailUrl: '', sortOrder: 1, visible: true, demo: true },
  { title: 'Fashion fit check', category: 'Fashion', hook: '“Three ways to style one piece this week.”', videoUrl: '', thumbnailUrl: '', sortOrder: 2, visible: true, demo: true },
  { title: 'Gadget problem-solver', category: 'Gadget', hook: '“This tiny gadget fixed my daily annoyance.”', videoUrl: '', thumbnailUrl: '', sortOrder: 3, visible: true, demo: true },
  { title: 'Food first bite', category: 'Food', hook: '“Wait for the crunch at the end…”', videoUrl: '', thumbnailUrl: '', sortOrder: 4, visible: true, demo: true },
  { title: 'App walkthrough', category: 'App', hook: '“I organise my whole day in 30 seconds.”', videoUrl: '', thumbnailUrl: '', sortOrder: 5, visible: true, demo: true },
  { title: 'Fitness habit demo', category: 'Fitness', hook: '“Day 1 of making mornings easier.”', videoUrl: '', thumbnailUrl: '', sortOrder: 6, visible: true, demo: true },
];

module.exports = { DEFAULT_SETTINGS, DEMO_UGC };
