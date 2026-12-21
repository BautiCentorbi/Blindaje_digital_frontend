"use client";

import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import {
  changeMemberPin,
  fetchMembers,
  removeMember,
  setMemberDocument,
  type HouseholdMember,
} from "@/lib/api/household";
import { useAuth } from "@/lib/auth/auth-context";
import { saveTokens } from "@/lib/auth/auth-storage";
import { syncPush } from "@/lib/push";
import { isValidDocument, onlyDigits } from "@/lib/visits";
import { MemberForm } from "./member-form";
import { NotificationsCard } from "./notifications-card";
import { isValidPin, PinInput } from "./pin-input";

export function HouseholdView() {
  const { user } = useAuth();
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  // La administración puede cambiar al titular: vale lo que dice la lista, no lo guardado al ingresar.
  const current =
    members.find(({ id }) => id === user?.member?.id) ?? user?.member;
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMembers()
      .then(setMembers)
      .catch((cause) => setError(getErrorMessage(cause)));
  }, []);

  async function run(action: () => Promise<unknown>, done: string) {
    setError(null);
    setMessage(null);
    try {
      await action();
      setMembers(await fetchMembers());
      setMessage(done);
      return true;
    } catch (cause) {
      setError(getErrorMessage(cause));
      return false;
    }
  }

  async function changePin(id: number, pin: string) {
    const { session } = await changeMemberPin(id, pin);
    if (!session) return;
    saveTokens(session);
    // Al cambiar el PIN también se olvidan los dispositivos: este se vuelve a registrar.
    syncPush().catch(console.error);
  }

  return (
    <section className="mx-auto max-w-3xl space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
          Personas de tu residencia
        </h2>
        <p className="mt-1 text-sm text-[#666670]">
          Cualquiera de ellas puede autorizar un ingreso. Siempre queda
          registrado quién fue.
        </p>

        <div aria-live="polite" className="mt-3 text-sm font-medium">
          {error ? <p className="text-red-700">{error}</p> : null}
          {message ? <p className="text-emerald-700">{message}</p> : null}
        </div>

        <ul className="mt-3 divide-y divide-[#efeff4] rounded-[24px] border border-[#e7e7ee] bg-white px-4">
          {members.map((member) => (
            <MemberRow
              key={member.id}
              member={member}
              canChangePin={Boolean(
                current?.isOwner || current?.id === member.id,
              )}
              canChangeDocument={Boolean(current?.isOwner)}
              onChangeDocument={(document) =>
                run(
                  () => setMemberDocument(member.id, document),
                  document
                    ? `${member.fullName} ya puede ingresar mostrando su DNI.`
                    : `Se quitó el DNI de ${member.fullName}.`,
                )
              }
              canRemove={Boolean(current?.isOwner && !member.isOwner)}
              onChangePin={(pin) =>
                run(
                  () => changePin(member.id, pin),
                  `Se cambió el PIN de ${member.fullName} y se cerró su sesión en los demás dispositivos.`,
                )
              }
              onRemove={() =>
                run(
                  () => removeMember(member.id),
                  `${member.fullName} ya no puede autorizar ingresos.`,
                )
              }
            />
          ))}
        </ul>
      </div>

      <NotificationsCard />

      {current?.isOwner ? (
        <div className="rounded-[24px] border border-[#e7e7ee] bg-white p-5">
          <h3 className="mb-4 text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
            Agregar una persona
          </h3>
          <MemberForm
            submitLabel="Agregar"
            onAdded={(member) => {
              setError(null);
              setMembers((list) => [...list, member]);
              setMessage(`${member.fullName} ya puede entrar con su PIN.`);
            }}
          />
        </div>
      ) : null}
    </section>
  );
}

