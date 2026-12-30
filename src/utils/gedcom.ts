import type { FamilyTreeData, Gender, Person, Union } from '../types/family';

const MONTHS: Record<string, string> = {
  JAN: '01',
  FEB: '02',
  MAR: '03',
  APR: '04',
  MAY: '05',
  JUN: '06',
  JUL: '07',
  AUG: '08',
  SEP: '09',
  OCT: '10',
  NOV: '11',
  DEC: '12',
};

const MONTHS_REV = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function gedcomDateToIso(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().replace(/^(ABT|EST|CAL|BEF|AFT)\s+/i, '');
  const full = cleaned.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (full) {
    const day = full[1].padStart(2, '0');
    const mon = MONTHS[full[2].toUpperCase()];
    if (mon) return `${full[3]}-${mon}-${day}`;
  }
  const monthYear = cleaned.match(/^([A-Za-z]{3})\s+(\d{4})$/);
  if (monthYear) {
    const mon = MONTHS[monthYear[1].toUpperCase()];
    if (mon) return `${monthYear[2]}-${mon}`;
  }
  const yearOnly = cleaned.match(/^(\d{4})$/);
  if (yearOnly) return yearOnly[1];
  return raw.trim();
}

function isoToGedcomDate(iso?: string): string | undefined {
  if (!iso) return undefined;
  const trimmed = iso.trim();
  const ymd = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd) {
    const mIdx = Number(ymd[2]) - 1;
    const mon = MONTHS_REV[mIdx];
    if (mon) return `${Number(ymd[3])} ${mon} ${ymd[1]}`;
  }
  const ym = trimmed.match(/^(\d{4})-(\d{2})$/);
  if (ym) {
    const mIdx = Number(ym[2]) - 1;
    const mon = MONTHS_REV[mIdx];
    if (mon) return `${mon} ${ym[1]}`;
  }
  return trimmed;
}

function parseGedcomName(raw: string): { firstName: string; lastName: string } {
  const slashMatch = raw.match(/^(.*?)\/([^/]*)\/(.*)$/);
  if (slashMatch) {
    const first = `${slashMatch[1]} ${slashMatch[3]}`.replace(/\s+/g, ' ').trim();
    const last = slashMatch[2].trim();
    return { firstName: first, lastName: last };
  }
  const parts = raw.trim().split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return {
    firstName: parts.slice(0, -1).join(' '),
    lastName: parts[parts.length - 1],
  };
}

