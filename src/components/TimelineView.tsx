import { useMemo, useState } from 'react';
import { Baby, Heart, Flower2, MapPin, Calendar } from 'lucide-react';
import { getDisplayName, type FamilyTreeData } from '../types/family';

interface TimelineViewProps {
  tree: FamilyTreeData;
  onSelectPerson: (personId: string) => void;
}

type EventKind = 'birth' | 'marriage' | 'death';

interface TimelineEvent {
  id: string;
  year: number;
  dateLabel: string;
  kind: EventKind;
  title: string;
  subtitle?: string;
  location?: string;
  personIds: string[];
}

function extractYear(dateStr?: string): number | null {
  if (!dateStr) return null;
  const m = dateStr.match(/(\d{4})/);
  return m ? Number(m[1]) : null;
}

export function TimelineView({ tree, onSelectPerson }: TimelineViewProps) {
  const [filter, setFilter] = useState<EventKind | 'all'>('all');

  const events = useMemo(() => {
    const list: TimelineEvent[] = [];

    for (const p of Object.values(tree.people)) {
      const bYear = extractYear(p.birthDate);
      if (bYear !== null) {
        list.push({
          id: `b_${p.id}`,
          year: bYear,
          dateLabel: p.birthDate!,
          kind: 'birth',
          title: `${getDisplayName(p)} was born`,
          subtitle: p.occupation ? `Occupation: ${p.occupation}` : undefined,
          location: p.birthPlace,
          personIds: [p.id],
        });
      }

      const dYear = extractYear(p.deathDate);
      if (dYear !== null) {
        list.push({
          id: `d_${p.id}`,
          year: dYear,
          dateLabel: p.deathDate!,
          kind: 'death',
          title: `${getDisplayName(p)} passed away`,
          subtitle: bYear ? `Age ~${dYear - bYear}` : undefined,
          personIds: [p.id],
        });
      }
    }

    for (const u of Object.values(tree.unions)) {
      const mYear = extractYear(u.startDate);
      if (mYear !== null) {
        const p1 = tree.people[u.partner1Id];
        const p2 = u.partner2Id ? tree.people[u.partner2Id] : undefined;
        if (p1) {
          const names = p2
            ? `${getDisplayName(p1)} & ${getDisplayName(p2)}`
            : getDisplayName(p1);
          list.push({
            id: `m_${u.id}`,
            year: mYear,
            dateLabel: u.startDate!,
            kind: 'marriage',
            title: `${names} (${u.status})`,
            location: u.location,
            personIds: [p1.id, ...(p2 ? [p2.id] : [])],
          });
        }
      }
    }

    return list.sort((a, b) => a.year - b.year || a.dateLabel.localeCompare(b.dateLabel));
  }, [tree]);

  const filtered = filter === 'all' ? events : events.filter((e) => e.kind === filter);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#F7F3EC] px-4 py-6 text-[#1C1917] sm:px-6 sm:py-8">
      <div className="mx-auto flex h-full w-full max-w-4xl flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DDD1] pb-4">
          <div>
            <h2 className="font-serif-editorial text-2xl font-semibold tracking-tight text-[#1C1917]">Family Timeline</h2>
            <p className="text-xs text-[#78716C]">
              Chronological view of births, marriages, and deaths across generations
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[#E5DDD1] bg-white p-1">
            {(['all', 'birth', 'marriage', 'death'] as const).map((kind) => (
              <button
                key={kind}
                onClick={() => setFilter(kind)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                  filter === kind
                    ? 'bg-[#1C1917] text-[#F7F3EC]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {kind === 'all' ? `All (${events.length})` : kind}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex-1 overflow-y-auto pr-2">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#DDD3C4] bg-white py-16 text-center">
              <Calendar className="h-8 w-8 text-neutral-600" />
              <p className="mt-2 text-sm font-medium text-neutral-300">No dated events yet</p>
              <p className="mt-1 text-xs text-neutral-500">
                Add birth, marriage, or death dates to people in the Tree view to populate the timeline.
              </p>
            </div>
          ) : (
            <div className="relative ml-4 space-y-5 border-l-2 border-[#DDD3C4] pb-8 pl-6">
              {filtered.map((ev) => {
                const badge =
                  ev.kind === 'birth'
                    ? { icon: Baby, cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' }
                    : ev.kind === 'marriage'
                      ? { icon: Heart, cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' }
                      : { icon: Flower2, cls: 'bg-white/10 text-neutral-300 border-white/20' };
                const Icon = badge.icon;

                return (
                  <div key={ev.id} className="relative">
                    <span
                      className={`absolute -left-[37px] flex h-6 w-6 items-center justify-center rounded-full border ${badge.cls}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>

                    <div className="lw-paper-card rounded-2xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-md bg-[#F7F3EC] px-2 py-0.5 text-xs font-semibold text-[#1C1917]">
                          {ev.dateLabel}
                        </span>
                        {ev.location && (
                          <span className="inline-flex items-center gap-1 text-xs text-[#78716C]">
                            <MapPin className="h-3 w-3" />
                            {ev.location}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 text-sm font-semibold text-[#1C1917]">{ev.title}</div>
                      {ev.subtitle && (
                        <div className="mt-0.5 text-xs text-[#78716C]">{ev.subtitle}</div>
                      )}

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {ev.personIds.map((pid) => {
                          const p = tree.people[pid];
                          if (!p) return null;
                          return (
                            <button
                              key={pid}
                              onClick={() => onSelectPerson(pid)}
                              className="rounded-lg bg-[#F7F3EC] px-2.5 py-0.5 text-xs font-semibold text-[#8C6A4A] hover:bg-[#EFE9DF]"
                            >
                              View {getDisplayName(p)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
