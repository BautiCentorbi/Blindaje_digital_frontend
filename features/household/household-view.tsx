"use client";

import { useEffect, useState } from "react";
import { UserPlus, Users } from "lucide-react";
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
import { buttonClass } from "@/shared/ui/button-class";
import { fieldClass, labelClass } from "@/shared/ui/field-class";
import { Notice } from "@/shared/ui/notice";
import { PanelCard } from "@/shared/ui/panel-card";
import { SkeletonRows } from "@/shared/ui/skeleton";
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
    <section className="mx-auto max-w-3xl space-y-4 lg:space-y-5">
      <PanelCard
        title="Personas de tu residencia"
        description="Cualquiera de ellas puede autorizar un ingreso. Siempre queda registrado quién fue."
        icon={Users}
        count={members.length}
      >
        {error ? (
          <div className="mt-3">
            <Notice tone="error">{error}</Notice>
          </div>
        ) : null}
        {/* Siempre presente, para que el lector de pantalla anuncie lo que aparezca. */}
        <div role="status">
          {message ? (
            <p className="mt-3 wrap-anywhere rounded-control bg-ok-soft px-4 py-3 text-sm font-semibold text-ok-strong">
              {message}
            </p>
          ) : null}
        </div>

        {members.length === 0 && !error ? (
          <SkeletonRows label="Cargando personas..." />
        ) : null}
        <ul className="mt-2 divide-y divide-line">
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
      </PanelCard>

      <NotificationsCard isSecondary />

      {current?.isOwner ? (
        <PanelCard title="Agregar una persona" icon={UserPlus}>
          <div className="mt-4">
            <MemberForm
              submitLabel="Agregar"
              onAdded={(member) => {
                setError(null);
                setMembers((list) => [...list, member]);
                setMessage(`${member.fullName} ya puede entrar con su PIN.`);
              }}
            />
          </div>
        </PanelCard>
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
  const [isBusy, setIsBusy] = useState(false);
  const details = [
    member.relationship,
    member.isOwner ? "Titular" : null,
    member.documentEnding
      ? `DNI terminado en ${member.documentEnding}`
      : "Sin DNI cargado",
  ];

  /** Un doble toque no tiene que mandar lo mismo dos veces. */
  async function send(action: () => Promise<boolean>) {
    if (isBusy) return false;
    setIsBusy(true);
    const done = await action();
    setIsBusy(false);
    return done;
  }

  async function saveDocument(document: string | null) {
    if (await send(() => onChangeDocument(document))) {
      setDocumentId("");
      setMode("idle");
    }
  }

  async function handlePinSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isValidPin(pin) && (await send(() => onChangePin(pin)))) {
      setPin("");
      setMode("idle");
    }
  }

  return (
    <li className="py-4">
      <div className="wrap-anywhere">
        <p className="text-lg font-semibold text-ink">{member.fullName}</p>
        <p className="text-sm text-muted">
          {details.filter(Boolean).join(". ")}
        </p>
      </div>

      {mode === "idle" && (canChangePin || canChangeDocument || canRemove) ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {canChangePin ? (
            <button
              type="button"
              onClick={() => setMode("pin")}
              className={buttonClass("highlight", "", "sm")}
            >
              Cambiar PIN
            </button>
          ) : null}
          {canChangeDocument ? (
            <button
              type="button"
              onClick={() => setMode("document")}
              className={buttonClass("secondary", "", "sm")}
            >
              {member.documentEnding ? "Cambiar DNI" : "Cargar DNI"}
            </button>
          ) : null}
          {/* Apartada de las demás: saca a alguien de la casa. */}
          {canRemove ? (
            <button
              type="button"
              onClick={() => setMode("remove")}
              className={buttonClass("danger", "ml-auto", "sm")}
            >
              Dar de baja
            </button>
          ) : null}
        </div>
      ) : null}

      {mode === "pin" ? (
        <form onSubmit={handlePinSubmit} className="mt-4 max-w-xs space-y-3">
          <p className="wrap-anywhere text-sm leading-6 text-body">
            Se cierra la sesión de {member.fullName} en los demás dispositivos.
            Sirve si perdió el celular.
          </p>
          <PinInput label="PIN nuevo" value={pin} onChange={setPin} autoFocus isNew />
          <ConfirmButtons
            label="Guardar PIN"
            disabled={!isValidPin(pin)}
            isBusy={isBusy}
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
          <p className="wrap-anywhere text-sm leading-6 text-body">
            Con el DNI cargado, la guardia registra el ingreso de{" "}
            {member.fullName} sin pedir autorización. Cargá solo a quienes viven
            en la casa.
          </p>
          <label className={`${labelClass} space-y-2`}>
            <span>DNI</span>
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              value={documentId}
              onChange={(event) => setDocumentId(event.target.value)}
              className={fieldClass}
            />
          </label>
          <ConfirmButtons
            label="Guardar DNI"
            disabled={!isValidDocument(documentId)}
            isBusy={isBusy}
            onCancel={() => setMode("idle")}
          />
          {member.documentEnding ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => saveDocument(null)}
              className={buttonClass("danger", "", "sm")}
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
            send(onRemove);
          }}
        >
          <p className="wrap-anywhere text-base text-ink">
            {member.fullName} pierde el acceso ahora mismo. Lo que ya autorizó
            sigue en el registro.
          </p>
          <ConfirmButtons
            label="Dar de baja"
            danger
            isBusy={isBusy}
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
  isBusy,
  onCancel,
}: {
  label: string;
  disabled?: boolean;
  danger?: boolean;
  isBusy: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="submit"
        disabled={disabled || isBusy}
        className={buttonClass(danger ? "dangerConfirm" : "highlight")}
      >
        {label}
      </button>
      <button
        type="button"
        disabled={isBusy}
        onClick={onCancel}
        className={buttonClass("secondary")}
      >
        Cancelar
      </button>
    </div>
  );
}
