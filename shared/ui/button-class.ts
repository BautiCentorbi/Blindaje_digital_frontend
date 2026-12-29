const variants = {
  /** La acción principal de la pantalla o de la ventana: una sola. */
  primary: "bg-brand text-white shadow-card hover:bg-brand-strong",
  /** La acción principal de una fila o tarjeta que se repite. */
  highlight:
    "bg-brand-soft text-brand-strong hover:ring-2 hover:ring-inset hover:ring-brand/30",
  /** Una alternativa real, como cancelar o descartar. */
  secondary: "border border-line bg-surface text-body hover:bg-subtle hover:text-ink",
  /** Consultar o desplegar: sin borde ni fondo hasta que se apunta. */
  ghost: "text-brand hover:bg-brand-soft hover:text-brand-strong",
  /** Registrar un ingreso o dar algo por hecho. */
  success: "bg-ok text-white hover:bg-ok-strong",
  /** Rechazar o descartar: se distingue sin usar rojo pleno. */
  danger: "border border-no-line bg-surface text-no hover:bg-no-soft",
  /** El botón que confirma un rechazo. */
  dangerConfirm: "border-2 border-no bg-no-soft text-no hover:bg-surface",
};

/** El más chico mide 44 px de alto, lo mínimo para tocar. */
const sizes = {
  sm: "min-h-11 px-4 text-sm",
  md: "min-h-12 px-5 text-sm",
  lg: "min-h-14 px-5 text-base",
};

/**
 * Aspecto común de los botones: responden al apretarlos y se ven apagados si no sirven.
 * El tamaño va en `size`: una clase en `className` no pisa la de base.
 */
export const buttonClass = (
  variant: keyof typeof variants,
  className = "",
  size: keyof typeof sizes = "md",
) =>
  `inline-flex items-center justify-center gap-2 rounded-control font-semibold transition active:scale-[0.97] disabled:opacity-60 disabled:active:scale-100 ${sizes[size]} ${variants[variant]} ${className}`;
