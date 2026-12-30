import type { FamilyTreeData, Person, Union } from '../types/family';

export function exportTreeToJson(tree: FamilyTreeData): string {
  return JSON.stringify(
    {
      ...tree,
      version: 1,
      updatedAt: new Date().toISOString(),
    },
    null,
    2
  );
}

export function parseTreeFromJson(raw: string): FamilyTreeData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON file. Could not parse contents.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid family tree JSON structure.');
  }

  const obj = parsed as Record<string, unknown>;
  if (!obj.people || typeof obj.people !== 'object' || !obj.unions || typeof obj.unions !== 'object') {
    throw new Error('JSON file is missing required "people" or "unions" fields.');
  }

  const normalizedPeople: Record<string, Person> = {};
  for (const [id, val] of Object.entries(obj.people as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const p = val as Partial<Person>;
    normalizedPeople[id] = {
      id: p.id ?? id,
      firstName: p.firstName ?? '',
      lastName: p.lastName ?? '',
      maidenName: p.maidenName,
      gender: p.gender ?? 'unknown',
      birthDate: p.birthDate,
      deathDate: p.deathDate,
      birthPlace: p.birthPlace,
      origin: p.origin,
      occupation: p.occupation,
      caste: p.caste,
      religion: p.religion,
      customTags: Array.isArray(p.customTags) ? p.customTags.filter((t): t is string => typeof t === 'string') : [],
      photos: Array.isArray(p.photos) ? p.photos : [],
      notes: p.notes,
      sortOrder: typeof p.sortOrder === 'number' ? p.sortOrder : undefined,
    };
  }

  const normalizedUnions: Record<string, Union> = {};
  for (const [id, val] of Object.entries(obj.unions as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const u = val as Partial<Union>;
    if (!u.partner1Id) continue;
    normalizedUnions[id] = {
      id: u.id ?? id,
      partner1Id: u.partner1Id,
      partner2Id: u.partner2Id,
      status: u.status ?? 'married',
      startDate: u.startDate,
      endDate: u.endDate,
      location: u.location,
      childIds: Array.isArray(u.childIds) ? u.childIds : [],
    };
  }

  return {
    version: typeof obj.version === 'number' ? obj.version : 1,
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name : 'Imported Family Tree',
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    people: normalizedPeople,
    unions: normalizedUnions,
  };
}

export function downloadTextFile(filename: string, content: string, mimeType = 'application/json'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
