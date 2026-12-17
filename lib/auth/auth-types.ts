export type UserRole =
  | "guard"
  | "resident"
  | "admin_local"
  | "admin_global"
  /** Dispositivo fijo en la entrada: solo lee DNI. */
  | "station";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  propertyId?: string;
  shift?: string;
  status?: "active" | "inactive";
}

/** Persona de la residencia que se identificó con su PIN. */
export interface SessionMember {
  id: number;
  fullName: string;
  isOwner: boolean;
}

export interface SessionUser {
  member?: SessionMember;
  id: string;
  name: string;
  email: string;
  role: UserRole;
  /** Barrio de la cuenta. Falta en las sesiones iniciadas antes de que la API lo enviara. */
  tenantName?: string;
}