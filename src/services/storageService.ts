import { CRMDatabase } from '../types';
import usersSeed from '../data/users.json';
import clientsSeed from '../data/clients.json';
import familyMembersSeed from '../data/familyMembers.json';
import insurersSeed from '../data/insurers.json';
import productsSeed from '../data/products.json';
import policiesSeed from '../data/policies.json';
import renewalsSeed from '../data/renewals.json';
import renewalComparisonsSeed from '../data/renewalComparisons.json';
import claimsSeed from '../data/claims.json';
import documentsSeed from '../data/documents.json';
import staffSeed from '../data/staff.json';
import tasksSeed from '../data/tasks.json';
import communicationsSeed from '../data/communications.json';
import commissionsSeed from '../data/commissions.json';
import expensesSeed from '../data/expenses.json';
import notificationsSeed from '../data/notifications.json';
import activitiesSeed from '../data/activities.json';
import settingsSeed from '../data/settings.json';

/**
 * PERN-Ready Prototype Data Service
 * ---------------------------------
 * Currently persists CRM state to browser localStorage seeded from JSON modules.
 * Designed as an isolated repository boundary so each operation can later be
 * swapped to Express.js REST API endpoints backed by PostgreSQL without
 * redesigning React pages or components.
 */

const DB_STORAGE_KEY = 'insadv_crm_db_v1';
const SESSION_STORAGE_KEY = 'insadv_crm_session_v1';

export function buildSeedDatabase(): CRMDatabase {
  return JSON.parse(
    JSON.stringify({
      users: usersSeed,
      clients: clientsSeed,
      familyMembers: familyMembersSeed,
      insurers: insurersSeed,
      products: productsSeed,
      policies: policiesSeed,
      renewals: renewalsSeed,
      renewalComparisons: renewalComparisonsSeed,
      claims: claimsSeed,
      documents: documentsSeed,
      staff: staffSeed,
      tasks: tasksSeed,
      communications: communicationsSeed,
      commissions: commissionsSeed,
      expenses: expensesSeed,
      notifications: notificationsSeed,
      activities: activitiesSeed,
      settings: settingsSeed,
    })
  ) as CRMDatabase;
}

export const storageService = {
  loadDatabase(): CRMDatabase {
    try {
      const raw = localStorage.getItem(DB_STORAGE_KEY);
      if (!raw) {
        const seed = buildSeedDatabase();
        localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw) as Partial<CRMDatabase>;
      const seed = buildSeedDatabase();
      // Merge with seed keys so upgrades never break missing tables
      const merged: CRMDatabase = {
        ...seed,
        ...parsed,
      };
      // Migrate legacy 'Overdue' status/labels cached in localStorage to 'Grace'
      merged.renewals = (merged.renewals || []).map((r) =>
        (r.status as string) === 'Overdue' ? { ...r, status: 'Grace' } : r
      );
      merged.notifications = (merged.notifications || []).map((n) =>
        /overdue/i.test(n.title)
          ? { ...n, title: n.title.replace(/overdue/gi, 'Grace') }
          : n
      );
      merged.communications = (merged.communications || []).map((c) =>
        /overdue/i.test(c.subject)
          ? { ...c, subject: c.subject.replace(/Overdue\s+Grace\s+Period/gi, 'Grace Period').replace(/overdue/gi, 'Grace') }
          : c
      );
      return merged;
    } catch {
      return buildSeedDatabase();
    }
  },

  saveDatabase(db: CRMDatabase): void {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      console.error('Failed to persist CRM database to localStorage:', err);
    }
  },

  resetDatabase(): CRMDatabase {
    const seed = buildSeedDatabase();
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
    } catch {
      // ignore storage quota errors
    }
    return seed;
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
      // ignore storage errors
    }
  },

  clearSession(): void {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  },
};
