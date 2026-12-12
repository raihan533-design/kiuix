// Exact content schema of the approved preview artifact
// (kiuix-agency-website server/src/actions.ts settingsSchema + ugcSchema).

export interface Service {
  title: string;
  description: string;
}

export interface Settings {
  heroEyebrow: string;
  heroHeadline: string;
  heroSubtext: string;
  heroCtaText: string;
  heroCtaLink: string;
  heroSecondaryText: string;
  heroVideoUrl: string;
  automationTitle: string;
  automationIntro: string;
  automationServices: Service[];
  ugcTitle: string;
  ugcIntro: string;
  ugcServices: Service[];
  collectionTitle: string;
  collectionIntro: string;
  founderName: string;
  founderRole: string;
  founderBio: string;
  founderPhotoUrl: string;
  whatsappUrl: string;
  instagramUrl: string;
  instagramHandle: string;
  email: string;
  contactTitle: string;
  contactText: string;
  footerText: string;
}

export interface UgcItem {
  id: number;
  title: string;
  category: string;
  hook: string;
  videoUrl: string;
  thumbnailUrl: string;
  visible: boolean;
  sortOrder: number;
}

export interface SiteData {
  settings: Settings;
  ugc: UgcItem[];
}

export interface AdminStatus {
  databaseConfigured: boolean;
  passwordSet: boolean;
  authed: boolean;
  setupTokenConfigured?: boolean;
  sessionSecretConfigured?: boolean;
  setupNeeded?: string;
}
