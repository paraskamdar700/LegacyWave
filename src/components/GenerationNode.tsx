import { memo } from 'react';
import type { NodeProps } from '@xyflow/react';

export interface GenerationNodeData extends Record<string, unknown> {
  roman: string;
  label: string;
}

export const GenerationNode = memo(function GenerationNode({ data }: NodeProps) {
  const { roman, label } = data as GenerationNodeData;
  return (
    <div className="pointer-events-none select-none pr-3 text-right">
      <div className="font-serif-editorial text-sm font-semibold tracking-wider text-[#78716C]">
        {roman}
      </div>
      <div className="text-[10px] font-medium tracking-wide text-[#A89F91]">{label}</div>
    </div>
  );
});
