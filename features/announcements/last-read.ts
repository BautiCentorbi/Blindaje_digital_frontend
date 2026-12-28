/** Último comunicado que vio cada persona en este dispositivo. */
const storageKey = (memberId: number) => `comunicado-leido-${memberId}`;

export const getLastRead = (memberId: number) =>
  Number(localStorage.getItem(storageKey(memberId)) ?? 0);

export const saveLastRead = (memberId: number, id: number) =>
  localStorage.setItem(storageKey(memberId), String(id));
