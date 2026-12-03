export type ActivePath = 
  | "dashboard" 
  | "explore" 
  | "favorites" 
  | "study"
  | "morphemes"
  | "domain-general"
  | "domain-medico" 
  | "domain-legal" 
  | "domain-tecnico" 
  | "domain-financiero" 
  | "domain-insurance"
  | "domain-emergency"
  | "domain-law-enforcement"
  | "domain-social"
  | "domain-aviation"
  | "domain-seguros"
  | "domain-911"
  | "domain-policia"
  | "domain-aeropuerto"
  | "recursos" 
  | "admin-console"
  | "support"
  | "notifications"
  | "auth";

export type DomainType = 
  | "Legal" 
  | "Medical" 
  | "Technical" 
  | "Financial" 
  | "Social" 
  | "General"
  | "Insurance"
  | "Emergency"
  | "Law Enforcement"
  | "Aviation";

export type AppLanguage = "en" | "es";

export type UserRole = "community" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  certTitle?: string;
  primaryDomain?: string;
  avatarBg?: string;
  studyStreak?: number;
  lastStudyDate?: string;
  masteredTermsCount?: number;
  studySessionsCount?: number;
  cardsReviewedCount?: number;
}

export interface ContextualDefinition {
  domain: DomainType;
  termEng: string;
  termSpa: string;
  definition: string;
  contextSentenceEng?: string;
  contextSentenceSpa?: string;
  notes?: string;
}

export interface Term {
  id: string;
  domain: DomainType;
  glossaryId: string;
  termEng: string;
  altEng?: string;
  termSpa: string;
  altSpa?: string;
  pos: string; // e.g., "N.", "N. PHRASE", "N. (LATIN)", "VERB"
  definition: string;
  contextSentenceEng?: string;
  contextSentenceSpa?: string;
  culturalNotes?: string;
  tags?: string[]; // e.g. ["US FEDERAL", "CARDIOLOGY", "MEXICANISMO"]
  warning?: string; // e.g. "CAUTION: FALSE COGNATE AVOIDANCE"
  isFavorite?: boolean;
  isQuickPinned?: boolean;
  contextualDefinitions?: ContextualDefinition[];
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  certTitle?: string;
  primaryDomain?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface GlossarySpace {
  id: string;
  domain: DomainType;
  title: string;
  titleSpa: string;
  termCount: number;
  lastUpdated: string;
  owner: string;
  ownerAvatarBg?: string;
  description?: string;
  badge?: string;
  imageUrl?: string;
}

export interface CommunitySuggestion {
  id: string;
  term: string;
  suggestedAlt?: string;
  regionalTag?: string;
  type: "alt" | "regional";
  status: "pending" | "approved" | "rejected";
  submittedBy?: string;
  submittedAt?: string;
}

export interface ZeroResultGap {
  id: string;
  searchQuery: string;
  query?: string;
  estimatedDomain: string;
  suggestedDomain?: string;
  volume7d: number;
  count?: number;
  domainBadgeClass?: string;
}

export interface EditQueueItem {
  id: string;
  term: string;
  proposedTranslation?: string;
  note?: string;
  author: string;
  authorInitials: string;
  authorCert: string;
  status: "pending" | "approved" | "rejected";
}

export interface CourtroomHotspot {
  id: number;
  title: string;
  titleSpa: string;
  topPct: string;
  leftPct: string;
  description: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: "approval" | "suggestion" | "system" | "resource";
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: "Terminology Issue" | "Account & Permissions" | "System Bug" | "Feature Request";
  priority: "Low" | "Medium" | "High" | "Urgent";
  description: string;
  status: "Open" | "In Progress" | "Resolved";
  createdAt: string;
  userEmail?: string;
  adminEmail?: string;
  copySentToUser?: boolean;
  responses?: { author: string; message: string; timestamp: string }[];
}

export interface NewsArticle {
  id: string;
  title: string;
  titleSpa: string;
  summary: string;
  summarySpa: string;
  date: string;
  author: string;
  category: string;
  readTime: string;
}

export interface InterpreterResource {
  id: string;
  title: string;
  titleSpa: string;
  category: "Ethics & Standards" | "Healthcare & Medical" | "Legal & Courtroom" | "Technology & RSI" | "Terminology & Cheat Sheets";
  categorySpa?: string;
  type: string; // e.g. "PDF Guide", "Standard Specification", "Reference Manual", "Quick Reference", "Policy Protocol"
  typeSpa?: string;
  icon: string;
  issuingBody: string;
  yearOrVersion: string;
  description: string;
  descriptionSpa: string;
  externalUrl?: string;
  fileSizeOrFormat?: string;
  uploadedBy?: string;
  uploadedAt?: string;
}

export interface MorphemeExample {
  compoundWord: string;
  compoundWordSpa: string;
  breakdown: string;
  definitionEng: string;
  definitionSpa: string;
}

export interface MorphemeItem {
  id: string;
  type: "prefix" | "root" | "suffix";
  morpheme: string;
  origin?: "Greek" | "Latin" | "Old English" | "Anglo-Norman";
  domain: "Medical" | "Legal" | "Financial" | "Technical" | "General";
  meaningEng: string;
  meaningSpa: string;
  examples: MorphemeExample[];
  notes?: string;
  notesSpa?: string;
}

export interface AcronymItem {
  id: string;
  acronym: string;
  domain: "Medical" | "Legal" | "Interpreting & RSI" | "Financial & Business" | "Government & Social";
  expansionEng: string;
  expansionSpa: string;
  definitionEng: string;
  definitionSpa: string;
  contextUsageEng?: string;
  contextUsageSpa?: string;
  caution?: string;
  cautionSpa?: string;
}

