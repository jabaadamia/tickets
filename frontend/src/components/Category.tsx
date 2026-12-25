import { Badge } from "@/components/ui/Badge";

export default function Category({ category }: { category: string }) {
  return <Badge variant="muted">{category}</Badge>;
}