function MemberRow({
  member,
  canChangePin,
  canChangeDocument,
  canRemove,
  onChangePin,
  onChangeDocument,
  onRemove,
}: {
  member: HouseholdMember;
  canChangePin: boolean;
  canChangeDocument: boolean;
  canRemove: boolean;
  onChangePin: (pin: string) => Promise<boolean>;
  onChangeDocument: (document: string | null) => Promise<boolean>;
  onRemove: () => Promise<boolean>;
}) {
  const [mode, setMode] = useState<"idle" | "pin" | "document" | "remove">("idle");
  const [pin, setPin] = useState("");
  const [documentId, setDocumentId] = useState("");
  const details = [
    member.relationship,
    member.isOwner ? "Titular" : null,
    member.documentEnding
      ? `DNI terminado en ${member.documentEnding}`
      : "Sin DNI cargado",
  ];

  async function saveDocument(document: string | null) {
    if (await onChangeDocument(document)) {
      setDocumentId("");
      setMode("idle");
    }
  }

  async function handlePinSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isValidPin(pin) && (await onChangePin(pin))) {
      setPin("");
      setMode("idle");
    }
  }

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-base font-medium text-[#1f1f24]">
            {member.fullName}
          </p>
          <p className="text-sm text-[#666670]">
            {details.filter(Boolean).join(". ")}
          </p>
        </div>

        {mode === "idle" ? (
          <div className="flex flex-wrap gap-x-4 text-sm font-medium">
            {canChangeDocument ? (
              <button
                type="button"
                onClick={() => setMode("document")}
                className="min-h-11 text-[#6D28D9] underline"
              >
                {member.documentEnding ? "Cambiar DNI" : "Cargar DNI"}
              </button>
            ) : null}
            {canChangePin ? (
              <button
                type="button"
                onClick={() => setMode("pin")}
                className="min-h-11 text-[#6D28D9] underline"
              >
                Cambiar PIN
              </button>
            ) : null}
            {canRemove ? (
              <button
                type="button"
                onClick={() => setMode("remove")}
                className="min-h-11 text-red-700 underline"
              >
                Dar de baja
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {mode === "pin" ? (
        <form onSubmit={handlePinSubmit} className="mt-4 max-w-xs space-y-3">
          <p className="text-sm leading-6 text-[#4f4f59]">
            Se cierra la sesión de {member.fullName} en los demás dispositivos.
            Sirve si perdió el celular.
          </p>
          <PinInput label="PIN nuevo" value={pin} onChange={setPin} autoFocus isNew />
          <ConfirmButtons
            label="Guardar PIN"
            disabled={!isValidPin(pin)}
            onCancel={() => setMode("idle")}
          />
        </form>
      ) : null}

      {mode === "document" ? (
        <form
          className="mt-4 max-w-sm space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (isValidDocument(documentId)) {
              saveDocument(onlyDigits(documentId));
            }
          }}
        >
          <p className="text-sm leading-6 text-[#4f4f59]">
            Con el DNI cargado, la guardia registra el ingreso de{" "}
            {member.fullName} sin pedir autorización. Cargá solo a quienes viven
            en la casa.
          </p>
          <label className="block space-y-2 text-sm font-medium text-[#2f2f37]">
            <span>DNI</span>
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              value={documentId}
              onChange={(event) => setDocumentId(event.target.value)}
              className="h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-base font-normal text-[#1f1f24] outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
            />
          </label>
          <ConfirmButtons
            label="Guardar DNI"
            disabled={!isValidDocument(documentId)}
            onCancel={() => setMode("idle")}
          />
          {member.documentEnding ? (
            <button
              type="button"
              onClick={() => saveDocument(null)}
              className="min-h-11 text-sm font-medium text-red-700 underline"
            >
              Quitar el DNI
            </button>
          ) : null}
        </form>
      ) : null}

      {mode === "remove" ? (
        <form
          className="mt-4 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            onRemove();
          }}
        >
          <p className="text-sm text-[#4f4f59]">
            {member.fullName} pierde el acceso ahora mismo. Lo que ya autorizó
            sigue en el registro.
          </p>
          <ConfirmButtons
            label="Dar de baja"
            danger
            onCancel={() => setMode("idle")}
          />
        </form>
      ) : null}
    </li>
  );
}

function ConfirmButtons({
  label,
  disabled,
  danger,
  onCancel,
}: {
  label: string;
  disabled?: boolean;
  danger?: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex gap-2">
      <button
        type="submit"
        disabled={disabled}
        className={[
          "min-h-11 rounded-2xl px-4 text-sm font-medium text-white disabled:opacity-60",
          danger ? "bg-red-700" : "bg-[#6D28D9]",
        ].join(" ")}
      >
        {label}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="min-h-11 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59]"
      >
        Cancelar
      </button>
    </div>
  );
}
