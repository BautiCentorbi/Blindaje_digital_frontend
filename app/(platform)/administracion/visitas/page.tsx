import { GuardVisitsView } from "@/features/guard-visits/guard-visits-view";
import { isVisitFilter } from "@/features/guard-visits/visit-filters";

type Props = { searchParams: Promise<{ filtro?: string }> };

export default async function AdministracionVisitasPage({ searchParams }: Props) {
  const { filtro } = await searchParams;
  const filter = isVisitFilter(filtro) ? filtro : "all";
  return (
    <GuardVisitsView
      key={filter}
      isReadOnly
      initialFilter={filter}
    />
  );
}
