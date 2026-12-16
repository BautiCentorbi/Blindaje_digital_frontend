import { MemberGate } from "@/features/household/member-gate";

export default function ResidentesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MemberGate>{children}</MemberGate>;
}
