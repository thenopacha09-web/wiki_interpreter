import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "./firebase";
import {
  Term,
  CommunitySuggestion,
  ZeroResultGap,
  EditQueueItem,
  SupportTicket,
  InterpreterResource,
  NotificationItem,
  User,
} from "../types";

// Collection Names
const COLLECTIONS = {
  TERMS: "terms",
  USERS: "users",
  FAVORITES: "favorites",
  EDIT_QUEUE: "edit_queue",
  SUPPORT_TICKETS: "support_tickets",
  ZERO_RESULT_GAPS: "zero_result_gaps",
  RESOURCES: "resources",
  NOTIFICATIONS: "notifications",
};

/**
 * Persistence service supporting both Cloud Firestore and local client persistence.
 */
export const DatabaseService = {
  // Check if live cloud sync is active
  isCloudActive(): boolean {
    return isFirebaseConfigured && !!db;
  },

  // Save user profile
  async saveUserProfile(user: User): Promise<void> {
    try {
      if (this.isCloudActive() && user.id) {
        const userRef = doc(db, COLLECTIONS.USERS, user.id);
        await setDoc(userRef, {
          ...user,
          lastSeenAt: new Date().toISOString(),
        }, { merge: true });
      }
    } catch (err) {
      console.warn("Cloud saveUserProfile error:", err);
    }
  },

  // Load all terms from Cloud Firestore if available
  async loadAllTerms(): Promise<Term[] | null> {
    if (!this.isCloudActive()) return null;
    try {
      const q = query(collection(db, COLLECTIONS.TERMS), limit(5000));
      const snap = await getDocs(q);
      if (snap.empty) return null;
      const terms: Term[] = [];
      snap.forEach((docSnap) => {
        terms.push(docSnap.data() as Term);
      });
      return terms;
    } catch (err) {
      console.warn("Cloud loadAllTerms error, reading from local storage:", err);
      return null;
    }
  },

  // Save or update a single term
  async saveTerm(term: Term): Promise<void> {
    try {
      if (this.isCloudActive()) {
        const termRef = doc(db, COLLECTIONS.TERMS, term.id);
        await setDoc(termRef, {
          ...term,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }
    } catch (err) {
      console.warn("Cloud saveTerm error, fell back to local cache:", err);
    }
  },

  // Save multiple terms (bulk import / seed) using chunked batch writes
  async saveTermsBulk(terms: Term[]): Promise<void> {
    if (!this.isCloudActive() || terms.length === 0) return;
    try {
      const chunkSize = 400; // Firestore allows up to 500 ops per batch
      for (let i = 0; i < terms.length; i += chunkSize) {
        const chunk = terms.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        for (const term of chunk) {
          const termRef = doc(db, COLLECTIONS.TERMS, term.id);
          batch.set(termRef, { ...term, updatedAt: new Date().toISOString() }, { merge: true });
        }
        await batch.commit();
      }
    } catch (err) {
      console.warn("Cloud saveTermsBulk error:", err);
    }
  },

  // Save or update a Support / Editorial Ticket
  async saveSupportTicket(ticket: SupportTicket): Promise<void> {
    try {
      if (this.isCloudActive()) {
        const ticketRef = doc(db, COLLECTIONS.SUPPORT_TICKETS, ticket.id);
        await setDoc(ticketRef, {
          ...ticket,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }
    } catch (err) {
      console.warn("Cloud saveSupportTicket fallback to local:", err);
    }
  },

  // Save or update an Edit Suggestion
  async saveSuggestion(suggestion: CommunitySuggestion): Promise<void> {
    try {
      if (this.isCloudActive()) {
        const sugRef = doc(db, COLLECTIONS.EDIT_QUEUE, suggestion.id);
        await setDoc(sugRef, {
          ...suggestion,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }
    } catch (err) {
      console.warn("Cloud saveSuggestion fallback to local:", err);
    }
  },

  // Save or update an Industry Standard / Resource
  async saveResource(resource: InterpreterResource): Promise<void> {
    try {
      if (this.isCloudActive()) {
        const resRef = doc(db, COLLECTIONS.RESOURCES, resource.id);
        await setDoc(resRef, {
          ...resource,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }
    } catch (err) {
      console.warn("Cloud saveResource fallback to local:", err);
    }
  },

  // Delete a resource from cloud
  async deleteResource(id: string): Promise<void> {
    try {
      if (this.isCloudActive()) {
        const resRef = doc(db, COLLECTIONS.RESOURCES, id);
        await deleteDoc(resRef);
      }
    } catch (err) {
      console.warn("Cloud deleteResource fallback to local:", err);
    }
  },

  // Save user favorites collection
  async saveUserFavorites(userId: string, favoriteTermIds: string[]): Promise<void> {
    try {
      if (this.isCloudActive() && userId) {
        const favRef = doc(db, COLLECTIONS.USERS, userId, COLLECTIONS.FAVORITES, "default");
        await setDoc(favRef, {
          termIds: favoriteTermIds,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }
    } catch (err) {
      console.warn("Cloud saveUserFavorites fallback to local:", err);
    }
  },
};
