export type UserRole = 'admin' | 'staff' | 'client';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string; // Demo prototype only — never used in production
  role: UserRole;
  title: string;
  phone: string;
  avatarInitials: string;
  staffId?: string;
  clientId?: string;
  language: 'English' | 'Hindi';
  lastLogin: string;
}

export type KYCStatus = 'Verified' | 'Pending' | 'Incomplete';
export type ClientStatus = 'Active' | 'Inactive' | 'Prospect';

export interface Client {
  id: string;
  clientCode: string;
  name: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  panNumber: string;
  aadhaarMasked?: string;
  aadhaarNumber?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  kycStatus: KYCStatus;
  status: ClientStatus;
  assignedStaffId: string;
  referralSource: string;
  familyGroupId: string;
  preferredLanguage: 'English' | 'Hindi';
  notes: string;
  createdAt: string;
}

export type FamilyRelation = 'Self' | 'Spouse' | 'Son' | 'Daughter' | 'Father' | 'Mother' | 'Brother' | 'Sister' | 'Sibling' | 'Other';

export interface FamilyMember {
  id: string;
  familyGroupId: string;
  primaryClientId: string;
  name: string;
  relationship: FamilyRelation;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  phone?: string;
  email?: string;
  kycStatus: KYCStatus;
  isPrimaryClient: boolean;
  promotedClientId?: string;
  medicalNotes?: string;
  createdAt: string;
}

export interface Insurer {
  id: string;
  name: string;
  code: string;
  categoryFocus: string[];
  portalUrl: string;
  supportEmail: string;
  supportPhone: string;
  relationshipManager: string;
  rmPhone: string;
  renewalProcessNote: string;
  status: 'Active' | 'Inactive';
  portalStatus: 'Operational' | 'OTP Required' | 'Manual Fallback';
}

export type InsuranceCategory = 'Health' | 'Life' | 'Motor' | 'Other';

export interface Product {
  id: string;
  // Section 1: Basic Product Information
  insurerId: string;
  name: string;
  productCode?: string;
  category: InsuranceCategory;
  subCategory: string;
  productType?: string;
  productVersion?: string;
  description: string;
  status: 'Active' | 'Inactive' | 'Discontinued';

  // Section 2: Coverage Configuration
  minSumInsured?: number;
  maxSumInsured?: number;
  availableSumInsuredOptions?: (number | string)[];
  coverageDetails?: string;
  policyTermOptions?: string[];
  waitingPeriod?: string;
  pedWaitingPeriod?: string;
  roomRentLimit?: string;
  coPayment?: string;
  exclusions: string[];

  // Section 3: Eligibility Configuration
  minEntryAge?: number;
  maxEntryAge?: number;
  minMembers?: number;
  maxMembers?: number;
  allowedRelationships?: string[];
  medicalExamRequired?: string;
  preExistingRules?: string;

  // Section 4: Pricing & Commercials
  minPremium?: number;
  defaultTaxRate?: number;
  commissionRateNew: number;
  commissionRateRenewal: number;

  // Section 5: Benefits & Add-ons
  keyBenefits: string[];
  availableAddOns?: string[];
  deductibleInfo: string;
  coPayInfo: string;

  // Section 6: Documents & Other Information
  productBrochureUrl?: string;
  policyWordingUrl?: string;
  benefitIllustrationUrl?: string;
  termsAndConditions?: string;
  officialProductUrl?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
}

export type PolicyStatus =
  | 'Pending Issuance'
  | 'Issued'
  | 'Active'
  | 'In Force'
  | 'Renewal Due'
  | 'Renewal In Progress'
  | 'Renewed'
  | 'Expired'
  | 'Lapsed'
  | 'Cancelled';

export interface PolicyMemberLink {
  memberId: string;
  memberName: string;
  role: 'Policyholder' | 'Dependent' | 'Insured';
}

