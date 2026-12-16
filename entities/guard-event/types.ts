export type GuardEventFilter =
  | "all"
  | "operations"
  | "visits"
  | "rounds"
  | "tasks"
  | "detections";

export type GuardEventSourceType =
  | "task"
  | "round"
  | "checkpoint"
  | "visit"
  | "detection"
  | "manual_entry";

export type GuardEventPriority = "low" | "medium" | "high";
export type GuardEventCategory = Exclude<GuardEventFilter, "all">;

export type GuardEventDetail = {
  label: string;
  value: string;
};

export type GuardEvent = {
  id: string;
  sourceType: GuardEventSourceType;
  category: GuardEventCategory;
  priority: GuardEventPriority;
  title: string;
  summary: string;
  timestamp: string;
  actor: string;
  location: string;
  statusLabel: string;
  reference: string;
  details: GuardEventDetail[];
  note?: string;
};
