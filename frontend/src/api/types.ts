export type UserRole = 'DINER' | 'CHEF' | 'COUNTER_MANAGER' | 'ADMIN';
export type StaffRole = 'CHEF' | 'COUNTER_MANAGER' | 'ADMIN';

export interface EstablishmentSummary {
  id: string;
  name: string;
  open: boolean;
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
