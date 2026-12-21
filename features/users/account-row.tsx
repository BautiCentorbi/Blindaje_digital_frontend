"use client";

import { useState } from "react";
import type { HouseholdMember } from "@/lib/api/household";
import type { Account, AccountChanges } from "@/lib/api/users";
import { formatUnit } from "@/lib/units";
import { AccountEditForm } from "./account-edit-form";

const staffNames = {
  GUARD: "Guardia",
  SUPERVISOR: "Supervisor",
  STATION: "Puesto de lectura",
  ADMIN: "Administrador",
};

function getType({ role, unit }: Account) {
  if (role !== "RESIDENT") return staffNames[role];
  return unit ? formatUnit(unit) : "Residencia";
}

/** El titular es quien responde por la casa; hasta que entre alguien, el nombre con que se creó. */
export const getAccountName = ({ fullName, members }: Account) =>
  members.find(({ isOwner }) => isOwner)?.fullName ?? fullName;

const CANNOT_UNDO =
  "No se puede deshacer. El historial de visitas y la Bitácora se conservan.";

const getDeleteMessage = (account: Account) =>
  account.role === "RESIDENT"
    ? `Se elimina ${getType(account)}, de ${getAccountName(account)}, con todas sus personas. Nadie de la casa puede volver a entrar a la app y se cancelan sus visitas pendientes. ${CANNOT_UNDO}`
    : `Se elimina la cuenta de ${getAccountName(account)} y pierde el acceso ahora mismo. ${CANNOT_UNDO}`;

type Confirmation = {
  message: string;
  label: string;
  isDanger?: boolean;
  action: () => Promise<void>;
};

type AccountRowProps = {
  account: Account;
  onResetPassword: () => Promise<void>;
  onSetActive: (active: boolean) => Promise<void>;
  onResetPin: (member: HouseholdMember) => Promise<void>;
  onDelete: () => Promise<void>;
  onEdit: (changes: AccountChanges) => Promise<void>;
  onSetOwner: (member: HouseholdMember) => Promise<void>;
};

export function AccountRow({
  account,
  onResetPassword,
  onSetActive,
  onResetPin,
  onDelete,
  onEdit,
  onSetOwner,
}: AccountRowProps) {
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const isActive = account.status === "ACTIVE";

  async function run(action: () => Promise<void>) {
    setIsBusy(true);
    await action();
    setIsBusy(false);
    setConfirmation(null);
  }

  return (
    <li className="py-5">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <p
            className={[
              "mb-1.5 inline-block rounded-full px-3 py-1 text-sm font-medium",
              account.role === "RESIDENT"
                ? "bg-violet-100 text-violet-800"
                : "bg-slate-800 text-white",
            ].join(" ")}
          >
            {getType(account)}
          </p>
          <p className="text-lg font-semibold tracking-[-0.01em] text-[#18181b]">
            {getAccountName(account)}
            {isActive ? null : (
              <span className="ml-2 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                Suspendida
              </span>
            )}
          </p>
          <p className="mt-0.5 break-words text-sm text-[#666670]">
            {account.role === "RESIDENT" ? "Propietario. " : null}Usuario:{" "}
            {account.username}
          </p>
        </div>

        <div className="flex flex-wrap gap-x-5">
          <RowAction
            onClick={() => {
              setConfirmation(null);
              setIsEditing(true);
            }}
          >
            Editar
          </RowAction>
          <RowAction
            onClick={() =>
              setConfirmation({
                message:
                  "Se genera una contraseña nueva y se cierran todas las sesiones de esta cuenta.",
                label: "Generar contraseña",
                action: onResetPassword,
              })
            }
          >
            Nueva contraseña
          </RowAction>
          {isActive ? (
            <RowAction
              danger
              onClick={() =>
                setConfirmation({
                  message:
                    "Pierde el acceso ahora mismo, en todos sus dispositivos. Se puede reactivar después.",
                  label: "Suspender cuenta",
                  action: () => onSetActive(false),
                })
              }
            >
              Suspender
            </RowAction>
          ) : (
            <RowAction onClick={() => run(() => onSetActive(true))}>
              Reactivar
            </RowAction>
          )}
          <RowAction
            danger
            onClick={() =>
              setConfirmation({
                message: getDeleteMessage(account),
                label: "Eliminar para siempre",
                isDanger: true,
                action: onDelete,
              })
            }
          >
            Eliminar
          </RowAction>
        </div>
      </div>

      {account.role === "RESIDENT" && account.members.length === 0 ? (
        <p className="mt-2 text-sm text-[#666670]">
          Todavía nadie entró. La primera persona que lo haga queda como
          titular.
        </p>
      ) : null}

      {account.members.length > 0 ? (
        <ul className="mt-2 border-l-2 border-[#efeff4] pl-4">
          {account.members.map((member) => (
            <li
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-x-4 text-sm text-[#4f4f59]"
            >
              <span>
                {member.fullName}
                {member.isOwner ? " (titular)" : ""}
              </span>
              <span className="flex flex-wrap gap-x-5">
                {member.isOwner ? null : (
                  <RowAction
                    onClick={() =>
                      setConfirmation({
                        message: `${member.fullName} pasa a ser titular: carga los DNI y agrega o da de baja personas. ${getAccountName(account)} sigue en la casa hasta que el nuevo titular lo dé de baja.`,
                        label: "Cambiar titular",
                        action: () => onSetOwner(member),
                      })
                    }
                  >
                    Hacer titular
                  </RowAction>
                )}
                <RowAction
                  onClick={() =>
                    setConfirmation({
                      message: `Se genera un PIN nuevo para ${member.fullName}. Su casa recibe un aviso del cambio.`,
                      label: "Generar PIN",
                      action: () => onResetPin(member),
                    })
                  }
                >
                  Restablecer PIN
                </RowAction>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {isEditing ? (
        <AccountEditForm
          account={account}
          onSave={async (changes) => {
            await onEdit(changes);
            setIsEditing(false);
          }}
          onCancel={() => setIsEditing(false)}
        />
      ) : null}

      {confirmation ? (
        <div className="mt-3 rounded-2xl bg-[#f4f4f8] p-4">
          <p className="text-sm leading-6 text-[#1f1f24]">
            {confirmation.message}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => run(confirmation.action)}
              className={`min-h-11 rounded-2xl px-4 text-sm font-medium text-white disabled:opacity-60 ${confirmation.isDanger ? "bg-red-700" : "bg-[#18181b]"}`}
            >
              {confirmation.label}
            </button>
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              className="min-h-11 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59]"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function RowAction({
  danger,
  onClick,
  children,
}: {
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "min-h-11 text-sm font-medium underline",
        danger ? "text-red-700" : "text-[#6D28D9]",
      ].join(" ")}
    >
      {children}
    </button>
  );
}
