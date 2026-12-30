import { useState, type ChangeEvent } from 'react';
import {
  X,
  UserPlus,
  HeartHandshake,
  Baby,
  Trash2,
  Plus,
  Star,
  Upload,
  Tag,
  GitBranch,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import {
  createId,
  getDisplayName,
  type FamilyTreeData,
  type Gender,
  type Person,
  type PhotoItem,
  type Union,
  type UnionStatus,
} from '../types/family';
import { compressImageFile } from '../utils/image';
import { calculateRelationship, type RelationshipResult } from '../utils/relationship';

interface PersonInspectorProps {
  person: Person;
  tree: FamilyTreeData;
  onClose: () => void;
  onUpdate: (patch: Partial<Person>) => void;
  onUpdateUnion: (unionId: string, patch: Partial<Union>) => void;
  onDelete: () => void;
  onAddParent: () => void;
  onAddSpouse: () => void;
  onAddChild: () => void;
  onMoveSibling?: (direction: 'left' | 'right') => void;
  canMoveSibling?: boolean;
  onHighlightRelationship: (result: RelationshipResult | null) => void;
}

const RELIGION_OPTIONS = [
  'Hinduism',
  'Islam',
  'Christianity',
  'Sikhism',
  'Buddhism',
  'Jainism',
  'Zoroastrianism (Parsi)',
  'Judaism',
  'Other',
  'Prefer not to say',
];

export function PersonInspector({
  person,
  tree,
  onClose,
  onUpdate,
  onUpdateUnion,
  onDelete,
  onAddParent,
  onAddSpouse,
  onAddChild,
  onMoveSibling,
  canMoveSibling,
  onHighlightRelationship,
}: PersonInspectorProps) {
  const [newTag, setNewTag] = useState('');
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoItem | null>(null);
  const [comparePersonId, setComparePersonId] = useState('');

  const otherPeople = Object.values(tree.people)
    .filter((p) => p.id !== person.id)
    .sort((a, b) => getDisplayName(a).localeCompare(getDisplayName(b)));

  const quickRelation =
    comparePersonId && tree.people[comparePersonId]
      ? calculateRelationship(tree, person.id, comparePersonId)
      : null;

  const personUnions = Object.values(tree.unions).filter(
    (u) => (u.partner1Id === person.id || u.partner2Id === person.id) && u.partner2Id
  );

  const handleAddTag = () => {
    const trimmed = newTag.trim();
    if (!trimmed) return;
    if (!person.customTags.includes(trimmed)) {
      onUpdate({ customTags: [...person.customTags, trimmed] });
    }
    setNewTag('');
  };

  const handleRemoveTag = (tag: string) => {
    onUpdate({ customTags: person.customTags.filter((t) => t !== tag) });
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploading(true);
    try {
      const added: PhotoItem[] = [];
      for (const file of files) {
        const dataUrl = await compressImageFile(file);
        added.push({
          id: createId('img'),
          dataUrl,
          caption: file.name.replace(/\.[^.]+$/, ''),
          isPrimary: person.photos.length === 0 && added.length === 0,
          addedAt: new Date().toISOString(),
        });
      }
      onUpdate({ photos: [...person.photos, ...added] });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSetPrimary = (photoId: string) => {
    onUpdate({
      photos: person.photos.map((p) => ({ ...p, isPrimary: p.id === photoId })),
    });
  };

  const handleDeletePhoto = (photoId: string) => {
    const remaining = person.photos.filter((p) => p.id !== photoId);
    if (remaining.length > 0 && !remaining.some((p) => p.isPrimary)) {
      remaining[0] = { ...remaining[0], isPrimary: true };
    }
    onUpdate({ photos: remaining });
  };

  const handleCaptionChange = (photoId: string, caption: string) => {
    onUpdate({
      photos: person.photos.map((p) => (p.id === photoId ? { ...p, caption } : p)),
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/35 backdrop-blur-[2px] lg:static lg:inset-auto lg:z-auto lg:bg-transparent lg:backdrop-blur-none">
      <div className="flex-1 lg:hidden" onClick={onClose} aria-hidden="true" />
      <aside className="flex h-full w-full max-w-md flex-col border-l border-[#E5DDD1] bg-[#FBF9F4] text-[#1C1917] shadow-2xl lg:w-[390px]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E5DDD1] px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-[#1C1917]">
            {person.deathDate?.trim() ? `Late ${getDisplayName(person)}` : getDisplayName(person)}
          </h2>
          <p className="text-xs text-[#78716C]">Edit profile, tags &amp; photos</p>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white"
          aria-label="Close inspector"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Quick Add Relationships */}
      <div className="grid grid-cols-3 gap-2 border-b border-[#E5DDD1] bg-[#F7F3EC] px-5 py-3">
        <button
          onClick={onAddParent}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD3C4] bg-white px-2.5 py-2 text-xs font-medium text-[#44403C] transition hover:border-[#8C6A4A] hover:text-[#1C1917]"
        >
          <UserPlus className="h-3.5 w-3.5" />
          + Parent
        </button>
        <button
          onClick={onAddSpouse}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD3C4] bg-white px-2.5 py-2 text-xs font-medium text-[#44403C] transition hover:border-rose-300 hover:text-rose-700"
        >
          <HeartHandshake className="h-3.5 w-3.5" />
          + Spouse
        </button>
        <button
          onClick={onAddChild}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD3C4] bg-white px-2.5 py-2 text-xs font-medium text-[#44403C] transition hover:border-emerald-400 hover:text-emerald-700"
        >
          <Baby className="h-3.5 w-3.5" />
          + Child
        </button>
      </div>

      {/* Explicit Left/Right Position Reordering (especially handy for couples) */}
      {canMoveSibling && onMoveSibling && (
        <div className="flex items-center justify-between gap-2 border-b border-[#E5DDD1] bg-[#FBF9F4] px-5 py-2">
          <span className="text-[11px] font-medium text-[#78716C]">Position in siblings</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onMoveSibling('left')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DDD3C4] bg-white px-2.5 py-1 text-[11px] font-medium text-[#44403C] transition hover:border-[#8C6A4A] hover:text-[#1C1917]"
            >
              <ArrowLeft className="h-3 w-3" />
              Left
            </button>
            <button
              type="button"
              onClick={() => onMoveSibling('right')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DDD3C4] bg-white px-2.5 py-1 text-[11px] font-medium text-[#44403C] transition hover:border-[#8C6A4A] hover:text-[#1C1917]"
            >
              Right
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {/* Scrollable Form */}
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {/* Quick Relationship Check */}
        {otherPeople.length > 0 && (
          <div className="rounded-xl border border-[#E5DDD1] bg-white p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
              <GitBranch className="h-3.5 w-3.5 text-[#8C6A4A]" />
              Check Relationship on Tree
            </span>
            <select
              value={comparePersonId}
              onChange={(e) => {
                const targetId = e.target.value;
                setComparePersonId(targetId);
                if (targetId && tree.people[targetId]) {
                  onHighlightRelationship(calculateRelationship(tree, person.id, targetId));
                } else {
                  onHighlightRelationship(null);
                }
              }}
              className="mt-2 w-full rounded-xl border border-[#DDD3C4] bg-[#FBF9F4] px-2.5 py-1.5 text-xs font-medium text-[#1C1917] focus:border-[#8C6A4A] focus:outline-none"
            >
              <option value="">Select another person...</option>
              {otherPeople.map((p) => (
                <option key={p.id} value={p.id}>
                  {getDisplayName(p)}
                </option>
              ))}
            </select>
            {quickRelation && (
              <div className="mt-2.5 rounded-lg border border-[#EFE9DF] bg-[#F7F3EC] px-3 py-2 text-xs">
                <div className="flex flex-wrap items-baseline gap-1.5 font-bold text-[#1C1917]">
                  <span>{quickRelation.label}</span>
                  {quickRelation.hindiLabel && (
                    <span className="font-semibold text-[#8C6A4A]">
                      · {quickRelation.hindiLabel}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[#57534E]">{quickRelation.description}</div>
              </div>
            )}
          </div>
        )}

        {/* Marriage / Union Details */}
        {personUnions.length > 0 && (
          <div className="space-y-3 rounded-xl border border-[#E5DDD1] bg-white p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
              <HeartHandshake className="h-3.5 w-3.5 text-[#8C6A4A]" />
              Marriage / Union Details
            </span>
            {personUnions.map((u) => {
              const spouseId = u.partner1Id === person.id ? u.partner2Id : u.partner1Id;
              const spouse = spouseId ? tree.people[spouseId] : undefined;
              return (
                <div
                  key={u.id}
                  className="space-y-2.5 border-t border-[#EFE9DF] pt-2.5 first:border-t-0 first:pt-0"
                >
                  {spouse && (
                    <div className="text-[11px] font-medium text-[#78716C]">
                      With <span className="font-semibold text-[#1C1917]">{getDisplayName(spouse)}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="text-[11px] font-medium text-[#57534E]">Status</span>
                      <select
                        value={u.status}
                        onChange={(e) =>
                          onUpdateUnion(u.id, { status: e.target.value as UnionStatus })
                        }
                        className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-[#FBF9F4] px-2.5 py-1.5 text-xs text-[#1C1917] focus:border-[#8C6A4A] focus:outline-none"
                      >
                        <option value="married">Married</option>
                        <option value="partner">Partner</option>
                        <option value="divorced">Divorced</option>
                        <option value="separated">Separated</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-medium text-[#57534E]">Marriage Date</span>
                      <input
                        type="date"
                        value={u.startDate?.match(/^\d{4}-\d{2}-\d{2}$/) ? u.startDate : ''}
                        onChange={(e) =>
                          onUpdateUnion(u.id, { startDate: e.target.value || undefined })
                        }
                        className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-[#FBF9F4] px-2 py-1.5 text-xs text-[#1C1917] focus:border-[#8C6A4A] focus:outline-none"
                      />
                    </label>
                  </div>
                  <label className="block">
                    <span className="text-[11px] font-medium text-[#57534E]">Marriage Place</span>
                    <input
                      type="text"
                      placeholder="Optional"
                      value={u.location ?? ''}
                      onChange={(e) =>
                        onUpdateUnion(u.id, { location: e.target.value || undefined })
                      }
                      className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-[#FBF9F4] px-2.5 py-1.5 text-xs text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
                    />
                  </label>
                </div>
              );
            })}
          </div>
        )}

        {/* Basic Info */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">First Name</span>
            <input
              type="text"
              value={person.firstName}
              onChange={(e) => onUpdate({ firstName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">Last Name</span>
            <input
              type="text"
              value={person.lastName}
              onChange={(e) => onUpdate({ lastName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">Maiden Name</span>
            <input
              type="text"
              placeholder="Optional"
              value={person.maidenName ?? ''}
              onChange={(e) => onUpdate({ maidenName: e.target.value || undefined })}
              className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">Gender</span>
            <select
              value={person.gender}
              onChange={(e) => onUpdate({ gender: e.target.value as Gender })}
              className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="unknown">Unknown</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">Birth Date</span>
            <input
              type="date"
              value={person.birthDate?.match(/^\d{4}-\d{2}-\d{2}$/) ? person.birthDate : ''}
              onChange={(e) => onUpdate({ birthDate: e.target.value || undefined })}
              className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">Death Date</span>
            <input
              type="date"
              value={person.deathDate?.match(/^\d{4}-\d{2}-\d{2}$/) ? person.deathDate : ''}
              onChange={(e) => onUpdate({ deathDate: e.target.value || undefined })}
              className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-[#57534E]">Birth Place</span>
          <input
            type="text"
            placeholder="e.g. City, state, or region"
            value={person.birthPlace ?? person.origin ?? ''}
            onChange={(e) => onUpdate({ birthPlace: e.target.value || undefined })}
            className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-[#57534E]">Occupation</span>
          <input
            type="text"
            placeholder="e.g. Engineer"
            value={person.occupation ?? ''}
            onChange={(e) => onUpdate({ occupation: e.target.value || undefined })}
            className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">Religion</span>
            <select
              value={person.religion ?? ''}
              onChange={(e) => onUpdate({ religion: e.target.value || undefined })}
              className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
            >
              <option value="">Select religion...</option>
              {RELIGION_OPTIONS.map((rel) => (
                <option key={rel} value={rel}>
                  {rel}
                </option>
              ))}
              {person.religion && !RELIGION_OPTIONS.includes(person.religion) && (
                <option value={person.religion}>{person.religion}</option>
              )}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">Caste</span>
            <input
              type="text"
              placeholder="Optional"
              value={person.caste ?? ''}
              onChange={(e) => onUpdate({ caste: e.target.value || undefined })}
              className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
            />
          </label>
        </div>

        {/* Custom Tags */}
        <div>
          <span className="flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
            <Tag className="h-3.5 w-3.5" />
            Custom Tags
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {person.customTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-[#EFE9DF] px-2.5 py-0.5 text-xs font-medium text-[#44403C]"
              >
                {tag}
                <button
                  onClick={() => handleRemoveTag(tag)}
                  className="rounded-full p-0.5 hover:bg-indigo-200/60"
                  aria-label={`Remove ${tag}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              placeholder="Add tag (e.g. Doctor, Mumbai)"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              className="flex-1 rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddTag}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1C1917] px-3 py-1.5 text-xs font-semibold text-[#F7F3EC] hover:bg-[#8C6A4A]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>

        {/* Multiple Photos Gallery */}
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#57534E]">
              Photos ({person.photos.length})
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDD3C4] bg-white px-2.5 py-1 text-xs font-medium text-[#44403C] hover:bg-[#F7F3EC]">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Compressing...' : 'Upload Photos'}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
          </div>

          {person.photos.length === 0 ? (
            <div className="mt-2 rounded-lg border border-dashed border-[#DDD3C4] bg-white py-5 text-center text-xs text-[#8C8479]">
              No photos yet. Upload one or multiple images — stored locally in IndexedDB.
            </div>
          ) : (
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              {person.photos.map((photo) => (
                <div
                  key={photo.id}
                  className={`group relative overflow-hidden rounded-lg border bg-white ${
                    photo.isPrimary ? 'border-[#8C6A4A] ring-1 ring-[#8C6A4A]/30' : 'border-[#E5DDD1]'
                  }`}
                >
                  <img
                    src={photo.dataUrl}
                    alt={photo.caption ?? 'Family photo'}
                    onClick={() => setLightboxPhoto(photo)}
                    className="h-28 w-full cursor-pointer object-cover"
                  />
                  <div className="flex items-center justify-between gap-1 p-1.5">
                    <input
                      type="text"
                      value={photo.caption ?? ''}
                      placeholder="Caption"
                      onChange={(e) => handleCaptionChange(photo.id, e.target.value)}
                      className="min-w-0 flex-1 bg-transparent text-[11px] text-[#44403C] placeholder-[#A89F91] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(photo.id)}
                      title="Set as primary avatar"
                      className={`rounded p-1 ${
                        photo.isPrimary
                          ? 'text-amber-500'
                          : 'text-slate-400 hover:text-amber-500'
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${photo.isPrimary ? 'fill-amber-400' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(photo.id)}
                      title="Delete photo"
                      className="rounded p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notes */}
        <label className="block">
          <span className="text-xs font-medium text-[#57534E]">Notes / Biography</span>
          <textarea
            rows={3}
            value={person.notes ?? ''}
            onChange={(e) => onUpdate({ notes: e.target.value || undefined })}
            placeholder="Stories, milestones, memories..."
            className="mt-1 w-full rounded-lg border border-[#DDD3C4] bg-white px-3 py-2 text-sm text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
          />
        </label>
      </div>

      {/* Footer Delete */}
      <div className="border-t border-[#E5DDD1] px-5 py-3">
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove person from tree
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-rose-400">Delete permanently?</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-md border border-white/12 px-2.5 py-1 text-xs text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Photo Lightbox */}
      {lightboxPhoto && (
        <div
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-xl bg-white p-2 shadow-2xl"
          >
            <img
              src={lightboxPhoto.dataUrl}
              alt={lightboxPhoto.caption ?? 'Photo'}
              className="max-h-[80vh] w-auto rounded-lg object-contain"
            />
            {lightboxPhoto.caption && (
              <p className="mt-2 text-center text-sm text-slate-700">{lightboxPhoto.caption}</p>
            )}
          </div>
        </div>
      )}
      </aside>
    </div>
  );
}
