import dagre from '@dagrejs/dagre';
import type { Edge, Node } from '@xyflow/react';
import type { FamilyTreeData, Person, Union } from '../types/family';
import type { GenerationNodeData } from '../components/GenerationNode';
import type { LineageEdgeData } from '../components/LineageEdge';

export interface PersonNodeData extends Record<string, unknown> {
  person: Person;
  isSelected: boolean;
  isHighlighted: boolean;
  isDimmed: boolean;
}

export interface UnionNodeData extends Record<string, unknown> {
  union: Union;
  isDimmed: boolean;
}

const PERSON_WIDTH = 296;
const PERSON_HEIGHT = 164; // Must match h-[164px] in PersonNode.tsx for razor-flat union lines
const UNION_SIZE = 28;
const COUPLE_GAP = 84; // Room for straight horizontal line + m. YYYY circle between spouses
const SIBLING_GAP = 56;
const FAMILY_BLOCK_GAP = 96; // Extra spacing between different sibling groups
const BASE_GEN_GAP = 128;
const BUS_LANE_STEP = 18;

// Subtle heirloom branch colors so multiple couples on the same row are easy to trace
const BRANCH_COLORS = [
  '#8C8479', // warm stone
  '#4C6D8A', // muted slate blue
  '#5B7A65', // archival sage
  '#8E5A68', // dusty plum
  '#9C6B43', // warm bronze
];

function toRoman(num: number): string {
  const map: Array<[number, string]> = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let n = num;
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out || String(num);
}

