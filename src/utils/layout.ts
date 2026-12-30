import dagre from '@dagrejs/dagre';
import type { Edge, Node } from '@xyflow/react';
import type { FamilyTreeData, Person, Union } from '../types/family';
import type { GenerationNodeData } from '../components/GenerationNode';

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
const GEN_BAND_GAP = 104; // Vertical gap between generation rows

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

  // Add union nodes to dagre solely for vertical generation ranking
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

  // Extract raw dagre centers
  const positions: Record<string, { x: number; y: number }> = {};
  for (const id of g.nodes()) {
    const pos = g.node(id);
    if (pos) positions[id] = { x: pos.x, y: pos.y };
  }

  // Group person nodes by generation row (y coordinate)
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

  // Sort generation rows strictly top-to-bottom and assign crisp, even vertical spacing
  rows.sort((a, b) => a.y - b.y);
  rows.forEach((row, idx) => {
    row.y = idx * (PERSON_HEIGHT + GEN_BAND_GAP);
    for (const id of row.ids) {
      positions[id].y = row.y;
    }
  });

  // Map spouses for horizontal pairing
  const spousesByPerson: Record<string, string[]> = {};
  for (const union of activeUnions) {
    if (
      union.partner1Id &&
      union.partner2Id &&
      positions[union.partner1Id] &&
      positions[union.partner2Id]
    ) {
      spousesByPerson[union.partner1Id] = [
        ...(spousesByPerson[union.partner1Id] ?? []),
        union.partner2Id,
      ];
      spousesByPerson[union.partner2Id] = [
        ...(spousesByPerson[union.partner2Id] ?? []),
        union.partner1Id,
      ];
    }
  }

  // Order each row so couples are strictly adjacent with COUPLE_GAP between them
  let globalMinX = Infinity;
  let globalMaxX = -Infinity;

  for (const row of rows) {
    if (row.ids.length === 0) continue;
    row.ids.sort((a, b) => positions[a].x - positions[b].x);
    const originalMinX = positions[row.ids[0]].x;
    const originalMaxX = positions[row.ids[row.ids.length - 1]].x;
    const originalCenter = (originalMinX + originalMaxX) / 2;

    const rowSet = new Set(row.ids);
    const placed = new Set<string>();
    const ordered: string[] = [];

    for (const id of row.ids) {
      if (placed.has(id)) continue;
      placed.add(id);
      ordered.push(id);
      for (const sid of spousesByPerson[id] ?? []) {
        if (rowSet.has(sid) && !placed.has(sid)) {
          placed.add(sid);
          ordered.push(sid);
        }
      }
    }

    const newXs: number[] = [0];
    for (let i = 1; i < ordered.length; i++) {
      const prevId = ordered[i - 1];
      const currId = ordered[i];
      const areSpouses = (spousesByPerson[prevId] ?? []).includes(currId);
      const gap = areSpouses ? COUPLE_GAP : SIBLING_GAP;
      newXs.push(newXs[i - 1] + PERSON_WIDTH + gap);
    }

    const newCenter = (newXs[0] + newXs[newXs.length - 1]) / 2;
    const shift = originalCenter - newCenter;
    for (let i = 0; i < ordered.length; i++) {
      positions[ordered[i]].x = newXs[i] + shift;
      globalMinX = Math.min(globalMinX, positions[ordered[i]].x - PERSON_WIDTH / 2);
      globalMaxX = Math.max(globalMaxX, positions[ordered[i]].x + PERSON_WIDTH / 2);
    }
  }

  // Place each union node INLINE horizontally between its two partners (same y!)
  // or directly below a single parent if there is only one partner.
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
      // Inline straight horizontal circle centered between left and right spouses!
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
      // Single-parent union sits directly beneath the parent
      positions[union.id] = {
        x: p1Pos.x,
        y: p1Pos.y + PERSON_HEIGHT / 2 + 28,
      };
      edges.push({
        id: `e_${union.partner1Id}_${union.id}`,
        source: union.partner1Id,
        sourceHandle: 'bottom',
        target: union.id,
        targetHandle: 'left',
        type: 'straight',
        style: {
          stroke: uDimmed ? '#E5DDD1' : '#8C6A4A',
          strokeWidth: 1.5,
        },
      });
    }

    // Smooth curved lineage lines from union bottom handle to each child's top handle
    for (const childId of union.childIds) {
      if (!tree.people[childId]) continue;
      const childActive = !hasHighlight || options.highlightedIds!.has(childId);
      edges.push({
        id: `e_${union.id}_${childId}`,
        source: union.id,
        sourceHandle: 'bottom',
        target: childId,
        targetHandle: 'top',
        type: 'smoothstep',
        animated: hasHighlight && childActive,
        style: {
          stroke: childActive ? (hasHighlight ? '#8C6A4A' : '#A89F91') : '#E5DDD1',
          strokeWidth: childActive && hasHighlight ? 2.25 : 1.5,
        },
      });
    }
  }

  const nodes: Node[] = [];

  // Add subtle Generation labels (I / Gen 1, II / Gen 2, ...) on the far left of every row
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
