import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  ActivityLog,
  CRMDatabase,
  ClaimRecord,
  Client,
  CommissionRecord,
  CommunicationRecord,
  DocumentRecord,
  FamilyMember,
  FinanceRecord,
  Insurer,
  NotificationItem,
  Policy,
  PolicyPeriod,
  Product,
  RenewalComparisonRecord,
  RenewalRecord,
  RenewalStatus,
  StaffMember,
  SystemSettings,
  TaskItem,
} from '../types';
import { storageService, buildEmptyDatabase } from '../services/storageService';
import {
  clientService,
  policyService,
  renewalService,
  claimService,
  catalogService,
  documentService,
  taskService,
  communicationService,
  financeService,
  systemService,
} from '../services';
import { useAuth } from './AuthContext';
import { hasPermission } from '../config/permissions';
import { getTimestampNow } from '../utils/formatters';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

interface CRMContextValue {
  db: CRMDatabase;
  // Role-scoped selectors (RBAC enforced at data access level)
  visibleClients: Client[];
  visibleFamilyMembers: FamilyMember[];
  visiblePolicies: Policy[];
  visibleRenewals: RenewalRecord[];
  visibleComparisons: RenewalComparisonRecord[];
  visibleClaims: ClaimRecord[];
  visibleDocuments: DocumentRecord[];
  visibleTasks: TaskItem[];
  visibleCommunications: CommunicationRecord[];
  visibleNotifications: NotificationItem[];
  visibleActivities: ActivityLog[];
  unreadNotificationCount: number;

  // Lookup helpers
  getClientName: (clientId?: string) => string;
  getInsurerName: (insurerId?: string) => string;
  getProductName: (productId?: string) => string;
  getStaffName: (staffId?: string) => string;
  canAccessClient: (clientId: string) => boolean;
  canAccessPolicy: (policyId: string) => boolean;

  // CRUD Mutators (RBAC enforced inside every mutator)
  addClient: (payload: Omit<Client, 'id' | 'clientCode' | 'createdAt'>) => Client | null;
  updateClient: (id: string, updates: Partial<Client>) => boolean;
  deleteClient: (id: string) => boolean;

  addFamilyMember: (payload: Omit<FamilyMember, 'id' | 'createdAt'>) => Promise<FamilyMember | null> | FamilyMember | null;
  updateFamilyMember: (id: string, updates: Partial<FamilyMember>) => Promise<boolean> | boolean;
  deleteFamilyMember: (id: string) => Promise<boolean> | boolean;
  promoteFamilyMemberToClient: (memberId: string) => Promise<Client | null> | Client | null;

  addPolicy: (payload: Omit<Policy, 'id' | 'createdAt'>) => Policy | null;
  updatePolicy: (id: string, updates: Partial<Policy>) => boolean;
  deletePolicy: (id: string) => boolean;
  completePolicyRenewal: (renewalId: string, newExpiryDate: string, newPremium: number, notes?: string) => boolean;

  updateRenewal: (id: string, updates: Partial<RenewalRecord>) => boolean;
  addRenewalComparisons: (records: Omit<RenewalComparisonRecord, 'id'>[]) => void;
  updateRenewalComparison: (id: string, updates: Partial<RenewalComparisonRecord>) => boolean;

  addClaim: (payload: Omit<ClaimRecord, 'id' | 'claimNumber'>) => ClaimRecord | null;
  updateClaim: (id: string, updates: Partial<ClaimRecord>) => boolean;

  addInsurer: (payload: Omit<Insurer, 'id'>) => Insurer | null;
  updateInsurer: (id: string, updates: Partial<Insurer>) => boolean;

  addProduct: (payload: Omit<Product, 'id'>) => Promise<Product | null> | Product | null;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<boolean> | boolean;

  addDocument: (payload: Omit<DocumentRecord, 'id' | 'uploadedAt'>) => DocumentRecord | null;
  updateDocument: (id: string, updates: Partial<DocumentRecord>) => boolean;
  deleteDocument: (id: string) => boolean;

  addStaff: (payload: Omit<StaffMember, 'id'>) => StaffMember | null;
  updateStaff: (id: string, updates: Partial<StaffMember>) => boolean;
  reassignStaffRecords: (fromStaffId: string, toStaffId: string, entity: 'clients' | 'policies' | 'renewals' | 'claims') => boolean;

  addTask: (payload: Omit<TaskItem, 'id' | 'createdAt'>) => TaskItem | null;
  updateTask: (id: string, updates: Partial<TaskItem>) => boolean;
  deleteTask: (id: string) => boolean;

  addCommunication: (payload: Omit<CommunicationRecord, 'id' | 'dateTime'>) => CommunicationRecord | null;

  addCommission: (payload: Omit<CommissionRecord, 'id'>) => CommissionRecord | null;
  updateCommission: (id: string, updates: Partial<CommissionRecord>) => boolean;

  addFinanceRecord: (payload: Omit<FinanceRecord, 'id'>) => Promise<FinanceRecord | null> | FinanceRecord | null;
  updateFinanceRecord: (id: string, updates: Partial<FinanceRecord>) => boolean;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  updateSettings: (updates: Partial<SystemSettings>) => boolean;
  resetDemoData: () => boolean;
  refreshData: () => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
}

