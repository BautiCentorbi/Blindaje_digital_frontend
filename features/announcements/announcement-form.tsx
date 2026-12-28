"use client";

import { useEffect, useId, useRef, useState } from "react";
import { sendAnnouncement, type Announcement } from "@/lib/api/announcements";
import { getErrorMessage } from "@/lib/api/client";
import { fetchResidents, type ResidentOption } from "@/lib/api/visits";
import { formatUnit } from "@/lib/units";

const residenceName = ({ fullName, unit }: ResidentOption) =>
  unit ? `${formatUnit(unit)} · ${fullName}` : fullName;

const FIELD =
  "w-full rounded-2xl border border-[#dddde6] bg-white px-4 py-3 text-base text-[#1f1f24] outline-none placeholder:text-[#767680] focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 disabled:bg-[#f7f7fa]";

/** Escribe un comunicado, para todas las residencias o una, y pide confirmación antes de enviarlo. */
export function AnnouncementForm({
  onSent,
}: {
  onSent: (announcement: Announcement) => void;
}) {
  const formId = useId();
  /** El mismo hasta que se envía o cambia el texto: reintentar no lo manda dos veces. */
  const requestId = useRef<string | null>(null);
  const [residents, setResidents] = useState<ResidentOption[]>([]);
  const [residentId, setResidentId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [step, setStep] = useState<"writing" | "confirming" | "sending">(
    "writing",
  );
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isWriting = step === "writing";
  const recipient = residents.find(({ id }) => String(id) === residentId);

  useEffect(() => {
    let active = true;
    fetchResidents()
      .then((list) => {
        if (active) setResidents(list);
      })
      // Sin la lista se puede escribir igual a todas.
      .catch(console.error);
    return () => {
      active = false;
    };
  }, []);

  function handleReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isWriting || !title.trim() || !body.trim()) return;
    setIsSent(false);
    setError(null);
    setStep("confirming");
  }

  async function handleSend() {
    setStep("sending");
    setError(null);
    requestId.current ??= crypto.randomUUID();
    try {
      onSent(
        await sendAnnouncement({
          requestId: requestId.current,
          residentId: recipient?.id ?? null,
          title,
          body,
        }),
      );
      requestId.current = null;
      setResidentId("");
      setTitle("");
      setBody("");
      setIsSent(true);
      setStep("writing");
    } catch (cause) {
      setError(getErrorMessage(cause));
      setStep("confirming");
    }
  }

  return (
    <form
      onSubmit={handleReview}
      className="space-y-4 rounded-[24px] border border-[#e7e7ee] bg-white p-5"
    >
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
        Nuevo comunicado
      </h2>
      <div className="space-y-2">
        <label
          htmlFor={`${formId}-to`}
          className="block text-sm font-medium text-[#2f2f37]"
        >
          Para
        </label>
        <select
          id={`${formId}-to`}
          value={residentId}
          onChange={(event) => {
            requestId.current = null;
            setResidentId(event.target.value);
          }}
          disabled={!isWriting}
          className={FIELD}
        >
          <option value="">Todas las residencias</option>
          {residents.map((resident) => (
            <option key={resident.id} value={resident.id}>
              {residenceName(resident)}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <label
          htmlFor={`${formId}-title`}
          className="block text-sm font-medium text-[#2f2f37]"
        >
          Título
        </label>
        <input
          id={`${formId}-title`}
          value={title}
          onChange={(event) => {
            requestId.current = null;
            setTitle(event.target.value);
          }}
          disabled={!isWriting}
          maxLength={80}
          placeholder="Por ejemplo: corte de agua el jueves"
          className={FIELD}
        />
      </div>
      <div className="space-y-2">
        <label
          htmlFor={`${formId}-body`}
          className="block text-sm font-medium text-[#2f2f37]"
        >
          Mensaje
        </label>
        <textarea
          id={`${formId}-body`}
          value={body}
          onChange={(event) => {
            requestId.current = null;
            setBody(event.target.value);
          }}
          disabled={!isWriting}
          maxLength={1000}
          rows={5}
          className={`${FIELD} resize-none`}
        />
      </div>

      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}

      {isWriting ? (
        <button
          type="submit"
          disabled={!title.trim() || !body.trim()}
          className="min-h-12 w-full rounded-2xl bg-[#6D28D9] px-5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-60 sm:w-auto"
        >
          Revisar y enviar
        </button>
      ) : (
        <div className="rounded-2xl bg-amber-50 p-4">
          <p className="text-sm leading-6 text-amber-900">
            {recipient
              ? `Le llega solo a ${residenceName(recipient)}, a todas las personas de la casa, con una notificación a quienes activaron los avisos.`
              : "Les llega a todas las residencias del barrio, con una notificación a quienes activaron los avisos."}{" "}
            Después no se puede editar ni borrar.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSend}
              disabled={step === "sending"}
              className="min-h-12 rounded-2xl bg-[#6D28D9] px-5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-60"
            >
              {step === "sending"
                ? "Enviando..."
                : recipient
                  ? "Enviar a la residencia"
                  : "Enviar a todos"}
            </button>
            <button
              type="button"
              onClick={() => setStep("writing")}
              disabled={step === "sending"}
              className="min-h-12 rounded-2xl border border-[#e4e4ea] bg-white px-5 text-sm font-medium text-[#4f4f59] disabled:opacity-60"
            >
              Seguir editando
            </button>
          </div>
        </div>
      )}

      <p
        role="status"
        className="text-sm font-medium text-emerald-800 empty:hidden"
      >
        {isSent ? "El comunicado se envió." : null}
      </p>
    </form>
  );
}
