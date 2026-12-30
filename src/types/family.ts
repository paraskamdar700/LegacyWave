export type Gender = 'male' | 'female' | 'other' | 'unknown';

export interface PhotoItem {
  id: string;
  dataUrl: string;
  caption?: string;
  isPrimary?: boolean;
  addedAt: string;
}

export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  maidenName?: string;
  gender: Gender;
  birthDate?: string;
  deathDate?: string;
  birthPlace?: string;
  origin?: string;
  occupation?: string;
  caste?: string;
  religion?: string;
  customTags: string[];
  photos: PhotoItem[];
  notes?: string;
  sortOrder?: number;
}

export type UnionStatus = 'married' | 'partner' | 'divorced' | 'separated';

export interface Union {
  id: string;
  partner1Id: string;
  partner2Id?: string;
  status: UnionStatus;
  startDate?: string;
  endDate?: string;
  location?: string;
  childIds: string[];
}

export interface FamilyTreeData {
  version: number;
  name: string;
  updatedAt: string;
  people: Record<string, Person>;
  unions: Record<string, Union>;
}

export type AppView = 'tree' | 'timeline' | 'relationship';

export function getDisplayName(person: Person): string {
  const full = `${person.firstName} ${person.lastName}`.trim();
  return full || 'Unnamed Person';
}

export function getPrimaryPhoto(person: Person): PhotoItem | undefined {
  if (!person.photos.length) return undefined;
  return person.photos.find((p) => p.isPrimary) ?? person.photos[0];
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}
