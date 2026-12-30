import type { FamilyTreeData, Gender } from '../types/family';

export interface RelationshipResult {
  label: string;
  hindiLabel?: string;
  description: string;
  pathIds: string[];
  isBloodRelation: boolean;
}

function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function removedText(removed: number): string {
  if (removed === 0) return '';
  if (removed === 1) return ' once removed';
  if (removed === 2) return ' twice removed';
  return ` ${removed} times removed`;
}

function greatPrefix(count: number): string {
  if (count <= 0) return '';
  return 'Great-'.repeat(count);
}

function formatHindiBloodLabel(
  distA: number,
  distB: number,
  genderB: Gender,
  sharedParentsCount: number,
  parentAGender?: Gender,
  parentBGender?: Gender
): string | undefined {
  if (distA === 0 && distB === 0) return 'स्वयं';

  // Direct ancestor of A
  if (distB === 0) {
    if (distA === 1) return genderB === 'male' ? 'पिता (Pita)' : genderB === 'female' ? 'माँ (Maa)' : 'माता-पिता';
    if (distA === 2) {
      const isMaternal = parentAGender === 'female';
      if (genderB === 'male') return isMaternal ? 'नाना (Nana)' : 'दादा (Dada)';
      if (genderB === 'female') return isMaternal ? 'नानी (Nani)' : 'दादी (Dadi)';
      return isMaternal ? 'नाना-नानी' : 'दादा-दादी';
    }
    if (distA === 3) {
      const isMaternal = parentAGender === 'female';
      if (genderB === 'male') return isMaternal ? 'परनाना (Parnana)' : 'परदादा (Pardada)';
      if (genderB === 'female') return isMaternal ? 'परनानी (Parnani)' : 'परदादी (Pardadi)';
    }
    return 'पूर्वज (Purvaj)';
  }

  // Direct descendant of A
  if (distA === 0) {
    if (distB === 1) return genderB === 'male' ? 'बेटा (Beta)' : genderB === 'female' ? 'बेटी (Beti)' : 'संतान';
    if (distB === 2) {
      const viaDaughter = parentBGender === 'female';
      if (genderB === 'male') return viaDaughter ? 'नाती (Nati)' : 'पोता (Pota)';
      if (genderB === 'female') return viaDaughter ? 'नातिन (Natin)' : 'पोती (Poti)';
      return viaDaughter ? 'नाती-नातिन' : 'पोता-पोती';
    }
    if (distB === 3) {
      const viaDaughter = parentBGender === 'female';
      if (genderB === 'male') return viaDaughter ? 'परनाती (Parnati)' : 'परपोता (Parpota)';
      if (genderB === 'female') return viaDaughter ? 'परनातिन (Parnatin)' : 'परपोती (Parpoti)';
    }
    return 'वंशज (Vanshaj)';
  }

  // Siblings
  if (distA === 1 && distB === 1) {
    if (sharedParentsCount === 1) {
      return genderB === 'male' ? 'सौतेला भाई (Sautela Bhai)' : genderB === 'female' ? 'सौतेली बहन (Sauteli Behan)' : 'सौतेला भाई-बहन';
    }
    return genderB === 'male' ? 'भाई (Bhai)' : genderB === 'female' ? 'बहन (Behan)' : 'भाई-बहन';
  }

  // Aunt / Uncle
  if (distB === 1 && distA === 2) {
    const isMaternal = parentAGender === 'female';
    if (isMaternal) {
      return genderB === 'male' ? 'मामा (Mama)' : genderB === 'female' ? 'मौसी (Mausi)' : 'मामा / मौसी';
    }
    return genderB === 'male' ? 'चाचा / ताऊ (Chacha / Tau)' : genderB === 'female' ? 'बुआ (Bua)' : 'चाचा / बुआ';
  }
  if (distB === 1 && distA > 2) {
    return parentAGender === 'female' ? 'मामा / मौसी (बड़े)' : 'दादा / बुआ (बड़े)';
  }

  // Niece / Nephew
  if (distA === 1 && distB === 2) {
    const viaSister = parentBGender === 'female';
    if (viaSister) {
      return genderB === 'male' ? 'भांजा (Bhanja)' : genderB === 'female' ? 'भांजी (Bhanji)' : 'भांजा / भांजी';
    }
    return genderB === 'male' ? 'भतीजा (Bhatija)' : genderB === 'female' ? 'भतीजी (Bhatiji)' : 'भतीजा / भतीजी';
  }
  if (distA === 1 && distB > 2) {
    return parentBGender === 'female' ? 'भांजा / भांजी (अगली पीढ़ी)' : 'भतीजा / भतीजी (अगली पीढ़ी)';
  }

  // 1st Cousins
  if (distA === 2 && distB === 2) {
    const suffix = genderB === 'male' ? 'भाई' : genderB === 'female' ? 'बहन' : 'भाई-बहन';
    if (parentAGender === 'male' && parentBGender === 'male') {
      return genderB === 'female' ? `चचेरी ${suffix} (Chacheri Behan)` : `चचेरा ${suffix} (Chachera Bhai)`;
    }
    if (parentAGender === 'male' && parentBGender === 'female') {
      return genderB === 'female' ? `फुफेरी ${suffix} (Phupheri Behan)` : `फुफेरा ${suffix} (Phuphera Bhai)`;
    }
    if (parentAGender === 'female' && parentBGender === 'male') {
      return genderB === 'female' ? `ममेरी ${suffix} (Mameri Behan)` : `ममेरा ${suffix} (Mamera Bhai)`;
    }
    if (parentAGender === 'female' && parentBGender === 'female') {
      return genderB === 'female' ? `मौसेरी ${suffix} (Mauseri Behan)` : `मौसेरा ${suffix} (Mausera Bhai)`;
    }
    return `चचेरा / ममेरा ${suffix}`;
  }

  return 'चचेरा / ममेरा रिश्ता (Cousin)';
}

