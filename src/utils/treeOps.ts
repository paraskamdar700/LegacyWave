import { createId, type FamilyTreeData, type Person, type Union, type UnionStatus } from '../types/family';

export function addStandalonePerson(
  tree: FamilyTreeData,
  partial: Partial<Person> = {}
): { tree: FamilyTreeData; personId: string } {
  const personId = createId('p');
  const person: Person = {
    id: personId,
    firstName: partial.firstName ?? 'New',
    lastName: partial.lastName ?? 'Person',
    maidenName: partial.maidenName,
    gender: partial.gender ?? 'unknown',
    birthDate: partial.birthDate,
    deathDate: partial.deathDate,
    birthPlace: partial.birthPlace,
    occupation: partial.occupation,
    customTags: partial.customTags ?? [],
    photos: partial.photos ?? [],
    notes: partial.notes,
  };

  return {
    personId,
    tree: {
      ...tree,
      people: {
        ...tree.people,
        [personId]: person,
      },
    },
  };
}

export function addSpouseToPerson(
  tree: FamilyTreeData,
  personId: string,
  partial: Partial<Person> = {},
  status: UnionStatus = 'married'
): { tree: FamilyTreeData; personId: string; unionId: string } {
  const base = tree.people[personId];
  const spouseId = createId('p');
  const unionId = createId('u');

  const spouse: Person = {
    id: spouseId,
    firstName: partial.firstName ?? 'New',
    lastName: partial.lastName ?? base?.lastName ?? '',
    maidenName: partial.maidenName,
    gender:
      partial.gender ??
      (base?.gender === 'male' ? 'female' : base?.gender === 'female' ? 'male' : 'unknown'),
    birthDate: partial.birthDate,
    deathDate: partial.deathDate,
    birthPlace: partial.birthPlace,
    occupation: partial.occupation,
    customTags: partial.customTags ?? [],
    photos: partial.photos ?? [],
    notes: partial.notes,
  };

  // If this person already has a single-parent union (e.g. created via "+ Parent" or "+ Child"),
  // attach the new spouse to that union so children belong to the couple cleanly.
  const existingSingleUnion = Object.values(tree.unions).find(
    (u) => u.partner1Id === personId && !u.partner2Id
  );

  if (existingSingleUnion) {
    return {
      personId: spouseId,
      unionId: existingSingleUnion.id,
      tree: {
        ...tree,
        people: { ...tree.people, [spouseId]: spouse },
        unions: {
          ...tree.unions,
          [existingSingleUnion.id]: {
            ...existingSingleUnion,
            partner2Id: spouseId,
            status,
          },
        },
      },
    };
  }

  const union: Union = {
    id: unionId,
    partner1Id: personId,
    partner2Id: spouseId,
    status,
    childIds: [],
  };

  return {
    personId: spouseId,
    unionId,
    tree: {
      ...tree,
      people: { ...tree.people, [spouseId]: spouse },
      unions: { ...tree.unions, [unionId]: union },
    },
  };
}

export function addChildToPerson(
  tree: FamilyTreeData,
  parentId: string,
  partial: Partial<Person> = {}
): { tree: FamilyTreeData; personId: string } {
  const parent = tree.people[parentId];
  const childId = createId('p');

  const child: Person = {
    id: childId,
    firstName: partial.firstName ?? 'New',
    lastName: partial.lastName ?? parent?.lastName ?? '',
    maidenName: partial.maidenName,
    gender: partial.gender ?? 'unknown',
    birthDate: partial.birthDate,
    deathDate: partial.deathDate,
    birthPlace: partial.birthPlace,
    occupation: partial.occupation,
    customTags: partial.customTags ?? [],
    photos: partial.photos ?? [],
    notes: partial.notes,
  };

  // Reuse an existing union where parentId is a partner, or create a single-parent union
  const existingUnion = Object.values(tree.unions).find(
    (u) => u.partner1Id === parentId || u.partner2Id === parentId
  );

  let updatedUnions: Record<string, Union>;
  if (existingUnion) {
    updatedUnions = {
      ...tree.unions,
      [existingUnion.id]: {
        ...existingUnion,
        childIds: [...existingUnion.childIds, childId],
      },
    };
  } else {
    const unionId = createId('u');
    updatedUnions = {
      ...tree.unions,
      [unionId]: {
        id: unionId,
        partner1Id: parentId,
        status: 'partner',
        childIds: [childId],
      },
    };
  }

  return {
    personId: childId,
    tree: {
      ...tree,
      people: { ...tree.people, [childId]: child },
      unions: updatedUnions,
    },
  };
}