export interface PolicyPeriod {
  periodId: string;
  policyNumber: string;
  startDate: string;
  endDate: string;
  premium: number;
  gstAmount: number;
  sumInsured: number;
  status: string;
  notes: string;
}

export interface Policy {
  id: string;
  policyNumber: string;
  clientId: string;
  insurerId: string;
  productId: string;
  category: InsuranceCategory;
  policyholderName: string;
  coveredMembers: PolicyMemberLink[];
  purchaseDate?: string;
  issueDate?: string;
  startDate: string;
  expiryDate: string;
  premium: number;
  discount?: number;
  gstAmount: number;
  taxAmount?: number;
  totalPremium: number;
  amountPaid?: number;
  outstandingAmount?: number;
  originalSumInsured?: number;
  deductible?: number;
  sumInsured: number;
  paymentFrequency: 'Annual' | 'Semi-Annual' | 'Quarterly' | 'Monthly';
  addOns: string[];
  previousPolicyNumber?: string;
  status: PolicyStatus;
  assignedStaffId: string;
  endorsements: string[];
  periodHistory: PolicyPeriod[];
  createdAt: string;
}

export type RenewalStatus = 'Upcoming' | 'In Progress' | 'Grace' | 'Completed' | 'Lapsed';

export interface RenewalRecord {
  id: string;
  policyId: string;
  policyNumber: string;
  clientId: string;
  insurerId: string;
  category: InsuranceCategory;
  expiryDate: string;
  previousPremium: number;
  renewalPremium: number;
  status: RenewalStatus;
  assignedStaffId: string;
  reminderStage: string;
  lastFollowUpDate: string;
  followUpNotes: string;
}

export type ComparisonOutcome =
  | 'Matched'
  | 'Premium Difference'
  | 'Policy Number Changed'
  | 'Missing Current Record'
  | 'Client Details Changed'
  | 'Possible Duplicate'
  | 'Refund / Lapsed'
  | 'Incomplete Data';

export interface RenewalComparisonRecord {
  id: string;
  batchName: string;
  importedAt: string;
  insurerName: string;
  existingPolicyNumber: string;
  importedPolicyNumber: string;
  clientName: string;
  existingPremium: number;
  importedPremium: number;
  expiryDate: string;
  outcome: ComparisonOutcome;
  discrepancyDetails: string;
  assignedStaffId: string;
  reviewStatus: 'Pending Review' | 'Follow-up Assigned' | 'Reviewed & Resolved';
  resolutionNotes: string;
}

export type ClaimType = 'Cashless' | 'Reimbursement';
export type ClaimStatus =
  | 'New'
  | 'Documents Pending'
  | 'Documents Received'
  | 'Form Preparation'
  | 'Submitted'
  | 'Under Review'
  | 'Additional Documents Required'
  | 'Approved'
  | 'Rejected'
  | 'Settled';

export interface ClaimChecklistItem {
  id: string;
  label: string;
  received: boolean;
}

export interface ClaimRecord {
  id: string;
  claimNumber: string;
  clientId: string;
  policyId: string;
  insurerId: string;
  claimType: ClaimType;
  hospitalOrProvider: string;
  incidentDate: string;
  filedDate: string;
  claimedAmount: number;
  approvedAmount: number;
  settledAmount: number;
  status: ClaimStatus;
  assignedStaffId: string;
  rejectionReason?: string;
  checklist: ClaimChecklistItem[];
  followUpNotes: string;
}

export type DocumentCategory =
  | 'Aadhaar'
  | 'PAN'
  | 'Passport'
  | 'Policy Copy'
  | 'Renewal Notice'
  | 'Claim Document'
  | 'Financial / Bank'
  | 'Requested KYC'
  | 'Legal / Business';

export type DocumentStatus = 'Verified' | 'Pending Verification' | 'Requested' | 'Expired';