function formatBloodLabel(distA: number, distB: number, genderB: Gender, sharedParentsCount: number): string {
  // B's relationship to A (e.g. "B is A's ...")
  if (distA === 0 && distB === 0) return 'Same person';

  // Direct ancestor of A (distB === 0)
  if (distB === 0) {
    if (distA === 1) return genderB === 'male' ? 'Father' : genderB === 'female' ? 'Mother' : 'Parent';
    if (distA === 2) return genderB === 'male' ? 'Grandfather' : genderB === 'female' ? 'Grandmother' : 'Grandparent';
    const base = genderB === 'male' ? 'grandfather' : genderB === 'female' ? 'grandmother' : 'grandparent';
    return `${greatPrefix(distA - 2)}${base}`;
  }

  // Direct descendant of A (distA === 0)
  if (distA === 0) {
    if (distB === 1) return genderB === 'male' ? 'Son' : genderB === 'female' ? 'Daughter' : 'Child';
    if (distB === 2) return genderB === 'male' ? 'Grandson' : genderB === 'female' ? 'Granddaughter' : 'Grandchild';
    const base = genderB === 'male' ? 'grandson' : genderB === 'female' ? 'granddaughter' : 'grandchild';
    return `${greatPrefix(distB - 2)}${base}`;
  }

  // Siblings
  if (distA === 1 && distB === 1) {
    const prefix = sharedParentsCount === 1 ? 'Half-' : '';
    const base = genderB === 'male' ? 'brother' : genderB === 'female' ? 'sister' : 'sibling';
    const label = `${prefix}${base}`;
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  // Aunt / Uncle
  if (distB === 1 && distA >= 2) {
    const base = genderB === 'male' ? 'uncle' : genderB === 'female' ? 'aunt' : 'aunt/uncle';
    if (distA === 2) return base.charAt(0).toUpperCase() + base.slice(1);
    return `${greatPrefix(distA - 2)}${base}`;
  }

  // Niece / Nephew
  if (distA === 1 && distB >= 2) {
    const base = genderB === 'male' ? 'nephew' : genderB === 'female' ? 'niece' : 'niece/nephew';
    if (distB === 2) return base.charAt(0).toUpperCase() + base.slice(1);
    return `${greatPrefix(distB - 2)}${base}`;
  }

  // Cousins
  const degree = Math.min(distA, distB) - 1;
  const removed = Math.abs(distA - distB);
  return `${ordinal(degree)} cousin${removedText(removed)}`;
}

export function calculateRelationship(
  tree: FamilyTreeData,
  personAId: string,
  personBId: string
): RelationshipResult {
  const personA = tree.people[personAId];
  const personB = tree.people[personBId];

  if (!personA || !personB) {
    return {
      label: 'Unknown',
      description: 'Select two valid people from the tree.',
      pathIds: [],
      isBloodRelation: false,
    };
  }

  if (personAId === personBId) {
    return {
      label: 'Same person',
      description: `${personA.firstName} ${personA.lastName}`.trim(),
      pathIds: [personAId],
      isBloodRelation: true,
    };
  }

  // Build parent map & spouse map
  const parentsOf: Record<string, string[]> = {};
  const spousesOf: Record<string, string[]> = {};
  const childrenOf: Record<string, string[]> = {};

  for (const union of Object.values(tree.unions)) {
    const p1 = union.partner1Id;
    const p2 = union.partner2Id;
    if (p1 && p2) {
      spousesOf[p1] = [...(spousesOf[p1] ?? []), p2];
      spousesOf[p2] = [...(spousesOf[p2] ?? []), p1];
    }
    for (const cid of union.childIds) {
      const ps: string[] = [];
      if (p1) {
        ps.push(p1);
        childrenOf[p1] = [...(childrenOf[p1] ?? []), cid];
      }
      if (p2) {
        ps.push(p2);
        childrenOf[p2] = [...(childrenOf[p2] ?? []), cid];
      }
      parentsOf[cid] = Array.from(new Set([...(parentsOf[cid] ?? []), ...ps]));
    }
  }

  // Ancestor BFS from a given person -> map of ancestorId -> { dist, pathFromPerson }
  const getAncestors = (startId: string) => {
    const visited = new Map<string, { dist: number; path: string[] }>();
    const queue: Array<{ id: string; dist: number; path: string[] }> = [
      { id: startId, dist: 0, path: [startId] },
    ];
    visited.set(startId, { dist: 0, path: [startId] });

    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const pid of parentsOf[curr.id] ?? []) {
        if (!visited.has(pid)) {
          const next = { id: pid, dist: curr.dist + 1, path: [...curr.path, pid] };
          visited.set(pid, { dist: next.dist, path: next.path });
          queue.push(next);
        }
      }
    }
    return visited;
  };

  const ancA = getAncestors(personAId);
  const ancB = getAncestors(personBId);

  // Find lowest common ancestor(s) minimizing distA + distB
  let bestLca: { id: string; distA: number; distB: number; pathA: string[]; pathB: string[] } | null = null;
  let sharedAtBest = 0;

  for (const [id, infoA] of ancA.entries()) {
    const infoB = ancB.get(id);
    if (!infoB) continue;
    const total = infoA.dist + infoB.dist;
    const bestTotal = bestLca ? bestLca.distA + bestLca.distB : Infinity;

    if (total < bestTotal) {
      bestLca = { id, distA: infoA.dist, distB: infoB.dist, pathA: infoA.path, pathB: infoB.path };
      sharedAtBest = 1;
    } else if (total === bestTotal && infoA.dist === 1 && infoB.dist === 1) {
      sharedAtBest += 1;
    }
  }

  if (bestLca) {
    const label = formatBloodLabel(bestLca.distA, bestLca.distB, personB.gender, sharedAtBest);
    const parentAGender = bestLca.pathA[1] ? tree.people[bestLca.pathA[1]]?.gender : undefined;
    const parentBGender = bestLca.pathB[1] ? tree.people[bestLca.pathB[1]]?.gender : undefined;
    const hindiLabel = formatHindiBloodLabel(
      bestLca.distA,
      bestLca.distB,
      personB.gender,
      sharedAtBest,
      parentAGender,
      parentBGender
    );
    const lcaPerson = tree.people[bestLca.id];
    const lcaName = lcaPerson ? `${lcaPerson.firstName} ${lcaPerson.lastName}`.trim() : 'Common ancestor';
    const fullPath = [
      ...bestLca.pathA,
      ...[...bestLca.pathB].reverse().slice(1),
    ];

    const nameA = `${personA.firstName} ${personA.lastName}`.trim();
    const nameB = `${personB.firstName} ${personB.lastName}`.trim();
    const desc =
      bestLca.distA === 0 || bestLca.distB === 0
        ? `${nameB} is ${nameA}'s ${label.toLowerCase()} (${Math.max(bestLca.distA, bestLca.distB)} generation${Math.max(bestLca.distA, bestLca.distB) === 1 ? '' : 's'}).`
        : `${nameB} is ${nameA}'s ${label.toLowerCase()} via ${lcaName}.`;

    return {
      label,
      hindiLabel,
      description: desc,
      pathIds: fullPath,
      isBloodRelation: true,
    };
  }

  // Not a direct blood relation: BFS across parent, child, and spouse edges
  type EdgeType = 'parent' | 'child' | 'spouse';
  const queue: Array<{ id: string; path: string[]; edges: EdgeType[] }> = [
    { id: personAId, path: [personAId], edges: [] },
  ];
  const seen = new Set<string>([personAId]);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.id === personBId) {
      const sig = curr.edges.join('-');
      let label = `Connected by marriage (${curr.edges.length} steps)`;
      let hindiLabel: string | undefined = 'विवाह द्वारा संबंध';
      if (sig === 'spouse') {
        label = 'Spouse / Partner';
        hindiLabel =
          personB.gender === 'male'
            ? 'पति (Pati)'
            : personB.gender === 'female'
              ? 'पत्नी (Patni)'
              : 'जीवनसाथी';
      } else if (sig === 'spouse-parent') {
        label = personB.gender === 'male' ? 'Father-in-law' : personB.gender === 'female' ? 'Mother-in-law' : 'Parent-in-law';
        hindiLabel = personB.gender === 'male' ? 'ससुर (Sasur)' : personB.gender === 'female' ? 'सास (Saas)' : 'सास-ससुर';
      } else if (sig === 'child-spouse') {
        label = personB.gender === 'male' ? 'Son-in-law' : personB.gender === 'female' ? 'Daughter-in-law' : 'Child-in-law';
        hindiLabel = personB.gender === 'male' ? 'दामाद (Damad)' : personB.gender === 'female' ? 'बहू (Bahu)' : 'दामाद / बहू';
      } else if (sig === 'spouse-parent-child' || sig === 'parent-child-spouse') {
        label = personB.gender === 'male' ? 'Brother-in-law' : personB.gender === 'female' ? 'Sister-in-law' : 'Sibling-in-law';
        hindiLabel =
          personB.gender === 'male'
            ? 'जीजा / साला / देवर'
            : personB.gender === 'female'
              ? 'भाभी / साली / ननद'
              : 'ससुराल पक्ष';
      }

      return {
        label,
        hindiLabel,
        description: `${personB.firstName} ${personB.lastName}`.trim() + ` is ${personA.firstName}'s ${label.toLowerCase()}.`,
        pathIds: curr.path,
        isBloodRelation: false,
      };
    }

    const neighbors: Array<{ id: string; edge: EdgeType }> = [
      ...(spousesOf[curr.id] ?? []).map((id) => ({ id, edge: 'spouse' as const })),
      ...(parentsOf[curr.id] ?? []).map((id) => ({ id, edge: 'parent' as const })),
      ...(childrenOf[curr.id] ?? []).map((id) => ({ id, edge: 'child' as const })),
    ];

    for (const n of neighbors) {
      if (!seen.has(n.id)) {
        seen.add(n.id);
        queue.push({ id: n.id, path: [...curr.path, n.id], edges: [...curr.edges, n.edge] });
      }
    }
  }

  return {
    label: 'No connection found',
    description: 'These two people are in disconnected branches of the tree.',
    pathIds: [],
    isBloodRelation: false,
  };
}