export function addParentToPerson(
  tree: FamilyTreeData,
  childId: string,
  partial: Partial<Person> = {}
): { tree: FamilyTreeData; personId: string } {
  const child = tree.people[childId];
  const parentId = createId('p');

  const parent: Person = {
    id: parentId,
    firstName: partial.firstName ?? 'New',
    lastName: partial.lastName ?? child?.lastName ?? '',
    maidenName: partial.maidenName,
    gender: partial.gender ?? 'unknown',
    birthDate: partial.birthDate,
    deathDate: partial.deathDate,
    birthPlace: partial.birthPlace,
    occupation: partial.occupation,
    customTags: partial.customTags ?? [],
    photos: partial.photos ?? [],
    notes: partial.notes,
  };

  // If child already belongs to a union with an empty partner2Id slot, fill it!
  const existingParentUnion = Object.values(tree.unions).find(
    (u) => u.childIds.includes(childId) && !u.partner2Id
  );

  let updatedUnions: Record<string, Union>;
  if (existingParentUnion) {
    updatedUnions = {
      ...tree.unions,
      [existingParentUnion.id]: {
        ...existingParentUnion,
        partner2Id: parentId,
      },
    };
  } else {
    const unionId = createId('u');
    updatedUnions = {
      ...tree.unions,
      [unionId]: {
        id: unionId,
        partner1Id: parentId,
        status: 'married',
        childIds: [childId],
      },
    };
  }

  return {
    personId: parentId,
    tree: {
      ...tree,
      people: { ...tree.people, [parentId]: parent },
      unions: updatedUnions,
    },
  };
}

export function updatePersonInTree(
  tree: FamilyTreeData,
  personId: string,
  patch: Partial<Person>
): FamilyTreeData {
  const existing = tree.people[personId];
  if (!existing) return tree;
  return {
    ...tree,
    people: {
      ...tree.people,
      [personId]: { ...existing, ...patch, id: personId },
    },
  };
}

export function updateUnionInTree(
  tree: FamilyTreeData,
  unionId: string,
  patch: Partial<Union>
): FamilyTreeData {
  const existing = tree.unions[unionId];
  if (!existing) return tree;
  return {
    ...tree,
    unions: {
      ...tree.unions,
      [unionId]: { ...existing, ...patch, id: unionId },
    },
  };
}

export function reorderSiblingGroup(
  tree: FamilyTreeData,
  orderedPersonIds: string[]
): FamilyTreeData {
  const nextPeople = { ...tree.people };
  orderedPersonIds.forEach((id, index) => {
    const p = nextPeople[id];
    if (!p) return;
    nextPeople[id] = { ...p, sortOrder: index };
    // Sync the same sortOrder onto any spouse(s) so couple units never keep a stale order
    for (const u of Object.values(tree.unions)) {
      const spouseId =
        u.partner1Id === id ? u.partner2Id : u.partner2Id === id ? u.partner1Id : undefined;
      if (spouseId && nextPeople[spouseId]) {
        // Only copy if the spouse doesn't belong to a different parent union themselves
        const spouseHasOwnParents = Object.values(tree.unions).some((pu) =>
          pu.childIds.includes(spouseId)
        );
        if (!spouseHasOwnParents) {
          nextPeople[spouseId] = { ...nextPeople[spouseId], sortOrder: index };
        }
      }
    }
  });
  return {
    ...tree,
    people: nextPeople,
  };
}

