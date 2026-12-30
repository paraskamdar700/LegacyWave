import { useMemo, useState } from 'react';
import { ArrowLeftRight, GitBranch, Sparkles, ArrowRight } from 'lucide-react';
import { getDisplayName, type FamilyTreeData } from '../types/family';
import { calculateRelationship } from '../utils/relationship';

import type { RelationshipResult } from '../utils/relationship';

interface RelationshipViewProps {
  tree: FamilyTreeData;
  onHighlightPath: (result: RelationshipResult) => void;
}

export function RelationshipView({ tree, onHighlightPath }: RelationshipViewProps) {
  const peopleList = useMemo(
    () =>
      Object.values(tree.people).sort((a, b) =>
        getDisplayName(a).localeCompare(getDisplayName(b))
      ),
    [tree.people]
  );

  const [personAId, setPersonAId] = useState<string>(() => peopleList[0]?.id ?? '');
  const [personBId, setPersonBId] = useState<string>(
    () => peopleList[peopleList.length > 1 ? 1 : 0]?.id ?? ''
  );

  const validA = tree.people[personAId] ? personAId : (peopleList[0]?.id ?? '');
  const validB = tree.people[personBId]
    ? personBId
    : (peopleList[peopleList.length > 1 ? 1 : 0]?.id ?? '');

  const result = useMemo(() => {
    if (!validA || !validB) return null;
    return calculateRelationship(tree, validA, validB);
  }, [tree, validA, validB]);

  const handleSwap = () => {
    setPersonAId(validB);
    setPersonBId(validA);
  };

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[#F7F3EC] px-4 py-6 text-[#1C1917] sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="border-b border-[#E5DDD1] pb-5">
          <h2 className="font-serif-editorial flex items-center gap-2 text-2xl font-semibold tracking-tight text-[#1C1917]">
            <GitBranch className="h-5 w-5 text-[#8C6A4A]" />
            Relationship Calculator
          </h2>
          <p className="mt-1 text-xs text-[#78716C]">
            Select any two family members to compute their exact English &amp; Hindi relationship.
          </p>
        </div>

        {peopleList.length < 2 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-[#DDD3C4] bg-white p-10 text-center text-sm text-[#78716C]">
            Add at least two people to the tree to calculate relationships.
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
              <label className="block">
                <span className="text-xs font-medium text-[#78716C]">From Person (A)</span>
                <select
                  value={validA}
                  onChange={(e) => setPersonAId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#DDD3C4] bg-white px-3 py-2.5 text-sm font-medium text-[#1C1917] focus:border-[#8C6A4A] focus:outline-none"
                >
                  {peopleList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {getDisplayName(p)}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={handleSwap}
                title="Swap people"
                className="flex h-10 items-center justify-center rounded-xl border border-[#DDD3C4] bg-white px-3 text-[#44403C] transition hover:border-[#8C6A4A] hover:text-[#1C1917]"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>

              <label className="block">
                <span className="text-xs font-medium text-[#78716C]">To Person (B)</span>
                <select
                  value={validB}
                  onChange={(e) => setPersonBId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#DDD3C4] bg-white px-3 py-2.5 text-sm font-medium text-[#1C1917] focus:border-[#8C6A4A] focus:outline-none"
                >
                  {peopleList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {getDisplayName(p)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {result && (
              <div className="lw-paper-card mt-6 rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F3EC] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#8C6A4A]">
                      <Sparkles className="h-3 w-3" />
                      {result.isBloodRelation ? 'Blood Relation' : 'Connection'}
                    </span>
                    <h3 className="font-serif-editorial mt-3 flex flex-wrap items-baseline gap-2 text-2xl font-semibold tracking-tight text-[#1C1917]">
                      <span>{result.label}</span>
                      {result.hindiLabel && (
                        <span className="text-lg font-medium text-[#8C6A4A]">
                          · {result.hindiLabel}
                        </span>
                      )}
                    </h3>
                    <p className="mt-1 text-sm text-[#78716C]">{result.description}</p>
                  </div>

                  {result.pathIds.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onHighlightPath(result)}
                      className="rounded-lg bg-[#1C1917] px-5 py-2.5 text-xs font-semibold text-[#F7F3EC] transition hover:bg-[#8C6A4A]"
                    >
                      Highlight Path on Tree
                    </button>
                  )}
                </div>

                {result.pathIds.length > 0 && (
                  <div className="mt-5 border-t border-[#EFE9DF] pt-4">
                    <div className="text-xs font-medium text-neutral-500">Connecting Path</div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {result.pathIds.map((pid, idx) => {
                        const person = tree.people[pid];
                        if (!person) return null;
                        return (
                          <div key={`${pid}-${idx}`} className="flex items-center gap-2">
                            <span className="rounded-lg border border-[#E5DDD1] bg-[#FBF9F4] px-2.5 py-1 text-xs font-medium text-[#1C1917]">
                              {getDisplayName(person)}
                            </span>
                            {idx < result.pathIds.length - 1 && (
                              <ArrowRight className="h-3.5 w-3.5 text-neutral-500" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
