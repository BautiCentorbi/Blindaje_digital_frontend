export type UserRole = "guard" | "resident" | "admin_local" | "admin_global";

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
  propertyId?: string;
  shift?: string;
  status?: "active" | "inactive";
}