import type { VisitItem } from "@/entities/visit/visit";

export const noteLabel = (visit: VisitItem) =>
  visit.registeredByGuard ? "Nota de la guardia" : "Nota de la casa";
export const decisionNoteLabel = (visit: VisitItem) =>
  visit.status === "rejected" ? "Motivo" : "Mensaje de la casa";

/** Lo que se escribieron la guardia y la casa sobre esta visita. */
export function VisitNotes({ visit }: { visit: VisitItem }) {
  const notes = [
    { label: noteLabel(visit), text: visit.note },
    { label: decisionNoteLabel(visit), text: visit.decisionNote },
  ].filter(({ text }) => text);
  if (notes.length === 0) return null;

  return (
    <dl className="mt-3 space-y-2 rounded-2xl bg-[#f3f3f7] px-4 py-3">
      {notes.map(({ label, text }) => (
        <div key={label}>
          <dt className="text-sm text-[#666670]">{label}</dt>
          <dd className="wrap-anywhere text-base font-medium text-[#1f1f24]">
            {text}
          </dd>
        </div>
      ))}
    </dl>
  );
}
