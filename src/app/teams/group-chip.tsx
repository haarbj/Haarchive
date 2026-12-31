import type { Group } from "@/app/teams/sample-data";
import { GROUP_LABEL } from "@/app/teams/sample-data";

export function GroupChip({ group }: { group: Group }) {
  return (
    <span className="gchip">
      <span className={`gdot ${group}`} aria-hidden="true" />
      {GROUP_LABEL[group]}
    </span>
  );
}
