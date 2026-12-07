export type UserRole = 'owner' | 'admin' | 'doctor' | 'staff';

export type PlanType = 'trial' | 'basic' | 'pro' | 'enterprise';

export interface TenantSettings {
  currency: 'EGP' | 'USD' | 'SAR';
  clinicPhone: string;
  address: string;
  consultationFee: number;
  doctorName: string;
  specialty: string;
  specialty_ar: string;
}

export interface Tenant {
  id: string;
  name: string;
  name_ar: string;
  subdomain: string;
  plan: PlanType;
  isActive: boolean;
  createdAt: string;
  expiresAt: string;
  settings: TenantSettings;
}

export interface User {
  id: string;
  tenantId: string;
  email: string;
  phone: string;
  fullName: string;
  fullName_ar: string;
  role: UserRole;
  isActive: boolean;
  avatar?: string;
  lastLogin?: string;
}

export interface Patient {
  id: string;
  tenantId: string;
  code: string;
  firstName: string;
  secondName?: string;
  lastName: string;
  phone: string;
  dateOfBirth: string;
  age: number;
  gender: 'male' | 'female';
  address: string;
  bloodType: string;
  emergencyContact: string;
  notes?: string;
  createdAt: string;
}

export interface MedicalRecord {
  id: string;
  tenantId: string;
  patientId: string;
  history: string;
  allergies: string;
  chronicConditions: string;
  previousSurgeries: string;
  currentMedications: string;
  familyHistory: string;
  updatedAt: string;
}

export interface PrescriptionItem {
  id: string;
  name: string;
  dose: string;
  frequency: string;
  duration: string;
  notes?: string;
}

export interface Visit {
  id: string;
  tenantId: string;
  patientId: string;
  visitDate: string;
  chiefComplaint: string;
  symptoms: string;
  physicalExam: string;
  rangeOfMotion?: string;
  icdCode?: string;
  icdDescription?: string;
  treatment: string;
  doctorNotes?: string;
  followUpDate?: string;
  cost: number;
  createdBy: string;
  medications: PrescriptionItem[];
}

export type XrayType = 'xray' | 'mri' | 'ct' | 'ultrasound';
export type BodyPart = 'knee' | 'spine_lumbar' | 'spine_cervical' | 'shoulder' | 'hip' | 'ankle' | 'wrist' | 'elbow' | 'pelvis';

export interface Xray {
  id: string;
  tenantId: string;
  patientId: string;
  visitId?: string;
  xrayType: XrayType;
  bodyPart: BodyPart;
  takenAt: string;
  findings: string;
  doctorNotes?: string;
  fileUrl: string;
}

export type SurgeryStatus = 'scheduled' | 'completed' | 'post_op';

export interface Surgery {
  id: string;
  tenantId: string;
  patientId: string;
  surgeryType: string;
  surgeryDate: string;
  hospital: string;
  surgeon: string;
  notes?: string;
  cost: number;
  status: SurgeryStatus;
}

export interface Employee {
  id: string;
  tenantId: string;
  name: string;
  job: string;
  phone: string;
  address: string;
  salary: number;
  payday: number; // day of month (1-31)
  hireDate: string;
  notes?: string;
  status: 'active' | 'on_leave' | 'terminated';
}

export type ExpenseCategory = 'rent' | 'supplies' | 'utilities' | 'maintenance' | 'salaries' | 'marketing' | 'other';

export interface Expense {
  id: string;
  tenantId: string;
  name: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  description?: string;
}

export interface Subscription {
  id: string;
  tenantId: string;
  plan: PlanType;
  status: 'active' | 'trial' | 'past_due' | 'cancelled';
  startedAt: string;
  endsAt: string;
  amount: number;
  currency: string;
  paymentMethod: string;
}

export interface AuditLog {
  id: string;
  tenantId: string;
  userId: string;
  userName: string;
  action: string;
  entity: string;
  entityId: string;
  timestamp: string;
  ipAddress?: string;
}

export interface AIAnalysisRequest {
  age?: number | string;
  gender?: 'male' | 'female';
  main_complaint: string;
  symptoms?: string;
  pain_location?: string;
  pain_severity?: 'mild' | 'moderate' | 'severe';
  pain_duration?: string;
  medical_history?: string;
  previous_surgeries?: string;
  current_medications?: string;
  physical_examination?: string;
  xray_findings?: string;
  other_info?: string;
  language?: 'ar' | 'en';
}

export interface AIAnalysisResponse {
  sections: {
    [key: string]: string;
  };
  disclaimer: string;
  language: 'ar' | 'en';
  id?: string;
  createdAt?: string;
  patientName?: string;
}
