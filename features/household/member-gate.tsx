"use client";

import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { getErrorMessage } from "@/lib/api/client";
import {
  fetchMembers,
  startMemberSession,
  type HouseholdMember,
} from "@/lib/api/household";
import { useAuth } from "@/lib/auth/auth-context";
import { buttonClass } from "@/shared/ui/button-class";
import { Notice } from "@/shared/ui/notice";
import { SkeletonRows } from "@/shared/ui/skeleton";
import { MemberForm } from "./member-form";
import { isValidPin, PinInput } from "./pin-input";

/** Antes de mostrar la residencia, pide saber quién está usando la cuenta. */
export function MemberGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  if (user?.role !== "resident") {
    return (
      <p className="text-sm text-muted">
        Esta sección es para las cuentas de residencias.
      </p>
    );
  }

  return user.member ? <>{children}</> : <MemberPicker />;
}

function MemberPicker() {
  const { selectMember } = useAuth();
  const [members, setMembers] = useState<HouseholdMember[] | null>(null);
  const [selected, setSelected] = useState<HouseholdMember | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMembers()
      .then(setMembers)
      .catch((cause) => setError(getErrorMessage(cause)));
  }, []);

  async function enter(member: HouseholdMember, pin: string) {
    const { member: person, ...tokens } = await startMemberSession(
      member.id,
      pin,
    );
    selectMember(person, tokens);
  }

  return (
    <section className="mx-auto max-w-md pt-4 sm:pt-10">
      {error ? (
        <Notice tone="error">{error}</Notice>
      ) : members === null ? (
        <SkeletonRows label="Cargando..." />
      ) : members.length === 0 ? (
        <>
          <h2 className="wrap-anywhere text-2xl font-semibold tracking-[-0.02em] text-ink">
            Creá tu perfil de titular
          </h2>
          <p className="mb-6 mt-2 text-base leading-7 text-muted">
            Vas a poder sumar al resto de tu casa. Cada persona responde con su
            PIN y queda registrado quién autorizó cada ingreso.
          </p>
          <MemberForm
            submitLabel="Crear y entrar"
            onAdded={enter}
            // Si llegó a crearse, aparece en la lista y entra con su PIN.
            onFailed={() =>
              fetchMembers().then(setMembers).catch(console.error)
            }
          />
        </>
      ) : selected ? (
        <PinForm
          key={selected.id}
          member={selected}
          onSubmit={(pin) => enter(selected, pin)}
          onBack={() => setSelected(null)}
        />
      ) : (
        <>
          <h2 className="wrap-anywhere text-2xl font-semibold tracking-[-0.02em] text-ink">
            ¿Quién sos?
          </h2>
          <ul className="mt-5 space-y-2">
            {members.map((member) => (
              <li key={member.id}>
                <button
                  type="button"
                  onClick={() => setSelected(member)}
                  className="flex min-h-20 w-full items-center gap-3 rounded-card bg-surface px-5 py-3 text-left shadow-card transition hover:ring-2 hover:ring-inset hover:ring-brand/40 active:scale-[0.99]"
                >
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    <span className="block text-xl font-semibold text-ink">
                      {member.fullName}
                    </span>
                    {member.relationship ? (
                      <span className="block text-sm text-muted">
                        {member.relationship}
                      </span>
                    ) : null}
                  </span>
                  <ChevronRight aria-hidden className="h-6 w-6 shrink-0 text-brand" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function PinForm({
  member,
  onSubmit,
  onBack,
}: {
  member: HouseholdMember;
  onSubmit: (pin: string) => Promise<void>;
  onBack: () => void;
}) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidPin(pin) || isSending) return;
    setIsSending(true);
    setError(null);
    try {
      await onSubmit(pin);
    } catch (cause) {
      setError(getErrorMessage(cause));
      setPin("");
      setIsSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <h2 className="wrap-anywhere text-2xl font-semibold tracking-[-0.02em] text-ink">
        Hola, {member.fullName}
      </h2>
      <PinInput label="Ingresá tu PIN" value={pin} onChange={setPin} autoFocus />
      {error ? <Notice tone="error">{error}</Notice> : null}
      <button
        type="submit"
        disabled={!isValidPin(pin) || isSending}
        className={buttonClass("primary", "w-full", "lg")}
      >
        {isSending ? "Entrando..." : "Entrar"}
      </button>
      <button
        type="button"
        onClick={onBack}
        className={buttonClass("ghost", "w-full", "lg")}
      >
        No soy yo
      </button>
    </form>
  );
}
