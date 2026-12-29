import { GuardNoteButton } from "@/features/guard-log/ui/guard-note-button";
import { AccessButton } from "@/features/guard-visits/access-button";
import { ThumbBar } from "@/shared/ui/thumb-bar";

/** Por dónde se empieza. */
export function PanelActions() {
  return (
    <ThumbBar className="md:ml-auto md:w-[28rem] lg:ml-0 lg:w-60 lg:grid-flow-row lg:grid-rows-[1.5fr_1fr]">
      <AccessButton className="min-h-14 text-base" />
      <GuardNoteButton isSecondary />
    </ThumbBar>
  );
}