export interface DocumentRecord {
  id: string;
  title: string;
  fileName: string;
  fileType: string;
  fileSizeKB: number;
  category: DocumentCategory;
  clientId?: string;
  policyId?: string;
  claimId?: string;
  insurerId?: string;
  uploadedBy: string;
  uploadedAt: string;
  status: DocumentStatus;
  version: number;
  isClientVisible: boolean;
  previewDataUrl?: string;
  notes?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleTitle: string;
  department: 'Renewals' | 'Claims' | 'Client Servicing' | 'Operations' | 'Management';
  status: 'Active' | 'Inactive';
  joinedDate: string;
  targetPolicies: number;
  policiesHandledDisplay: number;
}

export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed' | 'Overdue';

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignedStaffId: string;
  relatedClientId?: string;
  relatedPolicyId?: string;
  category: 'Renewal' | 'Claim' | 'KYC' | 'Client Follow-up' | 'Insurer Portal' | 'Payment';
  createdAt: string;
}

export type CommunicationChannel = 'WhatsApp' | 'Email' | 'Call Note';

export interface CommunicationRecord {
  id: string;
  clientId: string;
  policyId?: string;
  channel: CommunicationChannel;
  direction: 'Outbound' | 'Inbound';
  subject: string;
  summary: string;
  language: 'English' | 'Hindi';
  dateTime: string;
  loggedByStaffId: string;
  followUpStatus: 'Completed' | 'Follow-up Needed' | 'No Response';
  isSimulatedExternal: boolean;
}

export type CommissionStatus = 'Expected' | 'Received' | 'Pending' | 'Disputed';

export interface CommissionRecord {
  id: string;
  policyId: string;
  policyNumber: string;
  clientId: string;
  insurerId: string;
  businessType: 'New Business' | 'Renewal';
  expectedAmount: number;
  receivedAmount: number;
  status: CommissionStatus;
  statementMonth: string;
  payoutDate?: string;
  notes: string;
}

export type FinanceRecordType = 'Income' | 'Expense' | 'Refund' | 'Outstanding';

export interface FinanceRecord {
  id: string;
  type: FinanceRecordType;
  category: string;
  description: string;
  amount: number;
  date: string;
  referenceNo: string;
  financialYear: string;
  reconciled: boolean;
  notes?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'Renewal' | 'Claim' | 'Task' | 'Document' | 'System';
  targetRole: UserRole | 'all';
  targetUserId?: string;
  relatedPath?: string;
  createdAt: string;
  read: boolean;
}

export interface ActivityLog {
  id: string;
  title: string;
  description: string;
  actorName: string;
  actorRole: UserRole;
  actorStaffId?: string;
  clientId?: string;
  module: 'Clients' | 'Policies' | 'Renewals' | 'Claims' | 'Documents' | 'Tasks' | 'Finance' | 'Staff' | 'Settings' | 'Auth';
  timestamp: string;
  relativeTime: string;
}

export interface SystemSettings {
  businessName: string;
  advisorLicenseNo: string;
  email: string;
  phone: string;
  address: string;
  defaultLanguage: 'English' | 'Hindi';
  reminderScheduleDays: number[];
  whatsappSimulatedEnabled: boolean;
  emailRemindersSimulatedEnabled: boolean;
  notifyOnOverdueRenewals: boolean;
  notifyOnClaimUpdate: boolean;
  notifyOnDocumentUpload: boolean;
  clientPortalPreviewEnabled: boolean;
}

export interface CRMDatabase {
  users: UserAccount[];
  clients: Client[];
  familyMembers: FamilyMember[];
  insurers: Insurer[];
  products: Product[];
  policies: Policy[];
  renewals: RenewalRecord[];
  renewalComparisons: RenewalComparisonRecord[];
  claims: ClaimRecord[];
  documents: DocumentRecord[];
  staff: StaffMember[];
  tasks: TaskItem[];
  communications: CommunicationRecord[];
  commissions: CommissionRecord[];
  expenses: FinanceRecord[];
  notifications: NotificationItem[];
  activities: ActivityLog[];
  settings: SystemSettings;
}
