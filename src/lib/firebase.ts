import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getAuth,
  Auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInAnonymously,
  User as FirebaseUser,
} from "firebase/auth";
import {
  getFirestore,
  Firestore,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
} from "firebase/firestore";

// Safe environment access
const env = (import.meta as any).env || {};

// Firebase Configuration from Environment Variables or Fallback Defaults
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || "AIzaSyBetaTierKeyMock1234567890",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "maestro-interpreter-beta.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "maestro-interpreter-beta",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "maestro-interpreter-beta.appspot.com",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1029384756",
  appId: env.VITE_FIREBASE_APP_ID || "1:1029384756:web:abcdef123456",
};

// Check if valid Firebase credentials are provided
export const isFirebaseConfigured = Boolean(
  env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID
);

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

try {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (err) {
  console.warn("Firebase initialization warning (running in hybrid offline-first mode):", err);
}

export { app, auth, db };

// Beta Tier Quota Configuration & Limits
export interface BetaTierQuota {
  tierName: "Beta Free Tier" | "Admin Unrestricted";
  maxDailyAiQueries: number;
  maxCustomTerms: number;
  maxDailySearches: number;
  maxPendingProposals: number;
  usedAiQueries: number;
  usedCustomTerms: number;
  usedSearches: number;
  usedProposals: number;
  resetDate: string;
}

export const BETA_TIER_LIMITS = {
  maxDailyAiQueries: 30,
  maxCustomTerms: 50,
  maxDailySearches: 200,
  maxPendingProposals: 15,
};

const BETA_USAGE_KEY = "maestro_beta_quota_usage";

export function getLocalBetaQuota(isAdmin: boolean = false): BetaTierQuota {
  const todayStr = new Date().toISOString().split("T")[0];
  const saved = localStorage.getItem(BETA_USAGE_KEY);
  let parsed = {
    date: todayStr,
    aiQueries: 0,
    customTerms: 0,
    searches: 0,
    proposals: 0,
  };

  if (saved) {
    try {
      const data = JSON.parse(saved);
      if (data.date === todayStr) {
        parsed = data;
      }
    } catch {
      // ignore
    }
  }

  if (isAdmin) {
    return {
      tierName: "Admin Unrestricted",
      maxDailyAiQueries: 9999,
      maxCustomTerms: 9999,
      maxDailySearches: 9999,
      maxPendingProposals: 9999,
      usedAiQueries: parsed.aiQueries,
      usedCustomTerms: parsed.customTerms,
      usedSearches: parsed.searches,
      usedProposals: parsed.proposals,
      resetDate: todayStr,
    };
  }

  return {
    tierName: "Beta Free Tier",
    maxDailyAiQueries: BETA_TIER_LIMITS.maxDailyAiQueries,
    maxCustomTerms: BETA_TIER_LIMITS.maxCustomTerms,
    maxDailySearches: BETA_TIER_LIMITS.maxDailySearches,
    maxPendingProposals: BETA_TIER_LIMITS.maxPendingProposals,
    usedAiQueries: parsed.aiQueries,
    usedCustomTerms: parsed.customTerms,
    usedSearches: parsed.searches,
    usedProposals: parsed.proposals,
    resetDate: todayStr,
  };
}

export function recordBetaUsage(type: "ai" | "term" | "search" | "proposal"): boolean {
  const todayStr = new Date().toISOString().split("T")[0];
  const saved = localStorage.getItem(BETA_USAGE_KEY);
  let current = {
    date: todayStr,
    aiQueries: 0,
    customTerms: 0,
    searches: 0,
    proposals: 0,
  };

  if (saved) {
    try {
      const data = JSON.parse(saved);
      if (data.date === todayStr) {
        current = data;
      }
    } catch {
      // ignore
    }
  }

  if (type === "ai") current.aiQueries += 1;
  if (type === "term") current.customTerms += 1;
  if (type === "search") current.searches += 1;
  if (type === "proposal") current.proposals += 1;

  localStorage.setItem(BETA_USAGE_KEY, JSON.stringify(current));
  return true;
}
