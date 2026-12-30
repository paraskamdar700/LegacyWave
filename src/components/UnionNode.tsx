import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Infinity as RingsIcon } from 'lucide-react';
import type { UnionNodeData } from '../utils/layout';

function getYear(dateStr?: string): string {
  if (!dateStr) return '';
  const m = dateStr.match(/\d{4}/);
  return m ? m[0] : '';
}

export const UnionNode = memo(function UnionNode({ data }: NodeProps) {
  const { union, isDimmed } = data as UnionNodeData;
  const year = getYear(union.startDate);
  const isDivorced = union.status === 'divorced' || union.status === 'separated';

  return (
    <div
      title={
        union.startDate
          ? `${union.status} (${union.startDate})${union.location ? ` · ${union.location}` : ''}`
          : union.status
      }
      className={`relative flex h-7 w-7 items-center justify-center rounded-full border bg-[#FBF9F4] shadow-2xs transition-opacity ${
        isDivorced
          ? 'border-[#C8BFB2] text-[#A89F91]'
          : 'border-[#B08A68] text-[#8C6A4A]'
      } ${isDimmed ? 'opacity-25' : 'opacity-100'}`}
    >
      {year && (
        <span className="pointer-events-none absolute -top-4 whitespace-nowrap text-[9.5px] font-medium tracking-wide text-[#8C6A4A]">
          m. {year}
        </span>
      )}
      <Handle
        id="top"
        type="target"
        position={Position.Top}
        className="!h-1 !w-1 !border-0 !bg-transparent"
      />
      <Handle
        id="left"
        type="target"
        position={Position.Left}
        style={{ top: '50%' }}
        className="!h-1 !w-1 !border-0 !bg-transparent"
      />
      <Handle
        id="right"
        type="target"
        position={Position.Right}
        style={{ top: '50%' }}
        className="!h-1 !w-1 !border-0 !bg-transparent"
      />
      <RingsIcon className="h-3.5 w-3.5" />
      <Handle
        id="bottom"
        type="source"
        position={Position.Bottom}
        className="!h-1 !w-1 !border-0 !bg-[#A89F91]"
      />
    </div>
  );
});