export function buildTreeGraph(
  tree: FamilyTreeData,
  options: {
    selectedPersonId: string | null;
    highlightedIds: Set<string> | null;
  }
): { nodes: Node[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: 'TB',
    nodesep: 56,
    ranksep: 72,
    edgesep: 24,
  });
  g.setDefaultEdgeLabel(() => ({}));

  const hasHighlight = options.highlightedIds !== null && options.highlightedIds.size > 0;

  // Add person nodes
  for (const person of Object.values(tree.people)) {
    g.setNode(person.id, { width: PERSON_WIDTH, height: PERSON_HEIGHT });
  }

  // Filter active unions (skip orphaned single-partner unions with 0 children)
  const activeUnions = Object.values(tree.unions).filter((union) => {
    const p1Exists = Boolean(tree.people[union.partner1Id]);
    const p2Exists = Boolean(union.partner2Id && tree.people[union.partner2Id]);
    const validChildren = union.childIds.filter((cid) => Boolean(tree.people[cid]));
    return p1Exists && (p2Exists || validChildren.length > 0);
  });

  // Lookup maps
  const parentUnionOfChild: Record<string, string> = {};
  const spousesByPerson: Record<string, string[]> = {};
  for (const union of activeUnions) {
    if (union.partner1Id && union.partner2Id && tree.people[union.partner2Id]) {
      spousesByPerson[union.partner1Id] = [
        ...(spousesByPerson[union.partner1Id] ?? []),
        union.partner2Id,
      ];
      spousesByPerson[union.partner2Id] = [
        ...(spousesByPerson[union.partner2Id] ?? []),
        union.partner1Id,
      ];
    }
    for (const cid of union.childIds) {
      if (tree.people[cid] && !parentUnionOfChild[cid]) {
        parentUnionOfChild[cid] = union.id;
      }
    }
  }

  // Feed dagre solely for vertical generation rank estimation & initial rough x
  for (const union of activeUnions) {
    g.setNode(union.id, { width: UNION_SIZE, height: UNION_SIZE });
    g.setEdge(union.partner1Id, union.id);
    if (union.partner2Id && tree.people[union.partner2Id]) {
      g.setEdge(union.partner2Id, union.id);
    }
    for (const childId of union.childIds) {
      if (tree.people[childId]) {
        g.setEdge(union.id, childId);
      }
    }
  }

  dagre.layout(g);

  const positions: Record<string, { x: number; y: number }> = {};
  for (const id of g.nodes()) {
    const pos = g.node(id);
    if (pos) positions[id] = { x: pos.x, y: pos.y };
  }

  // Group person nodes into generation rows strictly from dagre y
  const rows: Array<{ y: number; ids: string[] }> = [];
  for (const person of Object.values(tree.people)) {
    const pos = positions[person.id];
    if (!pos) continue;
    let row = rows.find((r) => Math.abs(r.y - pos.y) < 30);
    if (!row) {
      row = { y: pos.y, ids: [] };
      rows.push(row);
    }
    row.ids.push(person.id);
  }
  rows.sort((a, b) => a.y - b.y);

  // Map personId -> rowIndex
  const rowOfPerson: Record<string, number> = {};
  rows.forEach((row, idx) => {
    for (const id of row.ids) rowOfPerson[id] = idx;
  });

  // Dynamically compute y for each generation row so rows with MANY unions
  // automatically get extra vertical space for non-overlapping bus lanes!
  const rowYs: number[] = [0];
  for (let r = 0; r < rows.length - 1; r++) {
    const childUnionsOnRow = activeUnions.filter((u) => {
      const uRow = rowOfPerson[u.partner1Id];
      return (
        uRow === r &&
        u.childIds.some((cid) => Boolean(tree.people[cid]) && rowOfPerson[cid] > r)
      );
    }).length;
    const gap = Math.max(BASE_GEN_GAP, 68 + childUnionsOnRow * BUS_LANE_STEP + 32);
    rowYs.push(rowYs[r] + PERSON_HEIGHT + gap);
  }

  rows.forEach((row, idx) => {
    row.y = rowYs[idx];
    for (const id of row.ids) {
      positions[id].y = row.y;
    }
  });

  // Helper to get parent union x once parent row has been finalized
  const getParentAnchorX = (personId: string): number | undefined => {
    const puid = parentUnionOfChild[personId];
    if (!puid) return undefined;
    const u = tree.unions[puid];
    if (!u) return undefined;
    const p1 = positions[u.partner1Id];
    const p2 = u.partner2Id ? positions[u.partner2Id] : undefined;
    if (p1 && p2) return (p1.x + p2.x) / 2;
    return p1?.x;
  };

  // Top-down cluster ordering: keep couples adjacent AND keep siblings grouped
  // contiguously under their parent union so lines NEVER interleave!
  let globalMinX = Infinity;
  let globalMaxX = -Infinity;

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    if (row.ids.length === 0) continue;

    const rowSet = new Set(row.ids);
    const placed = new Set<string>();

    // Build indivisible units: couples (both on same row) or single people
    type Unit = { memberIds: string[]; parentKey: string; sortX: number };
    const units: Unit[] = [];

    for (const id of row.ids) {
      if (placed.has(id)) continue;
      placed.add(id);

      const spouseOnRow = (spousesByPerson[id] ?? []).find(
        (sid) => rowSet.has(sid) && !placed.has(sid)
      );

      if (spouseOnRow) {
        placed.add(spouseOnRow);
        const ax = getParentAnchorX(id);
        const bx = getParentAnchorX(spouseOnRow);

        // Orient couple so each partner sits closer to their own parents!
        let orderedPair = [id, spouseOnRow];
        if (ax !== undefined && bx !== undefined && bx < ax) {
          orderedPair = [spouseOnRow, id];
        } else if (ax === undefined && bx !== undefined) {
          orderedPair = [spouseOnRow, id];
        }

        const primaryId = orderedPair[0];
        const parentKey = parentUnionOfChild[primaryId] ?? parentUnionOfChild[orderedPair[1]] ?? `__root_${primaryId}`;
        const sortX =
          ax !== undefined && bx !== undefined
            ? Math.min(ax, bx)
            : (ax ?? bx ?? (positions[id].x + positions[spouseOnRow].x) / 2);

        units.push({ memberIds: orderedPair, parentKey, sortX });
      } else {
        const ax = getParentAnchorX(id);
        const parentKey = parentUnionOfChild[id] ?? `__root_${id}`;
        units.push({
          memberIds: [id],
          parentKey,
          sortX: ax ?? positions[id].x,
        });
      }
    }

    // Sort units by parent anchor X, keeping siblings sharing the same parentKey contiguous,
    // and strictly respecting the sortOrder of the member who belongs to `unit.parentKey`.
    const getUnitSortOrder = (unit: Unit): number => {
      if (!unit.parentKey.startsWith('__root_')) {
        const primary = unit.memberIds.find((id) => parentUnionOfChild[id] === unit.parentKey);
        if (primary && typeof tree.people[primary]?.sortOrder === 'number') {
          return tree.people[primary].sortOrder!;
        }
      }
      const orders = unit.memberIds
        .map((id) => tree.people[id]?.sortOrder)
        .filter((v): v is number => typeof v === 'number');
      return orders.length > 0 ? Math.min(...orders) : Number.MAX_SAFE_INTEGER;
    };

    units.sort((a, b) => {
      const sameFamily =
        !a.parentKey.startsWith('__root_') && a.parentKey === b.parentKey;
      const bothRoots =
        a.parentKey.startsWith('__root_') && b.parentKey.startsWith('__root_');

      if (sameFamily || bothRoots) {
        const aOrder = getUnitSortOrder(a);
        const bOrder = getUnitSortOrder(b);
        if (aOrder !== bOrder) return aOrder - bOrder;
      }
      if (a.sortX !== b.sortX) return a.sortX - b.sortX;
      return a.parentKey.localeCompare(b.parentKey);
    });

    // Assign non-overlapping X positions with tight COUPLE_GAP, SIBLING_GAP, and FAMILY_BLOCK_GAP
    const orderedIds: string[] = [];
    const newXs: number[] = [];
    let cursor = 0;

    units.forEach((unit, uIdx) => {
      if (uIdx > 0) {
        const prevUnit = units[uIdx - 1];
        const sameFamily =
          !unit.parentKey.startsWith('__root_') && unit.parentKey === prevUnit.parentKey;
        cursor += sameFamily ? SIBLING_GAP : FAMILY_BLOCK_GAP;
      }
      unit.memberIds.forEach((mid, mIdx) => {
        if (mIdx > 0) cursor += COUPLE_GAP;
        orderedIds.push(mid);
        newXs.push(cursor);
        cursor += PERSON_WIDTH;
      });
    });

    // Center row horizontally around 0 (or average of parent anchors for balance)
    const rowWidth = orderedIds.length
      ? newXs[newXs.length - 1] + PERSON_WIDTH - newXs[0]
      : 0;
    const anchorVals = units.map((u) => u.sortX).filter((x) => Number.isFinite(x));
    const targetCenter =
      r > 0 && anchorVals.length > 0
        ? anchorVals.reduce((s, v) => s + v, 0) / anchorVals.length
        : 0;
    const shift = targetCenter - rowWidth / 2 + PERSON_WIDTH / 2;

    for (let i = 0; i < orderedIds.length; i++) {
      const id = orderedIds[i];
      positions[id].x = newXs[i] + shift;
      globalMinX = Math.min(globalMinX, positions[id].x - PERSON_WIDTH / 2);
      globalMaxX = Math.max(globalMaxX, positions[id].x + PERSON_WIDTH / 2);
    }
  }

  // Assign a UNIQUE horizontal busY lane and branch color to every union with children
  // on each generation row so horizontal bars NEVER collide or overlap!
  const busYByUnion: Record<string, number> = {};
  const branchColorByUnion: Record<string, string> = {};

  for (let r = 0; r < rows.length - 1; r++) {
    const unionsWithChildren = activeUnions
      .filter((u) => {
        const uRow = rowOfPerson[u.partner1Id];
        return (
          uRow === r &&
          u.childIds.some((cid) => Boolean(tree.people[cid]) && rowOfPerson[cid] > r)
        );
      })
      .map((u) => {
        const p1 = positions[u.partner1Id];
        const p2 = u.partner2Id ? positions[u.partner2Id] : undefined;
        const ux = p1 && p2 ? (p1.x + p2.x) / 2 : (p1?.x ?? 0);
        return { union: u, ux };
      })
      .sort((a, b) => a.ux - b.ux);

    const rowBottomY = rowYs[r] + PERSON_HEIGHT / 2;
    const nextRowTopY = rowYs[r + 1] - PERSON_HEIGHT / 2;
    const totalHeight = nextRowTopY - rowBottomY;
    const count = unionsWithChildren.length;

    unionsWithChildren.forEach(({ union }, idx) => {
      // Spread bus lines evenly across the available vertical gap with comfortable margins
      const fraction = (idx + 1) / (count + 1);
      busYByUnion[union.id] = Math.round(rowBottomY + totalHeight * fraction);
      branchColorByUnion[union.id] = BRANCH_COLORS[idx % BRANCH_COLORS.length];
    });
  }

  // Place union nodes inline horizontally between spouses (exact same y!)
  // and emit straight horizontal bronze marriage edges + staggered orthogonal lineage edges
  const edges: Edge[] = [];

  for (const union of activeUnions) {
    const p1Pos = positions[union.partner1Id];
    const p2Id = union.partner2Id && tree.people[union.partner2Id] ? union.partner2Id : undefined;
    const p2Pos = p2Id ? positions[p2Id] : undefined;
    if (!p1Pos) continue;

    const uDimmed =
      hasHighlight &&
      !options.highlightedIds!.has(union.partner1Id) &&
      !(p2Id && options.highlightedIds!.has(p2Id)) &&
      !union.childIds.some((cid) => options.highlightedIds!.has(cid));

    if (p2Id && p2Pos) {
      const isP1Left = p1Pos.x <= p2Pos.x;
      const leftId = isP1Left ? union.partner1Id : p2Id;
      const rightId = isP1Left ? p2Id : union.partner1Id;
      const leftPos = isP1Left ? p1Pos : p2Pos;
      const rightPos = isP1Left ? p2Pos : p1Pos;

      positions[union.id] = {
        x: (leftPos.x + rightPos.x) / 2,
        y: (leftPos.y + rightPos.y) / 2,
      };

      edges.push({
        id: `e_${leftId}_${union.id}`,
        source: leftId,
        sourceHandle: 'right-source',
        target: union.id,
        targetHandle: 'left',
        type: 'straight',
        style: {
          stroke: uDimmed ? '#E5DDD1' : '#8C6A4A',
          strokeWidth: 1.5,
        },
      });
      edges.push({
        id: `e_${rightId}_${union.id}`,
        source: rightId,
        sourceHandle: 'left-source',
        target: union.id,
        targetHandle: 'right',
        type: 'straight',
        style: {
          stroke: uDimmed ? '#E5DDD1' : '#8C6A4A',
          strokeWidth: 1.5,
        },
      });
    } else {
      positions[union.id] = {
        x: p1Pos.x,
        y: p1Pos.y + PERSON_HEIGHT / 2 + 28,
      };
      edges.push({
        id: `e_${union.partner1Id}_${union.id}`,
        source: union.partner1Id,
        sourceHandle: 'bottom',
        target: union.id,
        targetHandle: 'top',
        type: 'straight',
        style: {
          stroke: uDimmed ? '#E5DDD1' : '#8C6A4A',
          strokeWidth: 1.5,
        },
      });
    }

    const branchColor = branchColorByUnion[union.id] ?? '#A89F91';
    const busY = busYByUnion[union.id];

    for (const childId of union.childIds) {
      if (!tree.people[childId]) continue;
      const childActive = !hasHighlight || options.highlightedIds!.has(childId);
      edges.push({
        id: `e_${union.id}_${childId}`,
        source: union.id,
        sourceHandle: 'bottom',
        target: childId,
        targetHandle: 'top',
        type: 'lineage',
        animated: hasHighlight && childActive,
        data: { busY } satisfies LineageEdgeData,
        style: {
          stroke: childActive ? (hasHighlight ? '#8C6A4A' : branchColor) : '#E5DDD1',
          strokeWidth: childActive && hasHighlight ? 2.25 : 1.6,
        },
      });
    }
  }

  const nodes: Node[] = [];

  if (rows.length > 0 && Number.isFinite(globalMinX)) {
    const labelX = globalMinX - 88;
    rows.forEach((row, idx) => {
      nodes.push({
        id: `gen_label_${idx + 1}`,
        type: 'generation',
        draggable: false,
        selectable: false,
        position: {
          x: labelX,
          y: row.y - 18,
        },
        data: {
          roman: toRoman(idx + 1),
          label: `Gen ${idx + 1}`,
        } satisfies GenerationNodeData,
      });
    });
  }

  for (const person of Object.values(tree.people)) {
    const pos = positions[person.id];
    if (!pos) continue;
    const isSelected = options.selectedPersonId === person.id;
    const isHighlighted = hasHighlight && options.highlightedIds!.has(person.id);
    const isDimmed = hasHighlight && !options.highlightedIds!.has(person.id);

    nodes.push({
      id: person.id,
      type: 'person',
      position: {
        x: pos.x - PERSON_WIDTH / 2,
        y: pos.y - PERSON_HEIGHT / 2,
      },
      data: {
        person,
        isSelected,
        isHighlighted,
        isDimmed,
      } satisfies PersonNodeData,
    });
  }

  for (const union of activeUnions) {
    const pos = positions[union.id];
    if (!pos) continue;
    const isDimmed =
      hasHighlight &&
      !options.highlightedIds!.has(union.partner1Id) &&
      !(union.partner2Id && options.highlightedIds!.has(union.partner2Id)) &&
      !union.childIds.some((cid) => options.highlightedIds!.has(cid));

    nodes.push({
      id: union.id,
      type: 'union',
      draggable: false,
      selectable: false,
      position: {
        x: pos.x - UNION_SIZE / 2,
        y: pos.y - UNION_SIZE / 2,
      },
      data: {
        union,
        isDimmed,
      } satisfies UnionNodeData,
    });
  }

  return { nodes, edges };
}
