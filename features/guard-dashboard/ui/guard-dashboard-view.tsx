import { tasksMock } from "@/lib/mocks/tasks.mock";
import { roundsMock } from "@/lib/mocks/rounds.mock";
import { AUTOMATIC_DETECTIONS, isSectionHidden } from "@/lib/features";
import { guardEventsMock } from "@/lib/mocks/guard-events.mock";
import { CurrentUserCard } from "./current-user-card";
import { TasksPreviewCard } from "./tasks-preview-card";
import { RoundsPreviewCard } from "./rounds-preview-card";
import { VisitsPreviewCard } from "./visits-preview-card";
import { RecentActivityCard } from "./recent-activity-card";

export function GuardDashboardView() {
  const recentEvents = guardEventsMock
    .filter((item) => AUTOMATIC_DETECTIONS || item.category !== "detections")
    .slice(0, 4);

  return (
    <section className="grid items-start gap-6 xl:grid-cols-2">
      <CurrentUserCard />
      <VisitsPreviewCard />
      {isSectionHidden("/guardia/tareas") ? null : (
        <TasksPreviewCard tasks={tasksMock} />
      )}
      {isSectionHidden("/guardia/rondas") ? null : (
        <RoundsPreviewCard rounds={roundsMock} />
      )}
      {isSectionHidden("/guardia/bitacora") ? null : (
        <RecentActivityCard items={recentEvents} />
      )}
    </section>
  );
}
