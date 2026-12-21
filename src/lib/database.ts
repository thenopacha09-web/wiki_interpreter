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
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "./firebase";
import {
  deleteGlossaryTerm,
  fetchGlossaryTerms,
  saveGlossaryTerm,
  saveGlossaryTerms,
} from "./authClient";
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

  // Load shared terms through the authenticated server API backed by Firestore.
  async loadAllTerms(): Promise<Term[]> {
    return fetchGlossaryTerms();
  },

  // Save or update a single term
  async saveTerm(term: Term): Promise<void> {
    await saveGlossaryTerm(term);
  },

  // Bulk writes are chunked by the server to stay within Firestore batch limits.
  async saveTermsBulk(
    terms: Term[]
  ): Promise<{ ok: boolean; count: number; updatedAt: string }> {
    return saveGlossaryTerms(terms);
  },

  async deleteTerm(id: string): Promise<void> {
    await deleteGlossaryTerm(id);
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
