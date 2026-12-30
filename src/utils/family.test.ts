import { describe, expect, it } from 'vitest';
import { createSampleTree } from '../data/sampleTree';
import { calculateRelationship } from './relationship';
import { exportToGedcom, parseGedcom } from './gedcom';
import { exportTreeToJson, parseTreeFromJson } from './jsonBackup';
import {
  addParentToPerson,
  addSpouseToPerson,
  deletePersonFromTree,
  movePersonInSiblings,
  reorderSiblingGroup,
} from './treeOps';
import { buildTreeGraph } from './layout';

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

  it('attaches spouse to existing single-parent union when adding parent then spouse', () => {
    const tree = createSampleTree();
    const initialUnionCount = Object.keys(tree.unions).length;

    const parentRes = addParentToPerson(tree, 'p_savita', { firstName: 'Father', lastName: 'Mehta' });
    expect(Object.keys(parentRes.tree.unions).length).toBe(initialUnionCount + 1);

    const spouseRes = addSpouseToPerson(parentRes.tree, parentRes.personId, {
      firstName: 'Mother',
      lastName: 'Mehta',
    });
    // Should reuse the single-parent union rather than creating a second union
    expect(Object.keys(spouseRes.tree.unions).length).toBe(initialUnionCount + 1);
    const mergedUnion = spouseRes.tree.unions[spouseRes.unionId];
    expect(mergedUnion.partner1Id).toBe(parentRes.personId);
    expect(mergedUnion.partner2Id).toBe(spouseRes.personId);
    expect(mergedUnion.childIds).toEqual(['p_savita']);
  });
});

describe('Tree Layout', () => {
  it('assigns distinct non-overlapping horizontal busY lanes to parallel unions on the same row', () => {
    const tree = createSampleTree();
    const { edges } = buildTreeGraph(tree, {
      selectedPersonId: null,
      highlightedIds: null,
    });

    // u_2 (Ramesh & Nita) and u_3 (Vijay & Kiran) are both in Gen 2 with children in Gen 3
    const u2Edge = edges.find((e) => e.id.startsWith('e_u_2_'));
    const u3Edge = edges.find((e) => e.id.startsWith('e_u_3_'));
    expect(u2Edge?.type).toBe('lineage');
    expect(u3Edge?.type).toBe('lineage');

    const busU2 = (u2Edge?.data as { busY?: number })?.busY;
    const busU3 = (u3Edge?.data as { busY?: number })?.busY;
    expect(typeof busU2).toBe('number');
    expect(typeof busU3).toBe('number');
    expect(busU2).not.toBe(busU3);
    expect(Math.abs((busU2 ?? 0) - (busU3 ?? 0))).toBeGreaterThanOrEqual(16);
  });

  it('keeps sibling blocks contiguous under their parent union without interleaving', () => {
    const tree = createSampleTree();
    const { nodes } = buildTreeGraph(tree, {
      selectedPersonId: null,
      highlightedIds: null,
    });

    const getX = (id: string) => nodes.find((n) => n.id === id)!.position.x;
    // Gen 3: Aarav & Meera (from u_2) should both be strictly to the left of Priya (from u_3)
    expect(getX('p_aarav')).toBeLessThan(getX('p_priya'));
    expect(getX('p_meera')).toBeLessThan(getX('p_priya'));
  });

  it('respects custom sortOrder when reordering siblings via drag and drop', () => {
    const tree = createSampleTree();
    // Reorder Gen 4 siblings: Kabir before Diya
    const reordered = reorderSiblingGroup(tree, ['p_kabir', 'p_diya']);
    const { nodes } = buildTreeGraph(reordered, {
      selectedPersonId: null,
      highlightedIds: null,
    });

    const getX = (id: string) => nodes.find((n) => n.id === id)!.position.x;
    expect(getX('p_kabir')).toBeLessThan(getX('p_diya'));
  });

  it('swaps married couples cleanly with movePersonInSiblings even when spouse has own parents', () => {
    const tree = createSampleTree();
    // Ramesh (p_ramesh) and Kiran (p_kiran) are both married siblings under u_1
    const before = buildTreeGraph(tree, { selectedPersonId: null, highlightedIds: null });
    const getX = (nodes: typeof before.nodes, id: string) =>
      nodes.find((n) => n.id === id)!.position.x;

    // Move Ramesh right -> Kiran's couple should move to the left of Ramesh's couple
    const moved = movePersonInSiblings(tree, 'p_ramesh', 'right');
    const after = buildTreeGraph(moved, { selectedPersonId: null, highlightedIds: null });

    expect(getX(after.nodes, 'p_kiran')).toBeLessThan(getX(after.nodes, 'p_ramesh'));
  });
});
