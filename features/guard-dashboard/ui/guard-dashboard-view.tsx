import { roundsMock } from "@/lib/mocks/rounds.mock";
import { isSectionHidden } from "@/lib/features";
import { GuardNoteButton } from "@/features/guard-log/ui/guard-note-button";
import { AccessButton } from "@/features/guard-visits/access-button";
import { CurrentUserCard } from "./current-user-card";
import { OpenTasksCard } from "@/features/tasks/open-tasks-card";
import { RoundsPreviewCard } from "./rounds-preview-card";
import { VisitsPreviewCard } from "./visits-preview-card";
import { RecentActivityCard } from "./recent-activity-card";

export function GuardDashboardView() {
  return (
    <section className="grid items-start gap-4 lg:gap-6 xl:grid-cols-2">
      <div className="grid gap-2 sm:flex sm:justify-end xl:col-span-2">
        <AccessButton />
        <GuardNoteButton isSecondary />
      </div>
      <VisitsPreviewCard />
      {/* En el celular va último: primero lo que hay que atender. */}
      <div className="max-xl:order-last">
        <CurrentUserCard />
      </div>
      <OpenTasksCard />
      {isSectionHidden("/guardia/rondas") ? null : (
        <RoundsPreviewCard rounds={roundsMock} />
      )}
      <RecentActivityCard />
    </section>
  );
}