export function movePersonInSiblings(
  tree: FamilyTreeData,
  personId: string,
  direction: 'left' | 'right'
): FamilyTreeData {
  const siblings = getSiblingGroupIds(tree, personId);
  if (siblings.length <= 1) return tree;

  // Sort current siblings by their existing sortOrder (falling back to original childIds order)
  const ordered = [...siblings].sort((a, b) => {
    const oa = tree.people[a]?.sortOrder ?? siblings.indexOf(a);
    const ob = tree.people[b]?.sortOrder ?? siblings.indexOf(b);
    return oa - ob;
  });

  const idx = ordered.indexOf(personId);
  if (idx === -1) return tree;
  const swapIdx = direction === 'left' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= ordered.length) return tree;

  [ordered[idx], ordered[swapIdx]] = [ordered[swapIdx], ordered[idx]];
  return reorderSiblingGroup(tree, ordered);
}

export function getSiblingGroupIds(tree: FamilyTreeData, personId: string): string[] {
  const parentUnion = Object.values(tree.unions).find((u) => u.childIds.includes(personId));
  if (parentUnion) {
    return parentUnion.childIds.filter((cid) => Boolean(tree.people[cid]));
  }
  return [personId];
}

export function deletePersonFromTree(tree: FamilyTreeData, personId: string): FamilyTreeData {
  if (!tree.people[personId]) return tree;
  const nextPeople = { ...tree.people };
  delete nextPeople[personId];

  const nextUnions: Record<string, Union> = {};
  for (const [uid, union] of Object.entries(tree.unions)) {
    const filteredChildren = union.childIds.filter((cid) => cid !== personId);
    let nextPartner1: string | undefined = union.partner1Id;
    let nextPartner2: string | undefined = union.partner2Id;

    if (union.partner1Id === personId) {
      nextPartner1 = union.partner2Id;
      nextPartner2 = undefined;
    } else if (union.partner2Id === personId) {
      nextPartner2 = undefined;
    }

    // Drop union if no partners remain, or if it's a single-person union with no children
    if (!nextPartner1 || (!nextPartner2 && filteredChildren.length === 0)) {
      continue;
    }

    nextUnions[uid] = {
      ...union,
      partner1Id: nextPartner1,
      partner2Id: nextPartner2,
      childIds: filteredChildren,
    };
  }

  return {
    ...tree,
    people: nextPeople,
    unions: nextUnions,
  };
}

export function getLineageIds(tree: FamilyTreeData, rootId: string): Set<string> {
  const result = new Set<string>([rootId]);

  const parentsOf: Record<string, string[]> = {};
  const childrenOf: Record<string, string[]> = {};

  for (const u of Object.values(tree.unions)) {
    if (u.partner1Id === rootId && u.partner2Id) result.add(u.partner2Id);
    if (u.partner2Id === rootId) result.add(u.partner1Id);

    for (const cid of u.childIds) {
      const ps = [u.partner1Id, u.partner2Id].filter((x): x is string => Boolean(x));
      parentsOf[cid] = [...(parentsOf[cid] ?? []), ...ps];
      for (const pid of ps) {
        childrenOf[pid] = [...(childrenOf[pid] ?? []), cid];
      }
    }
  }

  // Walk ancestors
  const upQueue = [rootId];
  while (upQueue.length > 0) {
    const curr = upQueue.shift()!;
    for (const pid of parentsOf[curr] ?? []) {
      if (!result.has(pid)) {
        result.add(pid);
        upQueue.push(pid);
      }
    }
  }

  // Walk descendants
  const downQueue = [rootId];
  while (downQueue.length > 0) {
    const curr = downQueue.shift()!;
    for (const cid of childrenOf[curr] ?? []) {
      if (!result.has(cid)) {
        result.add(cid);
        downQueue.push(cid);
      }
    }
  }

  return result;
}

export function getAllCustomTags(tree: FamilyTreeData): string[] {
  const tags = new Set<string>();
  for (const p of Object.values(tree.people)) {
    for (const t of p.customTags) {
      if (t.trim()) tags.add(t.trim());
    }
  }
  return Array.from(tags).sort((a, b) => a.localeCompare(b));
}
