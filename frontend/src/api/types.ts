export type UserRole = 'DINER' | 'CHEF' | 'COUNTER_MANAGER' | 'ADMIN';

export interface EstablishmentSummary {
  id: string;
  name: string;
  open: boolean;
}

export interface DinerProfile {
  id: string;
  email: string;
  role: UserRole;
  activeEstablishment: EstablishmentSummary | null;
  staleEstablishmentCleared: boolean;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  diner: DinerProfile;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
  timestamp: string;
}