export function parseGedcom(text: string, treeName = 'Imported GEDCOM Tree'): FamilyTreeData {
  const lines = text.split(/\r?\n/);
  const people: Record<string, Person> = {};
  const unions: Record<string, Union> = {};

  let currentType: 'INDI' | 'FAM' | null = null;
  let currentId = '';
  let currentEvent: 'BIRT' | 'DEAT' | 'MARR' | 'DIV' | null = null;
  let inNote = false;

  const normalizeXref = (xref: string) => xref.replace(/@/g, '').trim();

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const match = line.match(/^(\d+)\s+(?:(@[^@]+@)\s+)?([A-Z0-9_]+)(?:\s+(.*))?$/i);
    if (!match) continue;

    const level = Number(match[1]);
    const xref = match[2];
    const tag = match[3].toUpperCase();
    const value = (match[4] ?? '').trim();

    if (level === 0) {
      currentEvent = null;
      inNote = false;
      if (tag === 'INDI' && xref) {
        currentType = 'INDI';
        currentId = normalizeXref(xref);
        people[currentId] = {
          id: currentId,
          firstName: '',
          lastName: '',
          gender: 'unknown',
          customTags: [],
          photos: [],
        };
      } else if (tag === 'FAM' && xref) {
        currentType = 'FAM';
        currentId = normalizeXref(xref);
        unions[currentId] = {
          id: currentId,
          partner1Id: '',
          status: 'married',
          childIds: [],
        };
      } else {
        currentType = null;
        currentId = '';
      }
      continue;
    }

    if (currentType === 'INDI' && people[currentId]) {
      const person = people[currentId];
      if (level === 1) {
        currentEvent = null;
        inNote = false;
        if (tag === 'NAME') {
          const { firstName, lastName } = parseGedcomName(value);
          if (!person.firstName) person.firstName = firstName;
          if (!person.lastName) person.lastName = lastName;
        } else if (tag === 'SEX') {
          const g: Gender =
            value.toUpperCase() === 'M'
              ? 'male'
              : value.toUpperCase() === 'F'
                ? 'female'
                : 'unknown';
          person.gender = g;
        } else if (tag === 'BIRT' || tag === 'DEAT') {
          currentEvent = tag;
        } else if (tag === 'OCCU') {
          person.occupation = value;
        } else if (tag === 'RELI') {
          person.religion = value;
        } else if (tag === '_CASTE') {
          person.caste = value;
        } else if (tag === '_ORIG') {
          person.origin = value;
        } else if (tag === 'NOTE') {
          inNote = true;
          person.notes = person.notes ? `${person.notes}\n${value}` : value;
        }
      } else if (level === 2) {
        if (tag === 'GIVN' && value) {
          person.firstName = value;
        } else if (tag === 'SURN' && value) {
          person.lastName = value;
        } else if (tag === '_MARNM' && value) {
          // If GEDCOM has married name, treat original surname as maidenName if different
          if (person.lastName && person.lastName !== value) {
            person.maidenName = person.lastName;
            person.lastName = value;
          }
        } else if (currentEvent === 'BIRT') {
          if (tag === 'DATE') person.birthDate = gedcomDateToIso(value);
          if (tag === 'PLAC') person.birthPlace = value;
        } else if (currentEvent === 'DEAT') {
          if (tag === 'DATE') person.deathDate = gedcomDateToIso(value);
        } else if (inNote) {
          if (tag === 'CONT') person.notes = `${person.notes ?? ''}\n${value}`;
          if (tag === 'CONC') person.notes = `${person.notes ?? ''}${value}`;
        }
      }
    } else if (currentType === 'FAM' && unions[currentId]) {
      const union = unions[currentId];
      if (level === 1) {
        currentEvent = null;
        if (tag === 'HUSB') {
          const pid = normalizeXref(value);
          if (!union.partner1Id) union.partner1Id = pid;
          else union.partner2Id = pid;
        } else if (tag === 'WIFE') {
          const pid = normalizeXref(value);
          if (!union.partner1Id) union.partner1Id = pid;
          else union.partner2Id = pid;
        } else if (tag === 'CHIL') {
          const cid = normalizeXref(value);
          if (cid && !union.childIds.includes(cid)) union.childIds.push(cid);
        } else if (tag === 'MARR') {
          currentEvent = 'MARR';
          union.status = 'married';
        } else if (tag === 'DIV') {
          currentEvent = 'DIV';
          union.status = 'divorced';
        }
      } else if (level === 2 && currentEvent) {
        if (currentEvent === 'MARR') {
          if (tag === 'DATE') union.startDate = gedcomDateToIso(value);
          if (tag === 'PLAC') union.location = value;
        } else if (currentEvent === 'DIV') {
          if (tag === 'DATE') union.endDate = gedcomDateToIso(value);
        }
      }
    }
  }

  // Clean up any unions missing partner1Id
  for (const [uid, u] of Object.entries(unions)) {
    if (!u.partner1Id && u.partner2Id) {
      u.partner1Id = u.partner2Id;
      u.partner2Id = undefined;
    }
    if (!u.partner1Id || !people[u.partner1Id]) {
      delete unions[uid];
    }
  }

  return {
    version: 1,
    name: treeName,
    updatedAt: new Date().toISOString(),
    people,
    unions,
  };
}

