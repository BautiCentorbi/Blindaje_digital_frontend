"use client";

import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import {
  fetchMembers,
  startMemberSession,
  type HouseholdMember,
} from "@/lib/api/household";
import { useAuth } from "@/lib/auth/auth-context";
import { MemberForm } from "./member-form";
import { isValidPin, PinInput } from "./pin-input";

/** Antes de mostrar la residencia, pide saber quién está usando la cuenta. */
export function MemberGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  if (user?.role !== "resident") {
    return (
      <p className="text-sm text-[#666670]">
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
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : members === null ? (
        <p className="text-sm text-[#666670]">Cargando...</p>
      ) : members.length === 0 ? (
        <>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
            Creá tu perfil de titular
          </h2>
          <p className="mb-6 mt-2 text-sm leading-6 text-[#666670]">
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
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
            ¿Quién sos?
          </h2>
          <ul className="mt-5 space-y-2">
            {members.map((member) => (
              <li key={member.id}>
                <button
                  type="button"
                  onClick={() => setSelected(member)}
                  className="min-h-16 w-full rounded-2xl border border-[#e4e4ea] bg-white px-5 py-3 text-left transition hover:border-violet-300"
                >
                  <span className="block text-base font-medium text-[#1f1f24]">
                    {member.fullName}
                  </span>
                  {member.relationship ? (
                    <span className="block text-sm text-[#666670]">
                      {member.relationship}
                    </span>
                  ) : null}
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
      <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
        Hola, {member.fullName}
      </h2>
      <PinInput label="Ingresá tu PIN" value={pin} onChange={setPin} autoFocus />
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={!isValidPin(pin) || isSending}
        className="min-h-12 w-full rounded-2xl bg-[#6D28D9] px-4 text-sm font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSending ? "Entrando..." : "Entrar"}
      </button>
      <button
        type="button"
        onClick={onBack}
        className="min-h-12 w-full text-sm font-medium text-[#4f4f59] underline"
      >
        No soy yo
      </button>
    </form>
  );
}
