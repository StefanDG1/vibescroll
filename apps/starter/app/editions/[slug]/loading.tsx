import { PublicLoading } from "@/components/public-loading";

export default function Loading() {
  return (
    <PublicLoading
      reader
      title="Public source edition"
      back={{ href: "/collections", label: "Public collections" }}
    />
  );
}
