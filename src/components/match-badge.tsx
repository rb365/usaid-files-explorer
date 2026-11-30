import { Badge } from "@/components/ui/badge";
import { formatConfidence } from "@/lib/format";

export function MatchBadge({ confidence, method }: { confidence: unknown; method: unknown }) {
  return (
    <Badge variant="outline" className="h-auto max-w-full gap-1 whitespace-normal">
      matched
      <span className="text-muted-foreground">{formatConfidence(confidence)}</span>
      <span className="text-muted-foreground">{String(method ?? "")}</span>
    </Badge>
  );
}