const CRMContext = createContext<CRMContextValue | undefined>(undefined);

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const CRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [db, setDb] = useState<CRMDatabase>(() => buildEmptyDatabase());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Synchronize with live backend API when authenticated
  const refreshData = useCallback(async () => {
    try {
      const [
        clientsRes,
        familyRes,
        policiesRes,
        renewalsRes,
        insurersRes,
        productsRes,
        claimsRes,
        documentsRes,
        tasksRes,
        notificationsRes,
        settingsRes,
      ] = await Promise.allSettled([
        clientService.getAll(),
        clientService.getFamilyMembers(),
        policyService.getAll(),
        renewalService.getAll(),
        catalogService.getInsurers(),
        catalogService.getProducts(),
        claimService.getAll(),
        documentService.getAll(),
        taskService.getAll(),
        systemService.getNotifications(),
        systemService.getSettings(),
      ]);

      setDb((prev) => ({
        ...prev,
        clients: clientsRes.status === 'fulfilled' && Array.isArray(clientsRes.value) ? clientsRes.value : prev.clients,
        familyMembers: familyRes.status === 'fulfilled' && Array.isArray(familyRes.value) ? familyRes.value : prev.familyMembers,
        policies: policiesRes.status === 'fulfilled' && Array.isArray(policiesRes.value) ? policiesRes.value : prev.policies,
        renewals: renewalsRes.status === 'fulfilled' && Array.isArray(renewalsRes.value) ? renewalsRes.value : prev.renewals,
        insurers: insurersRes.status === 'fulfilled' && Array.isArray(insurersRes.value) ? insurersRes.value : prev.insurers,
        products: productsRes.status === 'fulfilled' && Array.isArray(productsRes.value) ? productsRes.value : prev.products,
        claims: claimsRes.status === 'fulfilled' && Array.isArray(claimsRes.value) ? claimsRes.value : prev.claims,
        documents: documentsRes.status === 'fulfilled' && Array.isArray(documentsRes.value) ? documentsRes.value : prev.documents,
        tasks: tasksRes.status === 'fulfilled' && Array.isArray(tasksRes.value) ? tasksRes.value : prev.tasks,
        notifications: notificationsRes.status === 'fulfilled' && Array.isArray(notificationsRes.value) ? notificationsRes.value : prev.notifications,
        settings: settingsRes.status === 'fulfilled' && settingsRes.value ? { ...prev.settings, ...settingsRes.value } : prev.settings,
      }));
    } catch (err) {
      console.warn('Backend sync failed:', err);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('insadv_auth_token');
    if (!token) return;
    refreshData();
  }, [user, refreshData]);

  const commitDb = useCallback(
    (updater: (prev: CRMDatabase) => CRMDatabase, activity?: Omit<ActivityLog, 'id' | 'timestamp' | 'relativeTime' | 'actorName' | 'actorRole' | 'actorStaffId'>) => {
      setDb((prev) => {
        let next = updater(prev);
        if (activity && user) {
          const entry: ActivityLog = {
            id: uid('act'),
            ...activity,
            actorName: user.name,
            actorRole: user.role,
            actorStaffId: user.staffId,
            timestamp: getTimestampNow(),
            relativeTime: 'Just now',
          };
          next = {
            ...next,
            activities: [entry, ...next.activities],
          };
        }
        storageService.saveDatabase(next);
        return next;
      });
    },
    [user]
  );

  // Role-scoped data visibility (RBAC enforced at data access layer)
  const visibleClients = useMemo(() => {
    if (!user) return [];
    if (user.role === 'admin') return db.clients;
    if (user.role === 'staff') return db.clients.filter((c) => c.assignedStaffId === user.staffId);
    if (user.role === 'client') return db.clients.filter((c) => c.id === user.clientId);
    return [];
  }, [db.clients, user]);

  const visibleClientIds = useMemo(() => new Set(visibleClients.map((c) => c.id)), [visibleClients]);

  const visibleFamilyMembers = useMemo(() => {
    if (!user) return [];
    if (user.role === 'admin') return db.familyMembers;
    return db.familyMembers.filter((fm) => visibleClientIds.has(fm.primaryClientId));
  }, [db.familyMembers, user, visibleClientIds]);

  const visiblePolicies = useMemo(() => {
    if (!user) return [];
    if (user.role === 'admin') return db.policies;
    if (user.role === 'staff') {
      return db.policies.filter(
        (p) => p.assignedStaffId === user.staffId || visibleClientIds.has(p.clientId)
      );
    }
    if (user.role === 'client') {
      return db.policies.filter((p) => p.clientId === user.clientId);
    }
    return [];
  }, [db.policies, user, visibleClientIds]);

  const visibleRenewals = useMemo(() => {
    if (!user) return [];
    const renewalPolicyIds = new Set(db.renewals.map((r) => r.policyId));
    const now = new Date().getTime();
    const synthesizedRenewals: RenewalRecord[] = db.policies
      .filter((p) => {
        if (renewalPolicyIds.has(p.id) || p.status === 'Cancelled' || p.status === 'Lapsed' || !p.expiryDate) {
          return false;
        }
        const daysToExpiry = Math.ceil((new Date(p.expiryDate).getTime() - now) / (1000 * 60 * 60 * 24));
        return daysToExpiry <= 60;
      })
      .map((p) => {
        const daysToExpiry = Math.ceil(
          (new Date(p.expiryDate).getTime() - now) / (1000 * 60 * 60 * 24)
        );
        let status: RenewalStatus = 'Upcoming';
        let reminderStage = '60 Days';
        if (daysToExpiry <= 0) {
          status = 'Grace';
          reminderStage = 'Grace Period';
        } else if (daysToExpiry <= 3) {
          reminderStage = `${daysToExpiry} Day(s) — Urgent`;
        } else if (daysToExpiry <= 15) {
          reminderStage = '15 Days';
        } else if (daysToExpiry <= 30) {
          reminderStage = '30 Days';
        }
        return {
          id: `ren-${p.id}`,
          policyId: p.id,
          policyNumber: p.policyNumber,
          clientId: p.clientId,
          insurerId: p.insurerId,
          category: p.category,
          expiryDate: p.expiryDate,
          previousPremium: p.totalPremium || p.premium || 0,
          renewalPremium: p.totalPremium || p.premium || 0,
          status,
          assignedStaffId: p.assignedStaffId || 'staff-2',
          reminderStage,
          lastFollowUpDate: '',
          followUpNotes: 'Auto-detected expiring policy',
        };
      });

    const combined = [...db.renewals, ...synthesizedRenewals].filter((r) => {
      if (r.status !== 'Upcoming') return true;
      const days = Math.ceil((new Date(r.expiryDate).getTime() - now) / (1000 * 60 * 60 * 24));
      return days <= 60;
    });

    if (user.role === 'admin') return combined;
    if (user.role === 'staff') {
      return combined.filter(
        (r) => r.assignedStaffId === user.staffId || visibleClientIds.has(r.clientId)
      );
    }
    if (user.role === 'client') {
      return combined.filter((r) => r.clientId === user.clientId);
    }
    return [];
  }, [db.renewals, db.policies, user, visibleClientIds]);

  const visibleComparisons = useMemo(() => {
    if (!user) return [];
    if (user.role === 'admin') return db.renewalComparisons;
    if (user.role === 'staff') {
      return db.renewalComparisons.filter((rc) => rc.assignedStaffId === user.staffId);
    }
    return [];
  }, [db.renewalComparisons, user]);

  const visibleClaims = useMemo(() => {
    if (!user) return [];
    if (user.role === 'admin') return db.claims;
    if (user.role === 'staff') {
      return db.claims.filter(
        (c) => c.assignedStaffId === user.staffId || visibleClientIds.has(c.clientId)
      );
    }
    if (user.role === 'client') {
      return db.claims.filter((c) => c.clientId === user.clientId);
    }
    return [];
  }, [db.claims, user, visibleClientIds]);

  const visibleDocuments = useMemo(() => {
    if (!user) return [];
    if (user.role === 'admin') return db.documents;
    if (user.role === 'staff') {
      return db.documents.filter(
        (d) =>
          d.category !== 'Legal / Business' &&
          d.category !== 'Financial / Bank' &&
          (!d.clientId || visibleClientIds.has(d.clientId))
      );
    }
    if (user.role === 'client') {
      return db.documents.filter((d) => d.clientId === user.clientId && d.isClientVisible);
    }
    return [];
  }, [db.documents, user, visibleClientIds]);

  const visibleTasks = useMemo(() => {
    if (!user) return [];
    if (user.role === 'admin') return db.tasks;
    if (user.role === 'staff') return db.tasks.filter((t) => t.assignedStaffId === user.staffId);
    return [];
  }, [db.tasks, user]);

  const visibleCommunications = useMemo(() => {
    if (!user) return [];
    if (user.role === 'admin') return db.communications;
    if (user.role === 'staff') {
      return db.communications.filter(
        (c) => c.loggedByStaffId === user.staffId || visibleClientIds.has(c.clientId)
      );
    }
    return [];
  }, [db.communications, user, visibleClientIds]);

  const visibleNotifications = useMemo(() => {
    if (!user) return [];
    return db.notifications.filter((n) => {
      if (n.targetUserId) return n.targetUserId === user.id;
      return n.targetRole === 'all' || n.targetRole === user.role;
    });
  }, [db.notifications, user]);

  const unreadNotificationCount = useMemo(
    () => visibleNotifications.filter((n) => !n.read).length,
    [visibleNotifications]
  );

  const visibleActivities = useMemo(() => {
    if (!user) return [];
    if (user.role === 'admin') return db.activities;
    if (user.role === 'staff') {
      return db.activities.filter(
        (a) => a.actorStaffId === user.staffId || (a.clientId && visibleClientIds.has(a.clientId))
      );
    }
    if (user.role === 'client') {
      return db.activities.filter((a) => a.clientId === user.clientId);
    }
    return [];
  }, [db.activities, user, visibleClientIds]);

  // Lookups
  const getClientName = useCallback(
    (clientId?: string) => db.clients.find((c) => c.id === clientId)?.name || '—',
    [db.clients]
  );
  const getInsurerName = useCallback(
    (insurerId?: string) => db.insurers.find((i) => i.id === insurerId)?.name || '—',
    [db.insurers]
  );
  const getProductName = useCallback(
    (productId?: string) => db.products.find((p) => p.id === productId)?.name || '—',
    [db.products]
  );
  const getStaffName = useCallback(
    (staffId?: string) => db.staff.find((s) => s.id === staffId)?.name || 'Unassigned',
    [db.staff]
  );

  const canAccessClient = useCallback(
    (clientId: string) => {
      if (user?.role === 'admin') return true;
      return visibleClients.some((c) => c.id === clientId);
    },
    [user?.role, visibleClients]
  );

  const canAccessPolicy = useCallback(
    (policyId: string) => visiblePolicies.some((p) => p.id === policyId),
    [visiblePolicies]
  );

  // Mutators
  const addClient = useCallback(
    (payload: Omit<Client, 'id' | 'clientCode' | 'createdAt'>) => {
      if (!hasPermission(user?.role, 'clients:create')) {
        showToast('Permission denied: cannot create clients.', 'error');
        return null;
      }
      const nextNum = 1001 + db.clients.length;
      const newClient: Client = {
        ...payload,
        id: uid('client'),
        clientCode: `CL-${nextNum}`,
        assignedStaffId:
          user?.role === 'staff' && user.staffId ? user.staffId : payload.assignedStaffId || 'staff-2',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      commitDb(
        (prev) => ({ ...prev, clients: [newClient, ...prev.clients] }),
        {
          title: 'New client added',
          description: `${user?.name} added client — ${newClient.name} (${newClient.clientCode})`,
          clientId: newClient.id,
          module: 'Clients',
        }
      );
      // Sync with live backend API
      clientService
        .create(newClient)
        .then((savedClient) => {
          if (savedClient && savedClient.id) {
            setDb((prev) => ({
              ...prev,
              clients: prev.clients.map((c) =>
                c.id === newClient.id
                  ? {
                    ...c,
                    id: savedClient.id,
                    clientCode: savedClient.clientCode || c.clientCode,
                    familyGroupId: savedClient.familyGroupId || c.familyGroupId,
                  }
                  : c
              ),
              familyMembers: prev.familyMembers.map((fm) =>
                fm.primaryClientId === newClient.id
                  ? { ...fm, primaryClientId: savedClient.id, familyGroupId: savedClient.familyGroupId || fm.familyGroupId }
                  : fm
              ),
              documents: prev.documents.map((d) =>
                d.clientId === newClient.id ? { ...d, clientId: savedClient.id } : d
              ),
              policies: prev.policies.map((p) =>
                p.clientId === newClient.id ? { ...p, clientId: savedClient.id } : p
              ),
            }));
          }
        })
        .catch((err) => {
          console.warn('Backend sync for client creation deferred:', err.message);
        });
      showToast(`Client ${newClient.name} created successfully.`);
      return newClient;
    },
    [user, db.clients.length, commitDb, showToast]
  );

  const updateClient = useCallback(
    (id: string, updates: Partial<Client>) => {
      const canEdit =
        hasPermission(user?.role, 'clients:edit') ||
        (user?.role === 'client' && user.clientId === id && hasPermission(user.role, 'profile:edit_own'));
      if (!canEdit || !canAccessClient(id)) {
        showToast('Permission denied: cannot update this client record.', 'error');
        return false;
      }
      // Restrict client self-service editable fields
      const safeUpdates =
        user?.role === 'client'
          ? {
            phone: updates.phone,
            whatsappNumber: updates.whatsappNumber,
            address: updates.address,
            city: updates.city,
            state: updates.state,
            pincode: updates.pincode,
            preferredLanguage: updates.preferredLanguage,
          }
          : updates;
      const filteredUpdates = Object.fromEntries(
        Object.entries(safeUpdates).filter(([, v]) => v !== undefined)
      ) as Partial<Client>;

      const targetName = getClientName(id);
      commitDb(
        (prev) => ({
          ...prev,
          clients: prev.clients.map((c) => (c.id === id ? { ...c, ...filteredUpdates } : c)),
        }),
        {
          title: 'Client details updated',
          description: `Updated profile details for ${targetName}`,
          clientId: id,
          module: 'Clients',
        }
      );
      // Sync with live backend API
      clientService.update(id, filteredUpdates).catch((err) => {
        console.warn('Backend sync for client update deferred:', err.message);
      });
      showToast('Client details updated.');
      return true;
    },
    [user, canAccessClient, getClientName, commitDb, showToast]
  );

  const deleteClient = useCallback(
    (id: string) => {
      if (!hasPermission(user?.role, 'clients:delete')) {
        showToast('Permission denied: only Admins can delete clients.', 'error');
        return false;
      }
      const targetName = getClientName(id);
      commitDb(
        (prev) => ({
          ...prev,
          clients: prev.clients.filter((c) => c.id !== id),
        }),
        {
          title: 'Client record deleted',
          description: `Removed client record — ${targetName}`,
          module: 'Clients',
        }
      );
      // Sync with live backend API
      clientService.delete(id).catch((err) => {
        console.warn('Backend sync for client deletion deferred:', err.message);
      });
      showToast(`Client ${targetName} removed.`, 'info');
      return true;
    },
    [user, getClientName, commitDb, showToast]
  );

  const addFamilyMember = useCallback(
    async (payload: Omit<FamilyMember, 'id' | 'createdAt'>) => {
      const canAccess =
        user?.role === 'admin' ||
        canAccessClient(payload.primaryClientId) ||
        db.clients.some((c) => c.id === payload.primaryClientId);

      if (!hasPermission(user?.role, 'family:manage') || !canAccess) {
        showToast('Permission denied: cannot add family member.', 'error');
        return null;
      }

      let member: FamilyMember = {
        ...payload,
        id: uid('fm'),
        createdAt: new Date().toISOString().slice(0, 10),
      };

      // Call backend API if primaryClientId is a valid UUID
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.primaryClientId);
      if (isUuid) {
        try {
          const res = await clientService.addFamilyMember(payload);
          if (res && res.id) {
            member = { ...member, ...res };
          }
        } catch (err: any) {
          console.warn('Backend sync for family member deferred:', err?.message);
        }
      }

      commitDb(
        (prev) => ({ ...prev, familyMembers: [member, ...prev.familyMembers] }),
        {
          title: 'Family member added',
          description: `Added ${member.name} (${member.relationship}) to ${getClientName(member.primaryClientId)}'s family`,
          clientId: member.primaryClientId,
          module: 'Clients',
        }
      );
      showToast(`Added ${member.name} to family records.`);
      return member;
    },
    [user, canAccessClient, db.clients, getClientName, commitDb, showToast]
  );

  const updateFamilyMember = useCallback(
    async (id: string, updates: Partial<FamilyMember>) => {
      if (!hasPermission(user?.role, 'family:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
      if (isUuid) {
        try {
          await clientService.updateFamilyMember(id, updates);
        } catch (err: any) {
          console.warn('Backend update for family member deferred:', err?.message);
        }
      }

      commitDb(
        (prev) => ({
          ...prev,
          familyMembers: prev.familyMembers.map((fm) => (fm.id === id ? { ...fm, ...updates } : fm)),
        }),
        {
          title: 'Family member updated',
          description: `Updated family member record ${updates.name || id}`,
          module: 'Clients',
        }
      );
      showToast('Family member updated.');
      return true;
    },
    [user, commitDb, showToast]
  );

  const deleteFamilyMember = useCallback(
    async (id: string) => {
      if (!hasPermission(user?.role, 'family:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
      if (isUuid) {
        try {
          await clientService.deleteFamilyMember(id);
        } catch (err: any) {
          console.warn('Backend removal for family member deferred:', err?.message);
        }
      }

      commitDb((prev) => ({
        ...prev,
        familyMembers: prev.familyMembers.filter((fm) => fm.id !== id),
      }));
      showToast('Family member removed.', 'info');
      return true;
    },
    [user, commitDb, showToast]
  );

  const promoteFamilyMemberToClient = useCallback(
    async (memberId: string) => {
      if (!hasPermission(user?.role, 'clients:create')) {
        showToast('Permission denied.', 'error');
        return null;
      }
      const member = db.familyMembers.find((f) => f.id === memberId);
      if (!member) return null;
      const primary = db.clients.find((c) => c.id === member.primaryClientId);

      let createdClient: Client | null = null;
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(memberId);

      if (isUuid) {
        try {
          const res: any = await clientService.promoteFamilyMember(memberId);
          if (res && res.newClient) {
            createdClient = res.newClient;
          } else if (res && res.newClientId) {
            createdClient = {
              id: res.newClientId,
              clientCode: res.clientCode || `CL-${1001 + db.clients.length}`,
              name: member.name,
              email: member.email || `${member.name.toLowerCase().replace(/\s+/g, '.')}@example.in`,
              phone: member.phone || primary?.phone || '+91 99999 99999',
              whatsappNumber: member.phone || primary?.whatsappNumber || '+91 99999 99999',
              dob: member.dob,
              gender: member.gender,
              panNumber: '',
              aadhaarMasked: '',
              address: primary?.address || '',
              city: primary?.city || 'Mumbai',
              state: primary?.state || 'Maharashtra',
              pincode: primary?.pincode || '400001',
              kycStatus: member.kycStatus,
              status: 'Active',
              assignedStaffId: primary?.assignedStaffId || user?.staffId || 'staff-2',
              referralSource: `Promoted Family Member (${primary?.name || 'Family'})`,
              familyGroupId: member.familyGroupId,
              preferredLanguage: primary?.preferredLanguage || 'English',
              notes: `Promoted from family member record (${member.id}) while retaining earlier coverage history.`,
              createdAt: new Date().toISOString().slice(0, 10),
            };
          }
        } catch (err: any) {
          console.error('Error promoting family member via backend API:', err);
          showToast(err?.response?.data?.message || err?.message || 'Failed to promote family member in backend.', 'error');
          return null;
        }
      }

      if (!createdClient) {
        const nextNum = 1001 + db.clients.length;
        createdClient = {
          id: uid('client'),
          clientCode: `CL-${nextNum}`,
          name: member.name,
          email: member.email || `${member.name.toLowerCase().replace(/\s+/g, '.')}@example.in`,
          phone: member.phone || primary?.phone || '+91 98000 00000',
          whatsappNumber: member.phone || primary?.whatsappNumber || '+91 98000 00000',
          dob: member.dob,
          gender: member.gender,
          panNumber: '',
          aadhaarMasked: '',
          address: primary?.address || '',
          city: primary?.city || 'Mumbai',
          state: primary?.state || 'Maharashtra',
          pincode: primary?.pincode || '400001',
          kycStatus: member.kycStatus,
          status: 'Active',
          assignedStaffId: primary?.assignedStaffId || user?.staffId || 'staff-2',
          referralSource: `Promoted Family Member (${primary?.name || 'Family'})`,
          familyGroupId: member.familyGroupId,
          preferredLanguage: primary?.preferredLanguage || 'English',
          notes: `Promoted from family member record (${member.id}) while retaining earlier coverage history.`,
          createdAt: new Date().toISOString().slice(0, 10),
        };
      }

      const finalClient = createdClient;
      commitDb(
        (prev) => ({
          ...prev,
          clients: [finalClient, ...prev.clients.filter((c) => c.id !== finalClient.id)],
          familyMembers: prev.familyMembers.map((f) =>
            f.id === memberId ? { ...f, isPrimaryClient: true, promotedClientId: finalClient.id } : f
          ),
        }),
        {
          title: 'Family member promoted to primary client',
          description: `${member.name} promoted to primary client (${finalClient.clientCode}) with family history preserved`,
          clientId: finalClient.id,
          module: 'Clients',
        }
      );
      showToast(`${member.name} promoted to primary client (${finalClient.clientCode}).`);
      return finalClient;
    },
    [user, db.familyMembers, db.clients, commitDb, showToast]
  );

  const addPolicy = useCallback(
    (payload: Omit<Policy, 'id' | 'createdAt'>) => {
      if (!hasPermission(user?.role, 'policies:create')) {
        showToast('Permission denied: cannot create policies.', 'error');
        return null;
      }
      const newPolicy: Policy = {
        ...payload,
        id: uid('pol'),
        assignedStaffId:
          user?.role === 'staff' && user.staffId ? user.staffId : payload.assignedStaffId || 'staff-2',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      commitDb(
        (prev) => ({ ...prev, policies: [newPolicy, ...prev.policies] }),
        {
          title: 'Policy created',
          description: `Recorded ${newPolicy.category} policy ${newPolicy.policyNumber} for ${getClientName(newPolicy.clientId)}`,
          clientId: newPolicy.clientId,
          module: 'Policies',
        }
      );
      // Sync with live backend API
      policyService.create(newPolicy).catch((err) => {
        console.warn('Backend sync for policy creation deferred:', err.message);
      });
      showToast(`Policy ${newPolicy.policyNumber} saved.`);
      return newPolicy;
    },
    [user, getClientName, commitDb, showToast]
  );

  const updatePolicy = useCallback(
    (id: string, updates: Partial<Policy>) => {
      if (!hasPermission(user?.role, 'policies:edit') || !canAccessPolicy(id)) {
        showToast('Permission denied: cannot update this policy.', 'error');
        return false;
      }
      const existing = db.policies.find((p) => p.id === id);
      commitDb(
        (prev) => ({
          ...prev,
          policies: prev.policies.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        }),
        {
          title: 'Policy updated',
          description: `Updated policy ${existing?.policyNumber || id}`,
          clientId: existing?.clientId,
          module: 'Policies',
        }
      );
      // Sync with live backend API
      policyService.update(id, updates).catch((err) => {
        console.warn('Backend sync for policy update deferred:', err.message);
      });
      showToast('Policy updated successfully.');
      return true;
    },
    [user, canAccessPolicy, db.policies, commitDb, showToast]
  );

  const deletePolicy = useCallback(
    (id: string) => {
      if (!hasPermission(user?.role, 'policies:delete')) {
        showToast('Permission denied: only Admins can delete policies.', 'error');
        return false;
      }
      const existing = db.policies.find((p) => p.id === id);
      commitDb(
        (prev) => ({ ...prev, policies: prev.policies.filter((p) => p.id !== id) }),
        {
          title: 'Policy deleted',
          description: `Deleted policy ${existing?.policyNumber || id}`,
          module: 'Policies',
        }
      );
      // Sync with live backend API
      policyService.delete(id).catch((err) => {
        console.warn('Backend sync for policy deletion deferred:', err.message);
      });
      showToast('Policy removed.', 'info');
      return true;
    },
    [user, db.policies, commitDb, showToast]
  );

  // Critical BRD rule: completing a renewal preserves prior policy period in periodHistory!
  const completePolicyRenewal = useCallback(
    (renewalId: string, newExpiryDate: string, newPremium: number, notes?: string) => {
      if (!hasPermission(user?.role, 'renewals:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      const renewal = db.renewals.find((r) => r.id === renewalId);
      if (!renewal) return false;
      const policy = db.policies.find((p) => p.id === renewal.policyId);
      if (!policy) return false;

      const archivedPeriod: PolicyPeriod = {
        periodId: uid('per'),
        policyNumber: policy.policyNumber,
        startDate: policy.startDate,
        endDate: policy.expiryDate,
        premium: policy.premium,
        gstAmount: policy.gstAmount,
        sumInsured: policy.sumInsured,
        status: 'Renewed',
        notes: notes || 'Previous policy period archived automatically upon renewal completion.',
      };

      const newGst = Math.round(newPremium * 0.18);
      const nextStartDate = renewal.expiryDate;

      commitDb(
        (prev) => ({
          ...prev,
          policies: prev.policies.map((p) =>
            p.id === policy.id
              ? {
                ...p,
                startDate: nextStartDate,
                expiryDate: newExpiryDate,
                premium: newPremium,
                gstAmount: newGst,
                totalPremium: newPremium + newGst,
                status: 'Renewed',
                periodHistory: [archivedPeriod, ...p.periodHistory],
              }
              : p
          ),
          renewals: prev.renewals.map((r) =>
            r.id === renewalId
              ? {
                ...r,
                status: 'Completed',
                renewalPremium: newPremium,
                reminderStage: 'Stopped — Renewed',
                lastFollowUpDate: new Date().toISOString().slice(0, 10),
                followUpNotes: notes || 'Renewal completed; historical policy period preserved & reminders stopped.',
              }
              : r
          ),
        }),
        {
          title: 'Renewal completed (History preserved)',
          description: `Renewed ${policy.policyNumber} for ${getClientName(policy.clientId)}; prior period archived and reminders stopped.`,
          clientId: policy.clientId,
          module: 'Renewals',
        }
      );
      // Sync with live backend API
      renewalService
        .complete(renewalId, {
          newExpiryDate,
          updatedPremium: newPremium,
          notes,
        })
        .catch((err) => {
          console.warn('Backend sync for renewal completion deferred:', err.message);
        });
      showToast(`Policy ${policy.policyNumber} renewed. Prior period preserved in history.`);
      return true;
    },
    [user, db.renewals, db.policies, getClientName, commitDb, showToast]
  );

  const updateRenewal = useCallback(
    (id: string, updates: Partial<RenewalRecord>) => {
      if (!hasPermission(user?.role, 'renewals:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      const existing = db.renewals.find((r) => r.id === id);
      commitDb(
        (prev) => ({
          ...prev,
          renewals: prev.renewals.map((r) => (r.id === id ? { ...r, ...updates } : r)),
        }),
        {
          title: 'Renewal follow-up updated',
          description: `Updated ${existing?.policyNumber || id} status to ${updates.status || existing?.status}`,
          clientId: existing?.clientId,
          module: 'Renewals',
        }
      );
      showToast('Renewal record updated.');
      return true;
    },
    [user, db.renewals, commitDb, showToast]
  );

  const addRenewalComparisons = useCallback(
    (records: Omit<RenewalComparisonRecord, 'id'>[]) => {
      if (!hasPermission(user?.role, 'renewals:import_compare')) {
        showToast('Permission denied.', 'error');
        return;
      }
      const stamped = records.map((r) => ({ ...r, id: uid('rc') }));
      commitDb(
        (prev) => ({
          ...prev,
          renewalComparisons: [...stamped, ...prev.renewalComparisons],
        }),
        {
          title: 'Renewal comparison batch imported',
          description: `Processed ${stamped.length} imported insurer renewal records for discrepancy review`,
          module: 'Renewals',
        }
      );
      showToast(`Imported and compared ${stamped.length} renewal records.`);
    },
    [user, commitDb, showToast]
  );

  const updateRenewalComparison = useCallback(
    (id: string, updates: Partial<RenewalComparisonRecord>) => {
      if (!hasPermission(user?.role, 'renewals:import_compare')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      commitDb(
        (prev) => ({
          ...prev,
          renewalComparisons: prev.renewalComparisons.map((rc) =>
            rc.id === id ? { ...rc, ...updates } : rc
          ),
        }),
        {
          title: 'Renewal discrepancy reviewed',
          description: `Updated comparison review status to ${updates.reviewStatus || 'Reviewed'}`,
          module: 'Renewals',
        }
      );
      showToast('Comparison record updated.');
      return true;
    },
    [user, commitDb, showToast]
  );

  const addClaim = useCallback(
    (payload: Omit<ClaimRecord, 'id' | 'claimNumber'>) => {
      if (!hasPermission(user?.role, 'claims:create')) {
        showToast('Permission denied.', 'error');
        return null;
      }
      const num = 43 + db.claims.length;
      const newClaim: ClaimRecord = {
        ...payload,
        id: uid('clm'),
        claimNumber: `CLM-2026-0${num}`,
      };
      commitDb(
        (prev) => ({
          ...prev,
          claims: [newClaim, ...prev.claims],
          notifications: [
            {
              id: uid('notif'),
              title: `New claim logged — ${newClaim.claimNumber}`,
              message: `${getClientName(newClaim.clientId)} filed a ${newClaim.claimType} claim (${newClaim.hospitalOrProvider}).`,
              type: 'Claim',
              targetRole: 'admin',
              relatedPath: '/admin/claims',
              createdAt: getTimestampNow(),
              read: false,
            },
            ...prev.notifications,
          ],
        }),
        {
          title: 'Claim recorded',
          description: `Created ${newClaim.claimType} claim ${newClaim.claimNumber} for ${getClientName(newClaim.clientId)}`,
          clientId: newClaim.clientId,
          module: 'Claims',
        }
      );
      // Sync with live backend API
      claimService.create(newClaim).catch((err) => {
        console.warn('Backend sync for claim creation deferred:', err.message);
      });
      showToast(`Claim ${newClaim.claimNumber} created.`);
      return newClaim;
    },
    [user, db.claims.length, getClientName, commitDb, showToast]
  );

  const updateClaim = useCallback(
    (id: string, updates: Partial<ClaimRecord>) => {
      if (!hasPermission(user?.role, 'claims:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      const existing = db.claims.find((c) => c.id === id);
      commitDb(
        (prev) => ({
          ...prev,
          claims: prev.claims.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        }),
        {
          title: 'Claim status updated',
          description: `Updated claim ${existing?.claimNumber || id} to ${updates.status || existing?.status}`,
          clientId: existing?.clientId,
          module: 'Claims',
        }
      );
      // Sync with live backend API
      claimService.update(id, updates).catch((err) => {
        console.warn('Backend sync for claim update deferred:', err.message);
      });
      showToast('Claim updated.');
      return true;
    },
    [user, db.claims, commitDb, showToast]
  );

  const addInsurer = useCallback(
    (payload: Omit<Insurer, 'id'>) => {
      if (!hasPermission(user?.role, 'insurers:manage')) {
        showToast('Permission denied: Admin access required.', 'error');
        return null;
      }
      const item: Insurer = { ...payload, id: uid('ins') };
      commitDb(
        (prev) => ({ ...prev, insurers: [item, ...prev.insurers] }),
        {
          title: 'Insurer added',
          description: `Added insurance company ${item.name} (${item.code})`,
          module: 'Policies',
        }
      );
      showToast(`Insurer ${item.name} added.`);
      return item;
    },
    [user, commitDb, showToast]
  );

  const updateInsurer = useCallback(
    (id: string, updates: Partial<Insurer>) => {
      if (!hasPermission(user?.role, 'insurers:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      commitDb((prev) => ({
        ...prev,
        insurers: prev.insurers.map((i) => (i.id === id ? { ...i, ...updates } : i)),
      }));
      showToast('Insurer updated.');
      return true;
    },
    [user, commitDb, showToast]
  );

  const addProduct = useCallback(
    async (payload: Omit<Product, 'id'>) => {
      if (!hasPermission(user?.role, 'products:manage')) {
        showToast('Permission denied: Admin access required.', 'error');
        return null;
      }
      try {
        const created = await catalogService.createProduct(payload);
        const item: Product = { ...payload, ...created, id: created?.id || uid('prod') };
        commitDb(
          (prev) => ({ ...prev, products: [item, ...prev.products] }),
          {
            title: 'Product added',
            description: `Added insurance product ${item.name} (${item.category})`,
            module: 'Policies',
          }
        );
        showToast(`Product ${item.name} added to database.`);
        return item;
      } catch (err: any) {
        console.error('API createProduct failed:', err?.response?.data || err);
        // Fallback to local state if backend call fails
        const item: Product = { ...payload, id: uid('prod') };
        commitDb(
          (prev) => ({ ...prev, products: [item, ...prev.products] }),
          {
            title: 'Product added',
            description: `Added insurance product ${item.name} (${item.category})`,
            module: 'Policies',
          }
        );
        showToast(`Product ${item.name} saved locally.`);
        return item;
      }
    },
    [user, commitDb, showToast]
  );

  const updateProduct = useCallback(
    async (id: string, updates: Partial<Product>) => {
      if (!hasPermission(user?.role, 'products:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      try {
        await catalogService.updateProduct(id, updates);
      } catch (err) {
        console.warn('Backend update failed, updating local state', err);
      }
      commitDb((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      }));
      showToast('Product updated.');
      return true;
    },
    [user, commitDb, showToast]
  );

  const addDocument = useCallback(
    (payload: Omit<DocumentRecord, 'id' | 'uploadedAt'>) => {
      if (!hasPermission(user?.role, 'documents:upload')) {
        showToast('Permission denied.', 'error');
        return null;
      }
      const doc: DocumentRecord = {
        ...payload,
        id: uid('doc'),
        uploadedAt: getTimestampNow(),
      };
      commitDb(
        (prev) => ({ ...prev, documents: [doc, ...prev.documents] }),
        {
          title: 'Document uploaded',
          description: `${user?.name} uploaded ${doc.title} (${doc.fileName})`,
          clientId: doc.clientId,
          module: 'Documents',
        }
      );
      showToast(`Document "${doc.title}" saved in local demo storage.`);
      return doc;
    },
    [user, commitDb, showToast]
  );

  const updateDocument = useCallback(
    (id: string, updates: Partial<DocumentRecord>) => {
      if (!hasPermission(user?.role, 'documents:upload')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      const existing = db.documents.find((d) => d.id === id);
      commitDb(
        (prev) => ({
          ...prev,
          documents: prev.documents.map((d) => (d.id === id ? { ...d, ...updates } : d)),
        }),
        {
          title: 'Document updated',
          description: `Updated document ${existing?.title || id} (${updates.status || existing?.status})`,
          clientId: existing?.clientId,
          module: 'Documents',
        }
      );
      if (updates.status) {
        documentService.verify(id, updates.status as string, updates.notes).catch((err) => {
          console.warn('Backend document verify sync failed:', err);
        });
      }
      showToast('Document updated.');
      return true;
    },
    [user, db.documents, commitDb, showToast]
  );

  const deleteDocument = useCallback(
    (id: string) => {
      if (!hasPermission(user?.role, 'documents:delete')) {
        showToast('Permission denied: only Admins can delete documents.', 'error');
        return false;
      }
      commitDb((prev) => ({ ...prev, documents: prev.documents.filter((d) => d.id !== id) }));
      showToast('Document deleted.', 'info');
      return true;
    },
    [user, commitDb, showToast]
  );

  const addStaff = useCallback(
    (payload: Omit<StaffMember, 'id'>) => {
      if (!hasPermission(user?.role, 'staff:manage')) {
        showToast('Permission denied: Admin access required.', 'error');
        return null;
      }
      const member: StaffMember = { ...payload, id: uid('staff') };
      commitDb(
        (prev) => ({ ...prev, staff: [...prev.staff, member] }),
        {
          title: 'Staff account added',
          description: `Added ${member.name} (${member.roleTitle}) to ${member.department}`,
          module: 'Staff',
        }
      );
      showToast(`Staff member ${member.name} added.`);
      return member;
    },
    [user, commitDb, showToast]
  );

  const updateStaff = useCallback(
    (id: string, updates: Partial<StaffMember>) => {
      if (!hasPermission(user?.role, 'staff:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      commitDb(
        (prev) => ({
          ...prev,
          staff: prev.staff.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        }),
        {
          title: 'Staff member updated',
          description: `Updated staff profile for ${updates.name || getStaffName(id)}`,
          module: 'Staff',
        }
      );
      showToast('Staff record updated.');
      return true;
    },
    [user, getStaffName, commitDb, showToast]
  );

  const reassignStaffRecords = useCallback(
    (fromStaffId: string, toStaffId: string, entity: 'clients' | 'policies' | 'renewals' | 'claims') => {
      if (!hasPermission(user?.role, 'staff:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      commitDb(
        (prev) => {
          if (entity === 'clients') {
            return {
              ...prev,
              clients: prev.clients.map((c) =>
                c.assignedStaffId === fromStaffId ? { ...c, assignedStaffId: toStaffId } : c
              ),
            };
          }
          if (entity === 'policies') {
            return {
              ...prev,
              policies: prev.policies.map((p) =>
                p.assignedStaffId === fromStaffId ? { ...p, assignedStaffId: toStaffId } : p
              ),
            };
          }
          if (entity === 'renewals') {
            return {
              ...prev,
              renewals: prev.renewals.map((r) =>
                r.assignedStaffId === fromStaffId ? { ...r, assignedStaffId: toStaffId } : r
              ),
            };
          }
          return {
            ...prev,
            claims: prev.claims.map((cl) =>
              cl.assignedStaffId === fromStaffId ? { ...cl, assignedStaffId: toStaffId } : cl
            ),
          };
        },
        {
          title: 'Bulk staff reassignment',
          description: `Reassigned ${entity} from ${getStaffName(fromStaffId)} to ${getStaffName(toStaffId)}`,
          module: 'Staff',
        }
      );
      showToast(`Reassigned ${entity} to ${getStaffName(toStaffId)}.`);
      return true;
    },
    [user, getStaffName, commitDb, showToast]
  );

  const addTask = useCallback(
    (payload: Omit<TaskItem, 'id' | 'createdAt'>) => {
      if (!hasPermission(user?.role, 'tasks:manage')) {
        showToast('Permission denied.', 'error');
        return null;
      }
      const task: TaskItem = {
        ...payload,
        id: uid('task'),
        assignedStaffId:
          user?.role === 'staff' && user.staffId ? user.staffId : payload.assignedStaffId || 'staff-2',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      commitDb(
        (prev) => ({ ...prev, tasks: [task, ...prev.tasks] }),
        {
          title: 'Task scheduled',
          description: `Created task "${task.title}" due ${task.dueDate}`,
          clientId: task.relatedClientId,
          module: 'Tasks',
        }
      );
      // Sync with live backend API
      taskService.create(task).catch((err) => {
        console.warn('Backend sync for task creation deferred:', err.message);
      });
      showToast('Task created.');
      return task;
    },
    [user, commitDb, showToast]
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<TaskItem>) => {
      if (!hasPermission(user?.role, 'tasks:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      const existing = db.tasks.find((t) => t.id === id);
      commitDb(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
        }),
        {
          title: updates.status === 'Completed' ? 'Task completed' : 'Task updated',
          description: `${existing?.title || id} — ${updates.status || existing?.status}`,
          clientId: existing?.relatedClientId,
          module: 'Tasks',
        }
      );
      // Sync with live backend API
      taskService.update(id, updates).catch((err) => {
        console.warn('Backend sync for task update deferred:', err.message);
      });
      showToast(updates.status === 'Completed' ? 'Task marked as completed.' : 'Task updated.');
      return true;
    },
    [user, db.tasks, commitDb, showToast]
  );

  const deleteTask = useCallback(
    (id: string) => {
      if (!hasPermission(user?.role, 'tasks:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      commitDb((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
      // Sync with live backend API
      taskService.delete(id).catch((err) => {
        console.warn('Backend sync for task deletion deferred:', err.message);
      });
      showToast('Task removed.', 'info');
      return true;
    },
    [user, commitDb, showToast]
  );

  const addCommunication = useCallback(
    (payload: Omit<CommunicationRecord, 'id' | 'dateTime'>) => {
      if (!hasPermission(user?.role, 'communications:create')) {
        showToast('Permission denied.', 'error');
        return null;
      }
      const record: CommunicationRecord = {
        ...payload,
        id: uid('comm'),
        dateTime: getTimestampNow(),
      };
      commitDb(
        (prev) => ({ ...prev, communications: [record, ...prev.communications] }),
        {
          title: `${record.channel} logged`,
          description: `${record.subject} — ${getClientName(record.clientId)}`,
          clientId: record.clientId,
          module: 'Clients',
        }
      );
      showToast(
        record.isSimulatedExternal
          ? `${record.channel} communication logged (Simulated — no external message dispatched).`
          : 'Call note saved.'
      );
      return record;
    },
    [user, getClientName, commitDb, showToast]
  );

  const addCommission = useCallback(
    (payload: Omit<CommissionRecord, 'id'>) => {
      if (!hasPermission(user?.role, 'finance:manage')) {
        showToast('Permission denied: Admin access required.', 'error');
        return null;
      }
      const item: CommissionRecord = { ...payload, id: uid('cms') };
      commitDb(
        (prev) => ({ ...prev, commissions: [item, ...prev.commissions] }),
        {
          title: 'Commission record added',
          description: `Logged ${item.status} commission for ${item.policyNumber}`,
          module: 'Finance',
        }
      );
      showToast('Commission record saved.');
      return item;
    },
    [user, commitDb, showToast]
  );

  const updateCommission = useCallback(
    (id: string, updates: Partial<CommissionRecord>) => {
      if (!hasPermission(user?.role, 'finance:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      commitDb(
        (prev) => ({
          ...prev,
          commissions: prev.commissions.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        }),
        {
          title: 'Commission updated',
          description: `Updated commission status to ${updates.status || 'Updated'}`,
          module: 'Finance',
        }
      );
      showToast('Commission status updated.');
      return true;
    },
    [user, commitDb, showToast]
  );

  const addFinanceRecord = useCallback(
    async (payload: Omit<FinanceRecord, 'id'>) => {
      if (!hasPermission(user?.role, 'finance:manage')) {
        showToast('Permission denied.', 'error');
        return null;
      }
      let item: FinanceRecord = { ...payload, id: uid('fin') };
      try {
        const res: any = await financeService.createFinanceRecord(payload);
        const data = res?.data || res;
        if (data && data.id) {
          item = { ...item, ...data };
        }
      } catch (err: any) {
        console.warn('Backend sync for finance record deferred:', err?.message);
      }
      commitDb(
        (prev) => ({ ...prev, expenses: [item, ...prev.expenses] }),
        {
          title: `${item.type} entry recorded`,
          description: `${item.category}: ${item.description}`,
          module: 'Finance',
        }
      );
      showToast(`${item.type} record added.`);
      return item;
    },
    [user, commitDb, showToast]
  );

  const updateFinanceRecord = useCallback(
    (id: string, updates: Partial<FinanceRecord>) => {
      if (!hasPermission(user?.role, 'finance:manage')) {
        showToast('Permission denied.', 'error');
        return false;
      }
      commitDb((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...updates } : e)),
      }));
      showToast('Financial record updated.');
      return true;
    },
    [user, commitDb, showToast]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      commitDb((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
      systemService.markNotificationRead(id).catch((err) => {
        console.warn('Backend markNotificationRead deferred:', err.message);
      });
    },
    [commitDb]
  );

  const markAllNotificationsRead = useCallback(() => {
    const visibleIds = new Set(visibleNotifications.map((n) => n.id));
    commitDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        visibleIds.has(n.id) ? { ...n, read: true } : n
      ),
    }));
    showToast('All notifications marked as read.', 'info');
  }, [visibleNotifications, commitDb, showToast]);

  const updateSettings = useCallback(
    (updates: Partial<SystemSettings>) => {
      if (!hasPermission(user?.role, 'settings:manage')) {
        showToast('Permission denied: only Admins can change system settings.', 'error');
        return false;
      }
      commitDb(
        (prev) => ({ ...prev, settings: { ...prev.settings, ...updates } }),
        {
          title: 'System settings updated',
          description: 'Updated business profile or notification preferences',
          module: 'Settings',
        }
      );
      systemService.updateSettings(updates).catch((err) => {
        console.warn('Backend updateSettings deferred:', err.message);
      });
      showToast('Settings saved.');
      return true;
    },
    [user, commitDb, showToast]
  );

  const resetDemoData = useCallback(() => {
    if (!hasPermission(user?.role, 'settings:manage')) {
      showToast('Permission denied: only Admins can sync data.', 'error');
      return false;
    }
    clientService.getAll().then((clients) => {
      setDb((prev) => ({ ...prev, clients }));
      showToast('Data refreshed from PostgreSQL backend.', 'info');
    }).catch(() => {
      showToast('Could not refresh from backend.', 'error');
    });
    return true;
  }, [user, showToast]);

  return (
    <CRMContext.Provider
      value={{
        db,
        visibleClients,
        visibleFamilyMembers,
        visiblePolicies,
        visibleRenewals,
        visibleComparisons,
        visibleClaims,
        visibleDocuments,
        visibleTasks,
        visibleCommunications,
        visibleNotifications,
        visibleActivities,
        unreadNotificationCount,
        getClientName,
        getInsurerName,
        getProductName,
        getStaffName,
        canAccessClient,
        canAccessPolicy,
        addClient,
        updateClient,
        deleteClient,
        addFamilyMember,
        updateFamilyMember,
        deleteFamilyMember,
        promoteFamilyMemberToClient,
        addPolicy,
        updatePolicy,
        deletePolicy,
        completePolicyRenewal,
        updateRenewal,
        addRenewalComparisons,
        updateRenewalComparison,
        addClaim,
        updateClaim,
        addInsurer,
        updateInsurer,
        addProduct,
        updateProduct,
        addDocument,
        updateDocument,
        deleteDocument,
        addStaff,
        updateStaff,
        reassignStaffRecords,
        addTask,
        updateTask,
        deleteTask,
        addCommunication,
        addCommission,
        updateCommission,
        addFinanceRecord,
        updateFinanceRecord,
        markNotificationRead,
        markAllNotificationsRead,
        updateSettings,
        resetDemoData,
        refreshData,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
};

export function useCRM(): CRMContextValue {
  const ctx = useContext(CRMContext);
  if (!ctx) throw new Error('useCRM must be used within CRMProvider');
  return ctx;
}
