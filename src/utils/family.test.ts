import { describe, expect, it } from 'vitest';
import { createSampleTree } from '../data/sampleTree';
import { calculateRelationship } from './relationship';
import { exportToGedcom, parseGedcom } from './gedcom';
import { exportTreeToJson, parseTreeFromJson } from './jsonBackup';
import { addSpouseToPerson, deletePersonFromTree } from './treeOps';

describe('Relationship Calculator', () => {
  const tree = createSampleTree();

  it('identifies direct ancestors and descendants', () => {
    expect(calculateRelationship(tree, 'p_aarav', 'p_ramesh').label).toBe('Father');
    expect(calculateRelationship(tree, 'p_diya', 'p_harilal').label).toBe('Great-grandfather');
    expect(calculateRelationship(tree, 'p_harilal', 'p_diya').label).toBe('Great-granddaughter');
  });

  it('identifies siblings, aunts, and cousins', () => {
    expect(calculateRelationship(tree, 'p_ramesh', 'p_kiran').label).toBe('Sister');
    expect(calculateRelationship(tree, 'p_aarav', 'p_kiran').label).toBe('Aunt');
    expect(calculateRelationship(tree, 'p_aarav', 'p_priya').label).toBe('1st cousin');
    expect(calculateRelationship(tree, 'p_diya', 'p_priya').label).toBe('1st cousin once removed');
  });

  it('identifies marriage / in-law connections', () => {
    expect(calculateRelationship(tree, 'p_aarav', 'p_meera').label).toBe('Spouse / Partner');
    expect(calculateRelationship(tree, 'p_meera', 'p_nita').label).toBe('Mother-in-law');
  });
});

describe('GEDCOM Import / Export', () => {
  it('round-trips people, occupations, dates, and family links', () => {
    const tree = createSampleTree();
    const ged = exportToGedcom(tree);
    expect(ged).toContain('0 HEAD');
    expect(ged).toContain('0 TRLR');

    const parsed = parseGedcom(ged, 'Roundtrip');
    expect(Object.keys(parsed.people).length).toBe(Object.keys(tree.people).length);
    expect(Object.keys(parsed.unions).length).toBe(Object.keys(tree.unions).length);
    expect(parsed.people['p_harilal'].occupation).toBe('Textile Merchant');
    expect(parsed.people['p_harilal'].birthDate).toBe('1928-04-12');
    expect(parsed.unions['u_1'].childIds).toEqual(['p_ramesh', 'p_kiran']);
  });
});

describe('JSON Backup Import / Export', () => {
  it('preserves maiden names, custom tags, and photos', () => {
    const tree = createSampleTree();
    tree.people['p_savita'].photos = [
      {
        id: 'img_1',
        dataUrl: 'data:image/webp;base64,AAA',
        caption: 'Portrait',
        isPrimary: true,
        addedAt: '2026-01-01T00:00:00.000Z',
      },
    ];

    const json = exportTreeToJson(tree);
    const parsed = parseTreeFromJson(json);

    expect(parsed.people['p_savita'].maidenName).toBe('Mehta');
    expect(parsed.people['p_savita'].customTags).toEqual(['Matriarch', 'Paternal']);
    expect(parsed.people['p_savita'].photos).toHaveLength(1);
    expect(parsed.people['p_savita'].photos[0].caption).toBe('Portrait');
  });
});

describe('Tree Operations', () => {
  it('removes empty union when a childless spouse is deleted', () => {
    const tree = createSampleTree();
    const initialUnionCount = Object.keys(tree.unions).length;

    const added = addSpouseToPerson(tree, 'p_priya', { firstName: 'Temp', lastName: 'Spouse' });
    expect(Object.keys(added.tree.unions).length).toBe(initialUnionCount + 1);

    const afterDelete = deletePersonFromTree(added.tree, added.personId);
    expect(Object.keys(afterDelete.unions).length).toBe(initialUnionCount);
    expect(afterDelete.people[added.personId]).toBeUndefined();
  });
});
