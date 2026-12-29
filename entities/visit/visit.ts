export type VisitStatus =
  | "pending"
  | "approved"
  | "checked_in"
  | "checked_out"
  | "rejected"
  | "expired"
  | "cancelled";

export type VisitItem = {
  id: string;
  /** Cuenta de la residencia visitada. */
  residentId?: number;
  /** Cuándo se cargó, en ISO 8601. */
  createdAt?: string;
  visitorName: string;
  documentId: string;
  residentName: string;
  destination: string;
  expectedTime: string;
  horaIngreso?: string;
  horaSalida?: string;
  /** Entrada y salida completas, en ISO 8601. */
  entryTime?: string;
  exitTime?: string;
  /** Quién anotó la entrada y la salida; vacío en las visitas anteriores a este registro. */
  entryBy?: string;
  exitBy?: string;
  vehiclePlate?: string;
  /** Nota de quien la cargó. */
  note?: string;
  /** Mensaje de quien respondió: el motivo del rechazo o una indicación para la guardia. */
  decisionNote?: string;
  /** Fecha y hora previstas, en ISO 8601. */
  scheduledAt?: string;
  /** Guardia que la cargó; vacío si la cargó el propio residente. */
  registeredByGuard?: string;
  /** Persona que respondió, o la guardia si fue ella quien rechazó. */
  decidedBy?: string;
  /** Hasta cuándo puede responder la residencia, en ISO 8601. */
  expiresAt?: string;
  /** Hay una foto del carnet guardada mientras dura la estadía. */
  hasLicensePhoto?: boolean;
  companions?: { name: string; document: string }[];
  status: VisitStatus;
};
