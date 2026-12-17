import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f4f4f6] p-6">
      <div className="max-w-sm">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
          Esta página no existe
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#666670]">
          Puede que la dirección esté mal escrita o que la página haya cambiado
          de lugar.
        </p>
        <Link
          href="/home"
          className="mt-5 flex min-h-12 w-full items-center justify-center rounded-2xl bg-[#6D28D9] px-4 text-sm font-medium text-white transition hover:bg-violet-700"
        >
          Volver a la app
        </Link>
      </div>
    </main>
  );
}
