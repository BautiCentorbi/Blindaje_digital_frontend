"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  detectionsMock,
  type DetectionItem,
} from "@/lib/mocks/detections.mock";
import type { VisitItem } from "@/lib/mocks/visits.mock";
import {
  fetchVisits,
  registerEntry,
  registerExit,
  registerManualVisit,
  rejectVisit,
  type ManualVisitInput,
  type VehicleEntry,
} from "@/lib/api/visits";
import { AUTOMATIC_DETECTIONS } from "@/lib/features";
import { useAuth } from "@/lib/auth/auth-context";
import { useLiveVisits } from "@/shared/hooks/use-live-visits";
import { DetectionReviewModal } from "./detection-review-modal";
import { DetectionsModal } from "./detections-modal";

type GuardVisitsContextValue = {
  visits: VisitItem[];
  isLive: boolean;
  pendingDetectionsCount: number;
  openDetectionsModal: () => void;
  rejectVisit: (visitId: string, note: string) => Promise<boolean>;
  checkInVisit: (
    visitId: string,
    vehicle?: VehicleEntry | null,
  ) => Promise<boolean>;
  checkOutVisit: (visitId: string) => Promise<boolean>;
  addManualVisit: (input: ManualVisitInput) => Promise<boolean>;
};

const GuardVisitsContext = createContext<GuardVisitsContextValue | undefined>(
  undefined,
);

export function GuardVisitsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isStaff = user !== null && user.role !== "resident";
  const { visits, isLive, error, clearError, runAction } = useLiveVisits(
    fetchVisits,
    isStaff,
  );
  const [detections, setDetections] = useState<DetectionItem[]>(
    AUTOMATIC_DETECTIONS ? detectionsMock : [],
  );
  const [isDetectionsModalOpen, setIsDetectionsModalOpen] = useState(false);
  const [selectedDetectionId, setSelectedDetectionId] = useState<string | null>(
    null,
  );

  const pendingDetections = useMemo(
    () => detections.filter((detection) => detection.status === "pending_review"),
    [detections],
  );

  const orderedDetections = useMemo(
    () =>
      [...detections].sort((left, right) => {
        if (left.status === right.status) {
          return right.detectedAt.localeCompare(left.detectedAt);
        }

        if (left.status === "pending_review") return -1;
        if (right.status === "pending_review") return 1;
        if (left.status === "approved") return -1;
        if (right.status === "approved") return 1;
        return 0;
      }),
    [detections],
  );

  function handleReviewDetection(detectionId: string) {
    setIsDetectionsModalOpen(false);
    setSelectedDetectionId(detectionId);
  }

  async function handleApproveDetection(
    detectionId: string,
    visitId?: string,
  ) {
    if (visitId && !(await runAction(() => registerEntry(visitId, null)))) return;

    setDetections((current) =>
      current.map((detection) =>
        detection.id === detectionId
          ? { ...detection, status: "approved" }
          : detection,
      ),
    );

    setSelectedDetectionId(null);
  }

  function handleRejectDetection(detectionId: string) {
    setDetections((current) =>
      current.map((detection) =>
        detection.id === detectionId
          ? { ...detection, status: "rejected" }
          : detection,
      ),
    );

    setSelectedDetectionId(null);
  }

  const selectedDetection =
    detections.find((detection) => detection.id === selectedDetectionId) ??
    null;
  const detectionInReview = selectedDetection ?? pendingDetections[0] ?? null;
  const suggestedVisit = detectionInReview?.suggestedVisitId
    ? (visits.find((visit) => visit.id === detectionInReview.suggestedVisitId) ??
      null)
    : null;
  const requiresDetectionDecision =
    detectionInReview?.status === "pending_review" && !selectedDetectionId;

  const value = useMemo(
    () => ({
      visits,
      isLive,
      pendingDetectionsCount: pendingDetections.length,
      openDetectionsModal: () => setIsDetectionsModalOpen(true),
      rejectVisit: (visitId: string, note: string) =>
        runAction(() => rejectVisit(visitId, note)),
      checkInVisit: (visitId: string, vehicle?: VehicleEntry | null) =>
        runAction(() => registerEntry(visitId, vehicle)),
      checkOutVisit: (visitId: string) =>
        runAction(() => registerExit(visitId)),
      addManualVisit: (input: ManualVisitInput) =>
        runAction(() => registerManualVisit(input)),
    }),
    [visits, isLive, pendingDetections.length, runAction],
  );

  return (
    <GuardVisitsContext.Provider value={value}>
      {children}

      {error ? (
        <div
          role="alert"
          className="fixed left-1/2 top-4 z-[70] flex w-[min(520px,calc(100vw-2rem))] -translate-x-1/2 items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 shadow-lg"
        >
          <span>{error}</span>
          <button type="button" onClick={clearError} className="underline">
            Cerrar
          </button>
        </div>
      ) : null}

      <DetectionReviewModal
        open={user?.role === "guard" && Boolean(detectionInReview)}
        detection={detectionInReview}
        suggestedVisit={suggestedVisit}
        onClose={() => setSelectedDetectionId(null)}
        onApprove={handleApproveDetection}
        onReject={handleRejectDetection}
        requireDecision={requiresDetectionDecision}
      />

      <DetectionsModal
        open={isDetectionsModalOpen}
        detections={orderedDetections}
        onClose={() => setIsDetectionsModalOpen(false)}
        onReview={handleReviewDetection}
      />
    </GuardVisitsContext.Provider>
  );
}

export function useGuardVisits() {
  const context = useContext(GuardVisitsContext);

  if (!context) {
    throw new Error("useGuardVisits debe usarse dentro de GuardVisitsProvider");
  }

  return context;
}
