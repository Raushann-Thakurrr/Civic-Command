export type PortalRole = 'citizen' | 'municipality' | 'contractor' | 'inspector';

export type IssueDomain = 'Waste' | 'Drainage' | 'Traffic' | 'Government Land';

export type AppLanguage = 'en' | 'hi' | 'te' | 'ta' | 'mr' | 'bn' | 'kn';

export type ComplaintStatus =
  | 'Pending'
  | 'Under Review'
  | 'Verified'
  | 'Assigned'
  | 'In Progress'
  | 'Disputed'
  | 'Resolved';

export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface ProgressUpdate {
  id: string;
  authorRole: PortalRole;
  authorName: string;
  authorUid?: string;
  message: string;
  progressAdded?: number;
  totalCompleted?: number;
  percentAfter?: number;
  timestamp: string;
  photoLabels: string[];
  capturedLive?: boolean;
  photoDataUrl?: string;
  photoUrls?: string[];
  photoLocations?: string[];
}

export interface DisputeRecord {
  active: boolean;
  contractorClaimPercent: number;
  citizenEstimatedPercent?: number;
  citizenReportSummary: string;
  raisedBy: string;
  raisedAt: string;
  citizenPhotoDataUrl?: string;
  verifiedPercent?: number;
  inspectorRecommendation?: string;
  inspectorReportSubmitted?: boolean;
  inspectorLivePhotoDataUrl?: string;
  inspectorLiveLocation?: string;
  inspectorVerifiedAt?: string;
  status: 'Open' | 'Resolved' | 'Rejected';
  resolvedAt?: string;
}

export interface AIProgressCheck {
  label: string;
  passed: boolean;
  detail: string;
}

export interface AIProgressAssessment {
  estimatedProgressPercent: number;
  performanceScore: number;
  confidence: string;
  discrepancyDetected: boolean;
  verdict: string;
  summary: string;
  recommendedAction: string;
  checks: AIProgressCheck[];
  analyzedAt: string;
}

export interface InspectionReport {
  id: string;
  complaintId: string;
  inspectorName: string;
  inspectorUid?: string;
  siteVisited: boolean;
  workConditionChecked: boolean;
  photosUploaded: boolean;
  verifiedProgress: number;
  finalDecision: string;
  remarks: string;
  submittedAt: string;
  photoCount: number;
  livePhotoDataUrl?: string;
  livePhotoUrls?: string[];
  liveLocation?: string;
}

export interface ComplaintLocation {
  address: string;
  ward: string;
  landmark: string;
  city: string;
  x: number; // 0-100 percentage on interactive vector map
  y: number; // 0-100 percentage on interactive vector map
  lat: string;
  lng: string;
}

export interface Complaint {
  id: string; // e.g., URB-1024
  title: string;
  domain: IssueDomain;
  subType: string;
  customIssueType?: string;
  description: string;
  domainDetails: Record<string, string>;
  location: ComplaintLocation;
  reportedBy: string;
  reportedByUid?: string;
  reportedByRole: PortalRole;
  reportedAt: string;
  priority: PriorityLevel;
  status: ComplaintStatus;
  progressPercent: number;
  contractorClaimPercent?: number;
  targetValue: number;
  completedValue: number;
  unit: string;
  workScope?: string;
  workInstructions?: string[];
  assignedContractorId?: string;
  assignedContractorName?: string;
  assignedDate?: string;
  deadline?: string;
  assignedInspectorId?: string;
  assignedInspectorName?: string;
  inspectionStatus?: 'Not Scheduled' | 'Scheduled' | 'In Progress' | 'Completed';
  inspectionDate?: string;
  inspectionAssignmentNote?: string;
  dispute?: DisputeRecord;
  aiAssessment?: AIProgressAssessment;
  evidenceDataUrls: string[];
  evidenceCaptions: string[];
  updates: ProgressUpdate[];
}

export interface NotificationItem {
  id: string;
  targetRoles: PortalRole[];
  title: string;
  message: string;
  complaintId?: string;
  type: 'info' | 'success' | 'warning' | 'alert';
  timestamp: string;
  read: boolean;
}

export interface FeedbackItem {
  id: string;
  complaintId: string;
  complaintTitle: string;
  rating: number;
  comment: string;
  submittedBy: string;
  submittedByUid?: string;
  submittedAt: string;
}

export interface ContractorProfile {
  id: string;
  name: string;
  specialty: IssueDomain[];
  activeWorks: number;
  contactPerson: string;
  phone: string;
  rating: number;
}

export interface InspectorProfile {
  id: string;
  name: string;
  designation: string;
  specialty: IssueDomain[];
  zone: string;
  phone: string;
  activeInspections: number;
}

export interface UserProfile {
  uid?: string;
  role: PortalRole;
  name: string;
  email: string;
  phone: string;
  department: string;
  wardOrZone: string;
  language: string;
  createdAt?: string;
  lastLoginAt?: string;
}

export interface MunicipalSettings {
  cityLabel: string;
  autoAssignByDomain: boolean;
  slaHighPriorityHours: number;
  slaMediumPriorityHours: number;
  slaLowPriorityHours: number;
  requireInspectorBeforeClose: boolean;
  publicTransparencyEnabled: boolean;
}
