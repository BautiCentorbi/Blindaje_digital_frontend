"use client";

import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import type { HouseholdMember } from "@/lib/api/household";
import {
  fetchAccounts,
  resetMemberPin,
  resetPassword,
  setAccountActive,
  type Account,
} from "@/lib/api/users";
import { useAuth } from "@/lib/auth/auth-context";
import { AccountForm } from "./account-form";
import { AccountRow } from "./account-row";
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
        title: `Contraseña nueva de ${account.fullName}`,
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

  const term = search.trim().toLowerCase();
  const visible = (accounts ?? []).filter((account) =>
    [
      account.fullName,
      account.unit,
      account.username,
      ...account.members.map((member) => member.fullName),
    ].some((text) => text?.toLowerCase().includes(term)),
  );

  function emptyMessage() {
    if (accounts === null) return error ? null : "Cargando cuentas...";
    return term
      ? "Ninguna cuenta coincide con la búsqueda."
      : "Todavía no hay cuentas.";
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_360px]">
      <section>
        <label className="block text-sm font-medium text-[#2f2f37]">
          Buscar
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Casa, nombre o usuario"
            className="mt-2 h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-base outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
          />
        </label>

        {error ? (
          <p role="alert" className="mt-4 text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}

        {visible.length > 0 ? (
          <ul className="mt-4 divide-y divide-[#efeff4] rounded-[24px] border border-[#e7e7ee] bg-white px-5">
            {visible.map((account) => (
              <AccountRow
                key={account.id}
                account={account}
                onResetPassword={() => handleResetPassword(account)}
                onSetActive={(active) => handleSetActive(account, active)}
                onResetPin={(member) => handleResetPin(account, member)}
              />
            ))}
          </ul>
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
