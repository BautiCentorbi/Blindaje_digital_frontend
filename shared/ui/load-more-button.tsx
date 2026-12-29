import { buttonClass } from "./button-class";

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
      className={buttonClass("secondary", "w-full")}
    >
      {isLoading ? "Cargando..." : "Ver anteriores"}
    </button>
  );
}
