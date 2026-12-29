import { CircleAlert, WifiOff } from "lucide-react";

const tones = {
  /** Se cortó la conexión en vivo. */
  offline: { icon: WifiOff, role: "status", style: "bg-wait-soft text-wait" },
  error: { icon: CircleAlert, role: "alert", style: "bg-no-soft text-no" },
} as const;

/** Aviso de una pantalla sobre lo que no se puede confiar o no salió. */
export function Notice({
  tone,
  children,
}: {
  tone: keyof typeof tones;
  children: React.ReactNode;
}) {
  const { icon: Icon, role, style } = tones[tone];
  return (
    <p
      role={role}
      className={`flex items-start gap-3 rounded-card px-4 py-3 text-sm font-semibold ${style}`}
    >
      <Icon aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </p>
  );
}
