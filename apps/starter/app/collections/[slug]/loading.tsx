import { PublicLoading } from "@/components/public-loading";

export default function Loading() {
  return (
    <PublicLoading
      title="Public collection"
      back={{ href: "/collections", label: "All public collections" }}
    />
  );
}
