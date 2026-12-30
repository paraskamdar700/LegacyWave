import { memo } from 'react';
import { BaseEdge, type EdgeProps } from '@xyflow/react';

export interface LineageEdgeData extends Record<string, unknown> {
  busY?: number;
}

/**
 * Custom orthogonal lineage edge that routes strictly through a dedicated
 * horizontal bus lane (`data.busY`) so parallel family branches on the same
 * generation row never overlap on the same horizontal line.
 */
export const LineageEdge = memo(function LineageEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  style,
  data,
}: EdgeProps) {
  const customBusY = (data as LineageEdgeData | undefined)?.busY;
  const midY =
    typeof customBusY === 'number'
      ? Math.max(sourceY + 12, Math.min(targetY - 12, customBusY))
      : (sourceY + targetY) / 2;

  const dx = targetX - sourceX;
  const r = Math.min(8, Math.abs(dx) / 2, Math.abs(midY - sourceY) / 2, Math.abs(targetY - midY) / 2);

  let d: string;
  if (Math.abs(dx) < 1) {
    d = `M ${sourceX} ${sourceY} L ${targetX} ${targetY}`;
  } else {
    const dir = dx > 0 ? 1 : -1;
    d = [
      `M ${sourceX} ${sourceY}`,
      `L ${sourceX} ${midY - r}`,
      `Q ${sourceX} ${midY} ${sourceX + dir * r} ${midY}`,
      `L ${targetX - dir * r} ${midY}`,
      `Q ${targetX} ${midY} ${targetX} ${midY + r}`,
      `L ${targetX} ${targetY}`,
    ].join(' ');
  }

  return <BaseEdge id={id} path={d} style={style} />;
});
