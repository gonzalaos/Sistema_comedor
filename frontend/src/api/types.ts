export type UserRole = 'DINER' | 'CHEF' | 'COUNTER_MANAGER' | 'ADMIN';
export type StaffRole = 'CHEF' | 'COUNTER_MANAGER' | 'ADMIN';

export interface EstablishmentSummary {
  id: string;
  name: string;
  open: boolean;
  todayHours?: DailyOperatingHours | null;
  operatingHours?: DailyOperatingHours[];
}

export interface DinerProfile {
  id: string;
  email: string;
  role: 'DINER' | UserRole;
  activeEstablishment: EstablishmentSummary | null;
  staleEstablishmentCleared: boolean;
}

export interface StaffProfile {
  id: string;
  email: string;
  role: StaffRole;
  establishment: EstablishmentSummary;
}

export type AuthUserProfile = DinerProfile | StaffProfile;

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  diner: DinerProfile;
}

export interface StaffAuthResponse {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  staff: StaffProfile;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
  timestamp: string;
}

export type DayOfWeek =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export interface DailyOperatingHours {
  dayOfWeek: DayOfWeek;
  open: boolean;
  openTime: string | null;
  closeTime: string | null;
}

export interface OperatingHoursResponse {
  establishmentId: string;
  establishmentName: string;
  timezone: string;
  openNow: boolean;
  days: DailyOperatingHours[];
}

export interface UpdateOperatingHoursPayload {
  days: DailyOperatingHours[];
}

export interface StaffMember {
  id: string;
  firstName: string;
  lastName: string;
  corporateEmail: string;
  contactEmail: string;
  role: StaffRole;
  active: boolean;
  createdAt: string;
}

export interface CreateStaffPayload {
  firstName: string;
  lastName: string;
  contactEmail: string;
  role: StaffRole;
}

export interface CreateStaffResponse {
  staff: StaffMember;
  temporaryPassword: string;
  emailSent: boolean;
  emailWarning: string | null;
}

export interface UpdateStaffRolePayload {
  role: StaffRole;
}
