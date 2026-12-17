import type { AdminSummary } from "@/lib/api/admin";

const BAR_AREA_PX = 112;

/** AAAA-MM-DD al mediodía: así ningún huso horario lo corre de día. */
const toDate = (day: string) => new Date(`${day}T12:00:00`);

const formatLong = (day: string) =>
  toDate(day).toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

const formatShort = (day: string) =>
  toDate(day).toLocaleDateString("es-AR", { weekday: "short" });

/** Una barra por día con su número: no hace falta eje ni leyenda. */
export function WeekEntriesChart({ week }: { week: AdminSummary["week"] }) {
  const highest = Math.max(...week.map(({ entries }) => entries), 1);

  return (
    <ol className="mt-5 grid grid-cols-7 gap-1">
      {week.map(({ date, entries }, index) => {
        const isToday = index === week.length - 1;
        return (
          <li
            key={date}
            title={`${formatLong(date)}: ${entries} ${entries === 1 ? "ingreso" : "ingresos"}`}
            className="group flex flex-col items-center"
          >
            <span
              aria-hidden
              className="flex w-full flex-col items-center justify-end border-b border-[#d9d9e3]"
              style={{ height: BAR_AREA_PX + 24 }}
            >
              <span className="text-sm font-medium tabular-nums text-[#1f1f24]">
                {entries}
              </span>
              <span
                className="mt-1 w-full max-w-6 rounded-t bg-[#6D28D9] transition group-hover:bg-violet-800"
                style={{ height: (entries / highest) * BAR_AREA_PX }}
              />
            </span>
            <span
              aria-hidden
              className={`mt-2 text-sm ${isToday ? "font-semibold text-[#18181b]" : "text-[#666670]"}`}
            >
              {isToday ? "hoy" : formatShort(date)}
            </span>
            <span className="sr-only">
              {formatLong(date)}: {entries} ingresos
            </span>
          </li>
        );
      })}
    </ol>
  );
}
