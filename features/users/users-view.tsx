"use client";

import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import type { HouseholdMember } from "@/lib/api/household";
import {
  deleteAccount,
  fetchAccounts,
  resetMemberPin,
  resetPassword,
  setAccountActive,
  setOwner,
  updateAccount,
  type Account,
  type AccountChanges,
} from "@/lib/api/users";
import { useAuth } from "@/lib/auth/auth-context";
import { formatUnit } from "@/lib/units";
import { AccountForm } from "./account-form";
import { AccountRow, getAccountName } from "./account-row";
import { OwnPasswordCard } from "./own-password-card";
import { SecretDialog, type Secret } from "./secret-dialog";

export function UsersView() {
  const { user } = useAuth();

  return user?.role === "admin_global" ? (
    <UsersManager />
  ) : (
    <p className="text-sm text-[#666670]">
      Solo la administración puede ver esta sección.
    </p>
  );
}

const accessEntries = (account: Account, password: string) => [
  { label: "Usuario", value: account.username },
  { label: "Contraseña", value: password },
];

function UsersManager() {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [search, setSearch] = useState("");
  const [secret, setSecret] = useState<Secret | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAccounts()
      .then(setAccounts)
      .catch((cause) => setError(getErrorMessage(cause)));
  }, []);

  async function run(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  }

  const handleResetPassword = (account: Account) =>
    run(async () => {
      const { password } = await resetPassword(account.id);
      setSecret({
        title: `Contraseña nueva de ${getAccountName(account)}`,
        entries: accessEntries(account, password),
      });
    });

  const handleResetPin = (account: Account, member: HouseholdMember) =>
    run(async () => {
      const { pin } = await resetMemberPin(account.id, member.id);
      setSecret({
        title: `PIN nuevo de ${member.fullName}`,
        entries: [{ label: "PIN", value: pin }],
      });
    });

  const handleSetActive = (account: Account, active: boolean) =>
    run(async () => {
      const { status } = await setAccountActive(account.id, active);
      setAccounts((list) =>
        (list ?? []).map((item) =>
          item.id === account.id ? { ...item, status } : item,
        ),
      );
    });

  // Sin run: el error se muestra junto al formulario, que queda abierto.
  async function handleEdit(account: Account, changes: AccountChanges) {
    const updated = await updateAccount(account.id, changes);
    setAccounts((list) =>
      (list ?? []).map((item) =>
        item.id === account.id ? { ...item, ...updated } : item,
      ),
    );
  }

  const handleSetOwner = (account: Account, member: HouseholdMember) =>
    run(async () => {
      await setOwner(account.id, member.id);
      setAccounts((list) =>
        (list ?? []).map((item) =>
          item.id === account.id
            ? {
                ...item,
                fullName: member.fullName,
                members: item.members.map((other) => ({
                  ...other,
                  isOwner: other.id === member.id,
                })),
              }
            : item,
        ),
      );
    });

  const handleDelete = (account: Account) =>
    run(async () => {
      await deleteAccount(account.id);
      setAccounts((list) => (list ?? []).filter(({ id }) => id !== account.id));
    });

  const term = search.trim().toLowerCase();
  const visible = (accounts ?? []).filter((account) =>
    [
      account.fullName,
      account.unit && formatUnit(account.unit),
      account.username,
      ...account.members.map((member) => member.fullName),
    ].some((text) => text?.toLowerCase().includes(term)),
  );

  const groups = [
    {
      title: "Residencias",
      accounts: visible
        .filter(({ role }) => role === "RESIDENT")
        .sort((left, right) =>
          (left.unit ?? "").localeCompare(right.unit ?? "", "es", {
            numeric: true,
          }),
        ),
    },
    {
      title: "Personal",
      accounts: visible.filter(({ role }) =>
        ["GUARD", "SUPERVISOR"].includes(role),
      ),
    },
    {
      title: "Administración",
      accounts: visible.filter(({ role }) => role === "ADMIN"),
    },
    {
      title: "Puestos de lectura",
      accounts: visible.filter(({ role }) => role === "STATION"),
    },
  ].filter((group) => group.accounts.length > 0);

  function emptyMessage() {
    if (accounts === null) return error ? null : "Cargando cuentas...";
    return term
      ? "Ninguna cuenta coincide con la búsqueda."
      : "Todavía no hay cuentas.";
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section>
        <label className="block text-sm font-medium text-[#2f2f37]">
          Buscar
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Número, nombre o usuario"
            className="mt-2 h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-base outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
          />
        </label>

        {error ? (
          <p role="alert" className="mt-4 text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}

        {groups.length > 0 ? (
          groups.map((group) => (
          <div key={group.title} className="mt-6">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
            {group.title} ({group.accounts.length})
          </h2>
          <ul className="mt-3 divide-y divide-[#efeff4] rounded-[24px] border border-[#e7e7ee] bg-white px-5">
            {group.accounts.map((account) => (
              <AccountRow
                key={account.id}
                account={account}
                onResetPassword={() => handleResetPassword(account)}
                onSetActive={(active) => handleSetActive(account, active)}
                onResetPin={(member) => handleResetPin(account, member)}
                onDelete={() => handleDelete(account)}
                onEdit={(changes) => handleEdit(account, changes)}
                onSetOwner={(member) => handleSetOwner(account, member)}
              />
            ))}
          </ul>
          </div>
          ))
        ) : (
          <p className="mt-4 text-sm text-[#666670]">{emptyMessage()}</p>
        )}
      </section>

      <div className="space-y-6">
        <AccountForm
          onCreated={(account, password) => {
            setAccounts((list) => [account, ...(list ?? [])]);
            setSecret({
              title: `Se creó la cuenta de ${account.fullName}`,
              entries: accessEntries(account, password),
            });
          }}
        />
        <OwnPasswordCard />
      </div>

      {secret ? (
        <SecretDialog secret={secret} onClose={() => setSecret(null)} />
      ) : null}
    </div>
  );
}
