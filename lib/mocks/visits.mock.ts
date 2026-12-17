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

export const visitsMock: VisitItem[] = [
  {
    id: "visit-001",
    visitorName: "Carlos Gómez",
    documentId: "32145678",
    residentName: "María López",
    destination: "Casa 14",
    expectedTime: "20:40",
    vehiclePlate: "AB123CD",
    note: "Visita social",
    status: "pending",
  },
  {
    id: "visit-002",
    visitorName: "Lucía Herrera",
    documentId: "29888776",
    residentName: "Familia Torres",
    destination: "Casa 22",
    expectedTime: "21:10",
    note: "Cena",
    status: "approved",
  },
  {
    id: "visit-003",
    visitorName: "Proveedor GasAndes",
    documentId: "30555111",
    residentName: "Casa 18",
    destination: "Casa 18",
    expectedTime: "19:55",
    horaIngreso: "20:02",
    vehiclePlate: "AE456FG",
    note: "Mantenimiento",
    status: "checked_in",
  },
  {
    id: "visit-004",
    visitorName: "Javier Ruiz",
    documentId: "28777111",
    residentName: "Laura Díaz",
    destination: "Casa 7",
    expectedTime: "18:20",
    horaIngreso: "18:27",
    horaSalida: "19:11",
    note: "Entrega",
    status: "checked_out",
  },
];
