import { roundsMock } from "@/lib/mocks/rounds.mock";
import { isSectionHidden } from "@/lib/features";
import { OpenTasksCard } from "@/features/tasks/open-tasks-card";
import { AttentionCard } from "./attention-card";
import { ConnectionNotice } from "./connection-notice";
import { RecentActivityCard } from "./recent-activity-card";
import { RoundsPreviewCard } from "./rounds-preview-card";
import { PanelActions } from "./panel-actions";
import { ArrivingCard, InsideCard } from "./visit-list-cards";
import { VisitSummary } from "./visit-summary";

export function GuardDashboardView() {
  return (
    <section className="space-y-4 lg:space-y-5">
      <ConnectionNotice />
      <div className="grid gap-4 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-5">
        <PanelActions />
        <VisitSummary />
      </div>
      {/* En pantallas angostas queda una columna, en el orden en que hay que mirar. */}
      <div className="grid items-start gap-4 lg:gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="grid min-w-0 gap-4 lg:gap-5">
          <AttentionCard />
          <InsideCard />
          <ArrivingCard />
        </div>
        <div className="grid min-w-0 gap-4 lg:gap-5">
          <OpenTasksCard />
          {isSectionHidden("/guardia/rondas") ? null : (
            <RoundsPreviewCard rounds={roundsMock} />
          )}
          <RecentActivityCard />
        </div>
      </div>
    </section>
  );
}