export function exportToGedcom(tree: FamilyTreeData): string {
  const lines: string[] = [
    '0 HEAD',
    '1 SOUR Kinfolk',
    '2 NAME Kinfolk Family Tree Studio',
    '1 GEDC',
    '2 VERS 5.5.1',
    '2 FORM LINEAGE-LINKED',
    '1 CHAR UTF-8',
  ];

  // Build reverse maps for FAMS (spouse) and FAMC (child)
  const famsByPerson: Record<string, string[]> = {};
  const famcByPerson: Record<string, string[]> = {};

  for (const union of Object.values(tree.unions)) {
    if (union.partner1Id) {
      famsByPerson[union.partner1Id] = [...(famsByPerson[union.partner1Id] ?? []), union.id];
    }
    if (union.partner2Id) {
      famsByPerson[union.partner2Id] = [...(famsByPerson[union.partner2Id] ?? []), union.id];
    }
    for (const cid of union.childIds) {
      famcByPerson[cid] = [...(famcByPerson[cid] ?? []), union.id];
    }
  }

  for (const person of Object.values(tree.people)) {
    lines.push(`0 @${person.id}@ INDI`);
    const surname = person.lastName || person.maidenName || '';
    lines.push(`1 NAME ${person.firstName} /${surname}/`);
    if (person.firstName) lines.push(`2 GIVN ${person.firstName}`);
    if (surname) lines.push(`2 SURN ${surname}`);
    if (person.gender === 'male') lines.push('1 SEX M');
    else if (person.gender === 'female') lines.push('1 SEX F');

    if (person.birthDate || person.birthPlace) {
      lines.push('1 BIRT');
      const d = isoToGedcomDate(person.birthDate);
      if (d) lines.push(`2 DATE ${d}`);
      if (person.birthPlace) lines.push(`2 PLAC ${person.birthPlace}`);
    }

    if (person.deathDate) {
      lines.push('1 DEAT');
      const d = isoToGedcomDate(person.deathDate);
      if (d) lines.push(`2 DATE ${d}`);
    }

    if (person.occupation) {
      lines.push(`1 OCCU ${person.occupation}`);
    }
    if (person.religion) {
      lines.push(`1 RELI ${person.religion}`);
    }
    if (person.caste) {
      lines.push(`1 _CASTE ${person.caste}`);
    }
    if (person.origin) {
      lines.push(`1 _ORIG ${person.origin}`);
    }

    if (person.notes) {
      const noteLines = person.notes.split(/\r?\n/);
      lines.push(`1 NOTE ${noteLines[0]}`);
      for (let i = 1; i < noteLines.length; i++) {
        lines.push(`2 CONT ${noteLines[i]}`);
      }
    }

    for (const uid of famsByPerson[person.id] ?? []) {
      lines.push(`1 FAMS @${uid}@`);
    }
    for (const uid of famcByPerson[person.id] ?? []) {
      lines.push(`1 FAMC @${uid}@`);
    }
  }

  for (const union of Object.values(tree.unions)) {
    lines.push(`0 @${union.id}@ FAM`);
    const p1 = tree.people[union.partner1Id];
    const p2 = union.partner2Id ? tree.people[union.partner2Id] : undefined;

    if (p1 && p2) {
      if (p1.gender === 'female' && p2.gender !== 'female') {
        lines.push(`1 HUSB @${p2.id}@`);
        lines.push(`1 WIFE @${p1.id}@`);
      } else {
        lines.push(`1 HUSB @${p1.id}@`);
        lines.push(`1 WIFE @${p2.id}@`);
      }
    } else if (p1) {
      lines.push(`1 ${p1.gender === 'female' ? 'WIFE' : 'HUSB'} @${p1.id}@`);
    }

    for (const cid of union.childIds) {
      if (tree.people[cid]) {
        lines.push(`1 CHIL @${cid}@`);
      }
    }

    if (union.status === 'married' || union.startDate || union.location) {
      lines.push('1 MARR');
      const d = isoToGedcomDate(union.startDate);
      if (d) lines.push(`2 DATE ${d}`);
      if (union.location) lines.push(`2 PLAC ${union.location}`);
    }
    if (union.status === 'divorced') {
      lines.push('1 DIV');
      const d = isoToGedcomDate(union.endDate);
      if (d) lines.push(`2 DATE ${d}`);
    }
  }

  lines.push('0 TRLR');
  return lines.join('\n');
}
