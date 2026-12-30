import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Camera } from 'lucide-react';
import type { PersonNodeData } from '../utils/layout';
import { getDisplayName, getPrimaryPhoto } from '../types/family';

function getYear(dateStr?: string): string {
  if (!dateStr) return '';
  const m = dateStr.match(/\d{4}/);
  return m ? m[0] : dateStr;
}

function getInitials(firstName: string, lastName: string): string {
  const f = firstName.trim().charAt(0).toUpperCase();
  const l = lastName.trim().charAt(0).toUpperCase();
  return `${f}${l}` || '?';
}

export const PersonNode = memo(function PersonNode({ data }: NodeProps) {
  const { person, isSelected, isHighlighted, isDimmed } = data as PersonNodeData;
  const primaryPhoto = getPrimaryPhoto(person);
  const birthYear = getYear(person.birthDate);
  const deathYear = getYear(person.deathDate);
  const isDeceased = Boolean(person.deathDate?.trim());
  const lifespan = birthYear || deathYear ? `${birthYear || '?'} – ${deathYear || 'Present'}` : '';

  const avatarBg =
    person.gender === 'female'
      ? 'bg-[#F8EBEE] text-[#8E4F5E] border-[#EED5DC]'
      : person.gender === 'male'
        ? 'bg-[#EAF1F7] text-[#4C6D8A] border-[#D3E1EC]'
        : 'bg-[#F1ECE4] text-[#57534E] border-[#E2DAD0]';

  const cardTheme =
    person.gender === 'female'
      ? isSelected
        ? 'border-[#8C6A4A] bg-[#FFFBFC] ring-2 ring-[#8C6A4A]/25 shadow-md'
        : isHighlighted
          ? 'border-[#C8A889] bg-[#FFFBFC] ring-2 ring-[#8C6A4A]/15 shadow-md'
          : 'border-[#EDE1E4] bg-[#FFFCFD] hover:border-[#D9C0C7] shadow-[0_2px_10px_rgba(28,25,23,0.04)]'
      : person.gender === 'male'
        ? isSelected
          ? 'border-[#8C6A4A] bg-[#FAFDFE] ring-2 ring-[#8C6A4A]/25 shadow-md'
          : isHighlighted
            ? 'border-[#C8A889] bg-[#FAFDFE] ring-2 ring-[#8C6A4A]/15 shadow-md'
            : 'border-[#DFE7EE] bg-[#FCFDFE] hover:border-[#C2D3E0] shadow-[0_2px_10px_rgba(28,25,23,0.04)]'
        : isSelected
          ? 'border-[#8C6A4A] bg-white ring-2 ring-[#8C6A4A]/25 shadow-md'
          : isHighlighted
            ? 'border-[#C8A889] bg-white ring-2 ring-[#8C6A4A]/15 shadow-md'
            : 'border-[#E5DDD1] bg-white hover:border-[#CFC4B4] shadow-[0_2px_10px_rgba(28,25,23,0.04)]';

  const placeShort = person.birthPlace ? person.birthPlace.split(',')[0].trim() : '';

  return (
    <div
      className={`group relative flex h-[164px] w-[296px] cursor-grab flex-col justify-between rounded-xl border p-4 transition-all active:cursor-grabbing ${cardTheme} ${
        isDimmed ? 'opacity-30' : 'opacity-100'
      }`}
    >
      <Handle
        id="top"
        type="target"
        position={Position.Top}
        className="!h-1.5 !w-1.5 !border-0 !bg-[#A89F91]"
      />
      <Handle
        id="left-source"
        type="source"
        position={Position.Left}
        style={{ top: '50%' }}
        className="!h-1 !w-1 !border-0 !bg-transparent"
      />
      <Handle
        id="right-source"
        type="source"
        position={Position.Right}
        style={{ top: '50%' }}
        className="!h-1 !w-1 !border-0 !bg-transparent"
      />

      <div className="flex items-center gap-3.5">
        {primaryPhoto ? (
          <img
            src={primaryPhoto.dataUrl}
            alt={getDisplayName(person)}
            className="h-20 w-20 shrink-0 rounded-full border-2 border-white object-cover shadow-sm ring-1 ring-[#E5DDD1]"
          />
        ) : (
          <div
            className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full border text-lg font-semibold tracking-wide ${avatarBg}`}
          >
            {getInitials(person.firstName, person.lastName)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] font-semibold text-[#1C1917]">
            {isDeceased ? `Late ${getDisplayName(person)}` : getDisplayName(person)}
          </div>
          {person.maidenName && (
            <div className="truncate text-[11px] italic text-[#78716C]">
              née {person.maidenName}
            </div>
          )}
          {placeShort && (
            <div className="truncate text-[11px] text-[#78716C]">{placeShort}</div>
          )}
          {lifespan && (
            <div className="mt-0.5 text-[11px] tabular-nums text-[#8C8479]">{lifespan}</div>
          )}
        </div>
      </div>

      {(person.occupation || person.customTags.length > 0 || person.photos.length > 0) && (
        <div className="flex items-end justify-between gap-2 border-t border-[#EFE9DF] pt-2.5">
          <div className="min-w-0 flex-1">
            {person.occupation && (
              <div className="truncate text-[11px] font-medium text-[#44403C]">
                {person.occupation}
              </div>
            )}
            {person.customTags.length > 0 && (
              <div className="mt-0.5 truncate text-[10px] text-[#8C8479]">
                {person.customTags.slice(0, 2).join(' · ')}
                {person.customTags.length > 2 ? ` +${person.customTags.length - 2}` : ''}
              </div>
            )}
          </div>
          {person.photos.length > 0 && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] text-[#A89F91]">
              <Camera className="h-3 w-3" />
              {person.photos.length}
            </span>
          )}
        </div>
      )}

      <Handle
        id="bottom"
        type="source"
        position={Position.Bottom}
        className="!h-1.5 !w-1.5 !border-0 !bg-[#A89F91]"
      />
    </div>
  );
});
