type LoadMoreButtonProps = {
  isLoading: boolean;
  onClick: () => void;
};

/** Al pie de una lista que se carga por páginas. */
export function LoadMoreButton({ isLoading, onClick }: LoadMoreButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isLoading}
      className="min-h-12 w-full rounded-2xl border border-[#e4e4ea] bg-white px-5 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9] disabled:opacity-60"
    >
      {isLoading ? "Cargando..." : "Ver anteriores"}
    </button>
  );
}
