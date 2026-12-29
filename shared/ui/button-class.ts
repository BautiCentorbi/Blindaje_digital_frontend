const variants = {
  /** La acción principal de la pantalla: una sola. */
  primary: "bg-brand text-white shadow-card hover:bg-brand-strong",
  secondary: "border border-line bg-surface text-body hover:border-brand/40 hover:text-brand",
  /** Registrar un ingreso o dar algo por hecho. */
  success: "bg-ok text-white hover:bg-ok-strong",
  /** Rechazar o descartar: se distingue sin usar rojo pleno. */
  danger: "border border-no-line bg-surface text-no hover:bg-no-soft",
  /** El botón que confirma un rechazo. */
  dangerConfirm: "border-2 border-no bg-no-soft text-no hover:bg-surface",
};

/** Aspecto común de los botones: responden al apretarlos y se ven apagados si no sirven. */
export const buttonClass = (variant: keyof typeof variants, className = "") =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 text-sm font-semibold transition active:scale-[0.97] disabled:opacity-60 disabled:active:scale-100 ${variants[variant]} ${className}`;
