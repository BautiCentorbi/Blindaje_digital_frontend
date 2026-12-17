import { tasksMock } from "@/lib/mocks/tasks.mock";
import { roundsMock } from "@/lib/mocks/rounds.mock";
import { isSectionHidden } from "@/lib/features";
import { GuardNoteButton } from "@/features/guard-log/ui/guard-note-button";
import { CurrentUserCard } from "./current-user-card";
import { TasksPreviewCard } from "./tasks-preview-card";
import { RoundsPreviewCard } from "./rounds-preview-card";
import { VisitsPreviewCard } from "./visits-preview-card";
import { RecentActivityCard } from "./recent-activity-card";

export function GuardDashboardView() {
  return (
    <section className="grid items-start gap-6 xl:grid-cols-2">
      <div className="flex justify-end xl:col-span-2">
        <GuardNoteButton />
      </div>
      <CurrentUserCard />
      <VisitsPreviewCard />
      {isSectionHidden("/guardia/tareas") ? null : (
        <TasksPreviewCard tasks={tasksMock} />
      )}
      {isSectionHidden("/guardia/rondas") ? null : (
        <RoundsPreviewCard rounds={roundsMock} />
      )}
      <RecentActivityCard />
    </section>
  );
}
