import { CRMDatabase } from '../types';

/**
 * CRM Storage Service
 * -------------------
 * Manages user session identifiers and client-side persistence.
 * All core domain entities (Clients, Policies, Renewals, Insurers, etc.)
 * are fetched dynamically and synchronized exclusively with the NestJS / PostgreSQL backend.
 */

const SESSION_STORAGE_KEY = 'insadv_crm_session_v1';

export function buildEmptyDatabase(): CRMDatabase {
  return {
    users: [],
    clients: [],
    familyMembers: [],
    insurers: [],
    products: [],
    policies: [],
    renewals: [],
    renewalComparisons: [],
    claims: [],
    documents: [],
    staff: [],
    tasks: [],
    communications: [],
    commissions: [],
    expenses: [],
    notifications: [],
    activities: [],
    settings: {
      businessName: 'Sharma & Associates Insurance Advisory',
      advisorLicenseNo: 'IRDAI-ARN-2026-9901',
      email: 'advisory@insadv.in',
      phone: '+91 98200 12345',
      address: 'Suite 502, Nariman Point, Mumbai 400021',
      defaultLanguage: 'English',
      reminderScheduleDays: [60, 30, 15, 7, 3, 0],
      whatsappSimulatedEnabled: true,
      emailRemindersSimulatedEnabled: true,
      notifyOnOverdueRenewals: true,
      notifyOnClaimUpdate: true,
      notifyOnDocumentUpload: true,
      clientPortalPreviewEnabled: true,
    },
  };
}

export const storageService = {
  loadDatabase(): CRMDatabase {
    // Purge legacy mock data cache from localStorage so it never contaminates real backend data
    try {
      localStorage.removeItem('insadv_crm_db_v1');
    } catch {
      // ignore
    }
    return buildEmptyDatabase();
  },

  saveDatabase(_db: CRMDatabase): void {
    // No-op: Data is directly managed and synchronized with the PostgreSQL backend
  },

  resetDatabase(): CRMDatabase {
    try {
      localStorage.removeItem('insadv_crm_db_v1');
    } catch {
      // ignore
    }
    return buildEmptyDatabase();
  },

  loadSessionUserId(): string | null {
    try {
      return localStorage.getItem(SESSION_STORAGE_KEY) || sessionStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      return null;
    }
  },

  saveSessionUserId(userId: string, rememberMe: boolean): void {
    try {
      if (rememberMe) {
        localStorage.setItem(SESSION_STORAGE_KEY, userId);
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } else {
        sessionStorage.setItem(SESSION_STORAGE_KEY, userId);
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  },

  clearSession(): void {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem('insadv_auth_token');
    } catch {
      // ignore
    }
  },
};
