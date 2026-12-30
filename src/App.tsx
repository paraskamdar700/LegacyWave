import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  applyNodeChanges,
  useReactFlow,
  type Node,
  type NodeChange,
  type NodeMouseHandler,
  type OnNodeDrag,
} from '@xyflow/react';
import {
  Search,
  Plus,
  Download,
  Upload,
  Trash2,
  X,
  CheckCircle2,
  Sparkles,
  Menu,
  Maximize2,
  Undo2,
  Redo2,
} from 'lucide-react';
import { getDisplayName, type AppView, type FamilyTreeData, type Person } from './types/family';
import { loadTreeFromDb, saveTreeToDb } from './storage/db';
import { createEmptyTree, createSampleTree } from './data/sampleTree';
import { buildTreeGraph } from './utils/layout';
import {
  addChildToPerson,
  addParentToPerson,
  addSpouseToPerson,
  addStandalonePerson,
  deletePersonFromTree,
  getAllCustomTags,
  getLineageIds,
  getSiblingGroupIds,
  movePersonInSiblings,
  reorderSiblingGroup,
  updatePersonInTree,
  updateUnionInTree,
} from './utils/treeOps';
import { downloadTextFile, exportTreeToJson, parseTreeFromJson } from './utils/jsonBackup';
import { exportToGedcom, parseGedcom } from './utils/gedcom';
import { PersonNode } from './components/PersonNode';
import { UnionNode } from './components/UnionNode';
import { GenerationNode } from './components/GenerationNode';
import { LineageEdge } from './components/LineageEdge';
import { PersonInspector } from './components/PersonInspector';
import { TimelineView } from './components/TimelineView';
import { RelationshipView } from './components/RelationshipView';
import { LandingPage, LegacyWaveLogo } from './components/LandingPage';
import type { RelationshipResult } from './utils/relationship';

const nodeTypes = {
  person: PersonNode,
  union: UnionNode,
  generation: GenerationNode,
};

const edgeTypes = {
  lineage: LineageEdge,
};

function FamilyTreeStudio() {
  const [page, setPage] = useState<'landing' | 'studio'>('landing');
  const [tree, setTree] = useState<FamilyTreeData>(() => createEmptyTree());
  const [loaded, setLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [view, setView] = useState<AppView>('tree');
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string>('');
  const [relationshipBanner, setRelationshipBanner] = useState<RelationshipResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [past, setPast] = useState<FamilyTreeData[]>([]);
  const [future, setFuture] = useState<FamilyTreeData[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastHistoryPushRef = useRef<number>(0);
  const { setCenter, fitView } = useReactFlow();

  // Commit a tree change with undo/redo history (coalesces rapid typing within 600ms)
  const commitTree = useCallback(
    (
      updater: FamilyTreeData | ((prev: FamilyTreeData) => FamilyTreeData),
      options?: { coalesce?: boolean }
    ) => {
      setTree((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (next === prev) return prev;
        const now = Date.now();
        const shouldPush = !options?.coalesce || now - lastHistoryPushRef.current > 600;
        if (shouldPush) {
          lastHistoryPushRef.current = now;
          setPast((p) => [...p.slice(-49), prev]);
          setFuture([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setTree((current) => {
        setFuture((f) => [current, ...f.slice(0, 49)]);
        return previous;
      });
      setSelectedPersonId((id) => (id && previous.people[id] ? id : null));
      showToast('Undid last action');
      return prevPast.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setTree((current) => {
        setPast((p) => [...p.slice(-49), current]);
        return next;
      });
      setSelectedPersonId((id) => (id && next.people[id] ? id : null));
      showToast('Redid action');
      return prevFuture.slice(1);
    });
  }, []);

  // Global keyboard shortcuts: Ctrl/Cmd+Z (Undo), Ctrl+Y / Ctrl+Shift+Z (Redo)
  useEffect(() => {
    if (page !== 'studio') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [page, handleUndo, handleRedo]);

  // Load from IndexedDB on mount
  useEffect(() => {
    let active = true;
    loadTreeFromDb()
      .then((stored) => {
        if (!active) return;
        if (stored && Object.keys(stored.people).length > 0) {
          setTree(stored);
        }
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Auto-save to IndexedDB whenever tree changes (after initial load)
  useEffect(() => {
    if (!loaded) return;
    setSaveStatus('saving');
    const timer = setTimeout(() => {
      saveTreeToDb(tree)
        .then(() => setSaveStatus('saved'))
        .catch(() => setSaveStatus('saved'));
    }, 250);
    return () => clearTimeout(timer);
  }, [tree, loaded]);

  const showToast = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const allTags = useMemo(() => getAllCustomTags(tree), [tree]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return Object.values(tree.people).filter((p) => {
      const hay = [
        p.firstName,
        p.lastName,
        p.maidenName ?? '',
        p.occupation ?? '',
        p.birthPlace ?? '',
        p.origin ?? '',
        p.religion ?? '',
        p.caste ?? '',
        ...p.customTags,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [tree.people, searchQuery]);

  // Determine which nodes are highlighted on the canvas
  const highlightedIds = useMemo(() => {
    if (relationshipBanner && relationshipBanner.pathIds.length > 0) {
      return new Set(relationshipBanner.pathIds);
    }
    if (activeTag) {
      const matching = new Set<string>();
      for (const p of Object.values(tree.people)) {
        if (p.customTags.includes(activeTag)) matching.add(p.id);
      }
      return matching;
    }
    if (selectedPersonId && tree.people[selectedPersonId]) {
      return getLineageIds(tree, selectedPersonId);
    }
    return null;
  }, [relationshipBanner, activeTag, selectedPersonId, tree]);

  const { nodes: layoutNodes, edges } = useMemo(
    () =>
      buildTreeGraph(tree, {
        selectedPersonId,
        highlightedIds,
      }),
    [tree, selectedPersonId, highlightedIds]
  );

  // Local node state enables butter-smooth 60fps mouse/touch dragging while
  // still snapping back into exact hierarchy alignment on drop.
  const [liveNodes, setLiveNodes] = useState<Node[]>(layoutNodes);

  useEffect(() => {
    setLiveNodes(layoutNodes);
  }, [layoutNodes]);

  const handleNodesChange = useCallback((changes: NodeChange[]) => {
    setLiveNodes((prev) => applyNodeChanges(changes, prev));
  }, []);

  const focusPersonOnCanvas = useCallback(
    (personId: string) => {
      setView('tree');
      setSelectedPersonId(personId);
      setRelationshipBanner(null);
      setMobileMenuOpen(false);
      setTimeout(() => {
        const node = layoutNodes.find((n) => n.id === personId);
        if (node) {
          setCenter(node.position.x + 148, node.position.y + 82, {
            zoom: 1,
            duration: 450,
          });
        }
      }, 60);
    },
    [layoutNodes, setCenter]
  );

  const handleNodeClick: NodeMouseHandler = useCallback((_, node) => {
    if (node.type === 'person') {
      setRelationshipBanner(null);
      setSelectedPersonId(node.id);
    }
  }, []);

  // Hierarchy-locked drag & drop: users can drag any profile (including a spouse)
  // via mouse or touch to reorder their sibling group or generation row left/right.
  // Vertical hierarchy and union alignment stay cleanly snapped into place on drop.
  const handleNodeDragStop: OnNodeDrag = useCallback(
    (_, draggedNode) => {
      if (draggedNode.type !== 'person') return;

      // 1. Try reordering the dragged person's own sibling group
      let groupIds = getSiblingGroupIds(tree, draggedNode.id);

      // 2. If dragged person is married-in (no parents/siblings), try their spouse's sibling group
      if (groupIds.length <= 1) {
        for (const u of Object.values(tree.unions)) {
          const spouseId =
            u.partner1Id === draggedNode.id
              ? u.partner2Id
              : u.partner2Id === draggedNode.id
                ? u.partner1Id
                : undefined;
          if (spouseId) {
            const spouseSiblings = getSiblingGroupIds(tree, spouseId);
            if (spouseSiblings.length > 1) {
              groupIds = spouseSiblings;
              break;
            }
          }
        }
      }

      // 3. Fallback: allow reordering among root-level people on the exact same generation row
      if (groupIds.length <= 1) {
        const draggedLayoutNode = layoutNodes.find((n) => n.id === draggedNode.id);
        if (draggedLayoutNode) {
          const sameRowIds = layoutNodes
            .filter(
              (n) =>
                n.type === 'person' &&
                Math.abs(n.position.y - draggedLayoutNode.position.y) < 10
            )
            .map((n) => n.id);
          if (sameRowIds.length > 1) {
            groupIds = sameRowIds;
          }
        }
      }

      if (groupIds.length <= 1) {
        setLiveNodes(layoutNodes);
        return;
      }

      // Use draggedNode.position.x for both the dragged person AND their spouse's group lookup
      const ordered = groupIds
        .map((id) => {
          if (id === draggedNode.id) return { id, x: draggedNode.position.x };
          // If the dragged node is this sibling's spouse, use the dragged node's drop X!
          const isSpouseOfDragged = Object.values(tree.unions).some(
            (u) =>
              (u.partner1Id === id && u.partner2Id === draggedNode.id) ||
              (u.partner2Id === id && u.partner1Id === draggedNode.id)
          );
          if (isSpouseOfDragged) return { id, x: draggedNode.position.x };
          const n = liveNodes.find((node) => node.id === id);
          return { id, x: n ? n.position.x : 0 };
        })
        .sort((a, b) => a.x - b.x)
        .map((item) => item.id);

      commitTree((prev) => reorderSiblingGroup(prev, ordered));
      showToast('Reordered within generation hierarchy');
    },
    [tree, liveNodes, layoutNodes, commitTree, showToast]
  );

  const selectedPerson = selectedPersonId ? tree.people[selectedPersonId] ?? null : null;

  const handleUpdatePerson = (patch: Partial<Person>) => {
    if (!selectedPersonId) return;
    commitTree((prev) => updatePersonInTree(prev, selectedPersonId, patch), { coalesce: true });
  };

  const handleUpdateUnion = (unionId: string, patch: Partial<FamilyTreeData['unions'][string]>) => {
    commitTree((prev) => updateUnionInTree(prev, unionId, patch), { coalesce: true });
  };

  const handleMoveSelectedSibling = (direction: 'left' | 'right') => {
    if (!selectedPersonId) return;
    let targetId = selectedPersonId;
    if (getSiblingGroupIds(tree, targetId).length <= 1) {
      for (const u of Object.values(tree.unions)) {
        const sid =
          u.partner1Id === selectedPersonId
            ? u.partner2Id
            : u.partner2Id === selectedPersonId
              ? u.partner1Id
              : undefined;
        if (sid && getSiblingGroupIds(tree, sid).length > 1) {
          targetId = sid;
          break;
        }
      }
    }
    commitTree((prev) => movePersonInSiblings(prev, targetId, direction));
  };

  const canMoveSelectedSibling = selectedPersonId
    ? getSiblingGroupIds(tree, selectedPersonId).length > 1 ||
      Object.values(tree.unions).some((u) => {
        const sid =
          u.partner1Id === selectedPersonId
            ? u.partner2Id
            : u.partner2Id === selectedPersonId
              ? u.partner1Id
              : undefined;
        return Boolean(sid && getSiblingGroupIds(tree, sid).length > 1);
      })
    : false;

  const handleDeletePerson = () => {
    if (!selectedPersonId) return;
    commitTree((prev) => deletePersonFromTree(prev, selectedPersonId));
    setSelectedPersonId(null);
    showToast('Member removed from tree');
  };

  const handleAddStandalone = () => {
    const res = addStandalonePerson(tree, { firstName: 'New', lastName: 'Member' });
    commitTree(res.tree);
    setSelectedPersonId(res.personId);
    setView('tree');
    setMobileMenuOpen(false);
  };

  const handleAddParent = () => {
    if (!selectedPersonId) return;
    const res = addParentToPerson(tree, selectedPersonId);
    commitTree(res.tree);
    setSelectedPersonId(res.personId);
  };

  const handleAddSpouse = () => {
    if (!selectedPersonId) return;
    const res = addSpouseToPerson(tree, selectedPersonId);
    commitTree(res.tree);
    setSelectedPersonId(res.personId);
  };

  const handleAddChild = () => {
    if (!selectedPersonId) return;
    const res = addChildToPerson(tree, selectedPersonId);
    commitTree(res.tree);
    setSelectedPersonId(res.personId);
  };

  const handleExportJson = () => {
    const slug =
      tree.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'family-tree';
    downloadTextFile(`${slug}.json`, exportTreeToJson(tree), 'application/json');
    setMobileMenuOpen(false);
    showToast('Downloaded full .json backup (includes photos & tags)');
  };

  const handleExportGedcom = () => {
    const slug =
      tree.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'family-tree';
    downloadTextFile(`${slug}.ged`, exportToGedcom(tree), 'text/plain;charset=utf-8');
    setMobileMenuOpen(false);
    showToast('Exported .ged (GEDCOM 5.5.1) file');
  };

  const handleFileImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      let imported: FamilyTreeData;
      if (file.name.toLowerCase().endsWith('.ged')) {
        imported = parseGedcom(text, file.name.replace(/\.ged$/i, ''));
      } else {
        imported = parseTreeFromJson(text);
      }
      commitTree(imported);
      setSelectedPersonId(null);
      setRelationshipBanner(null);
      setActiveTag('');
      setView('tree');
      setMobileMenuOpen(false);
      setTimeout(() => fitView({ padding: 0.22, duration: 400 }), 80);
      showToast(`Imported ${Object.keys(imported.people).length} members from ${file.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to import file');
    } finally {
      e.target.value = '';
    }
  };

  const handleLoadSample = () => {
    const sample = createSampleTree();
    commitTree(sample);
    setSelectedPersonId(null);
    setRelationshipBanner(null);
    setActiveTag('');
    setPage('studio');
    setView('tree');
    setMobileMenuOpen(false);
    setTimeout(() => fitView({ padding: 0.22, duration: 400 }), 80);
    showToast('Loaded sample family tree');
  };

  const handleClearTree = () => {
    commitTree(createEmptyTree());
    setSelectedPersonId(null);
    setRelationshipBanner(null);
    setActiveTag('');
    setMobileMenuOpen(false);
    showToast('Started a new blank family tree');
  };

  const peopleCount = Object.keys(tree.people).length;

  // Date range summary
  const yearRange = useMemo(() => {
    const years: number[] = [];
    for (const p of Object.values(tree.people)) {
      const m = p.birthDate?.match(/\d{4}/);
      if (m) years.push(Number(m[0]));
    }
    if (!years.length) return '';
    return `${Math.min(...years)} – Present`;
  }, [tree.people]);

  if (page === 'landing') {
    return (
      <LandingPage
        hasSavedTree={loaded && peopleCount > 0}
        savedPeopleCount={peopleCount}
        onLaunchStudio={() => {
          setPage('studio');
          setTimeout(() => fitView({ padding: 0.22, duration: 350 }), 80);
        }}
        onLoadSampleAndLaunch={handleLoadSample}
      />
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F7F3EC] text-[#1C1917]">
      {/* Hidden shared file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.ged,.gedcom"
        onChange={handleFileImport}
        className="hidden"
      />

      {/* Editorial Top Header */}
      <header className="z-20 border-b border-[#E5DDD1] bg-[#FBF9F4]/95 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          {/* Left: LegacyWave Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setPage('landing')}
              title="Back to LegacyWave Home"
              className="shrink-0 transition hover:opacity-80"
            >
              <LegacyWaveLogo />
            </button>
          </div>

          {/* Center: Clean Underline Navigation Tabs */}
          <nav className="flex items-center gap-5 sm:gap-7">
            {(
              [
                { id: 'tree', label: 'Tree' },
                { id: 'relationship', label: 'Relationship' },
                { id: 'timeline', label: 'Timeline' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setView(tab.id)}
                className={`relative py-2 text-xs font-medium transition sm:text-sm ${
                  view === tab.id
                    ? 'font-semibold text-[#1C1917]'
                    : 'text-[#78716C] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
                {view === tab.id && (
                  <span className="absolute inset-x-0 -bottom-[11px] h-[2px] rounded-full bg-[#1C1917]" />
                )}
              </button>
            ))}
          </nav>

          {/* Right: Desktop Actions (Undo/Redo, Import, Export JSON, GEDCOM, + Add member) */}
          <div className="hidden items-center gap-1.5 lg:flex">
            <div className="mr-1 flex items-center rounded-lg border border-[#DDD3C4] bg-white p-0.5">
              <button
                onClick={handleUndo}
                disabled={past.length === 0}
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
                className="rounded-md p-1.5 text-[#44403C] transition hover:bg-[#F7F3EC] hover:text-[#1C1917] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={handleRedo}
                disabled={future.length === 0}
                title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
                aria-label="Redo"
                className="rounded-md p-1.5 text-[#44403C] transition hover:bg-[#F7F3EC] hover:text-[#1C1917] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              title="Import .json backup or .ged (GEDCOM)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-xs font-medium text-[#44403C] transition hover:border-[#8C6A4A] hover:text-[#1C1917]"
            >
              <Upload className="h-3.5 w-3.5" />
              Import
            </button>
            <button
              onClick={handleExportJson}
              title="Download full .json backup (includes photos & tags)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-xs font-medium text-[#44403C] transition hover:border-[#8C6A4A] hover:text-[#1C1917]"
            >
              <Download className="h-3.5 w-3.5" />
              Export .json
            </button>
            <button
              onClick={handleExportGedcom}
              title="Export standard GEDCOM (.ged)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD3C4] bg-white px-3 py-1.5 text-xs font-medium text-[#44403C] transition hover:border-[#8C6A4A] hover:text-[#1C1917]"
            >
              <Download className="h-3.5 w-3.5" />
              GEDCOM
            </button>
            <button
              onClick={handleClearTree}
              title="Start a new blank tree"
              className="rounded-lg border border-[#DDD3C4] bg-white p-1.5 text-[#78716C] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleAddStandalone}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-3.5 py-1.5 text-xs font-semibold text-[#F7F3EC] transition hover:bg-[#8C6A4A]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add member
            </button>
          </div>

          {/* Right: Mobile Controls */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <button
              onClick={handleUndo}
              disabled={past.length === 0}
              aria-label="Undo"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDD3C4] bg-white text-[#44403C] disabled:opacity-30"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleRedo}
              disabled={future.length === 0}
              aria-label="Redo"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDD3C4] bg-white text-[#44403C] disabled:opacity-30"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleAddStandalone}
              aria-label="Add member"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#1C1917] text-[#F7F3EC]"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDD3C4] bg-white text-[#44403C]"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-down Menu */}
        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-[#E5DDD1] bg-[#FBF9F4] px-4 py-3 lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DDD3C4] bg-white px-3 py-2 text-xs font-medium text-[#44403C]"
              >
                <Upload className="h-3.5 w-3.5" />
                Import File
              </button>
              <button
                onClick={handleExportJson}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1C1917] px-3 py-2 text-xs font-semibold text-[#F7F3EC]"
              >
                <Download className="h-3.5 w-3.5" />
                Export .json
              </button>
              <button
                onClick={handleExportGedcom}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DDD3C4] bg-white px-3 py-2 text-xs font-medium text-[#44403C]"
              >
                <Download className="h-3.5 w-3.5" />
                Export .ged
              </button>
              <button
                onClick={handleClearTree}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Tree
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="relative flex flex-1 overflow-hidden">
        {view === 'tree' && (
          <div className="relative flex-1 bg-[#F7F3EC]">
            <ReactFlow
              nodes={liveNodes}
              edges={edges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              nodesDraggable
              nodeDragThreshold={2}
              selectNodesOnDrag={false}
              onNodesChange={handleNodesChange}
              onNodeClick={handleNodeClick}
              onNodeDragStop={handleNodeDragStop}
              onPaneClick={() => {
                setSelectedPersonId(null);
                setRelationshipBanner(null);
              }}
              fitView
              fitViewOptions={{ padding: 0.25 }}
              minZoom={0.2}
              maxZoom={2}
            >
              <Background gap={26} size={1.25} color="#DFD7CA" />
              <Controls className="!bottom-20 !left-4 sm:!bottom-16" />
              <MiniMap
                className="!hidden sm:!block !bottom-16"
                pannable
                zoomable
                nodeColor={(n) => (n.type === 'union' ? '#8C6A4A' : '#CFC4B4')}
                maskColor="rgba(247,243,236,0.7)"
              />
            </ReactFlow>

            {/* Editorial Family Title Overlay (top-left) */}
            {peopleCount > 0 && (
              <div className="pointer-events-none absolute left-4 top-4 z-10 hidden sm:block">
                <input
                  type="text"
                  value={tree.name}
                  onChange={(e) => setTree((prev) => ({ ...prev, name: e.target.value }))}
                  aria-label="Family tree name"
                  className="pointer-events-auto font-serif-editorial w-64 truncate rounded bg-transparent text-lg font-semibold text-[#1C1917] hover:bg-white/60 focus:bg-white focus:px-1.5 focus:outline-none"
                />
                <div className="flex items-center gap-2 text-[11px] text-[#78716C]">
                  <span>
                    {peopleCount} member{peopleCount === 1 ? '' : 's'}
                  </span>
                  {yearRange && (
                    <>
                      <span>·</span>
                      <span>{yearRange}</span>
                    </>
                  )}
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-[#5E7A66]">
                    <CheckCircle2 className="h-3 w-3" />
                    {saveStatus === 'saving' ? 'Saving...' : 'Saved locally'}
                  </span>
                </div>
              </div>
            )}

            {/* Legend (bottom-left) */}
            {peopleCount > 0 && (
              <div className="pointer-events-none absolute bottom-4 left-4 z-10 hidden items-center gap-4 text-[11px] text-[#78716C] md:flex">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-[2px] w-4 bg-[#8C6A4A]" />
                  Union
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-[2px] w-4 bg-[#A89F91]" />
                  Lineage
                </span>
              </div>
            )}

            {/* Bottom Floating Search & Tag Filter Bar */}
            {peopleCount > 0 && (
              <div className="absolute bottom-4 left-1/2 z-10 flex w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 items-center gap-2 rounded-xl border border-[#E5DDD1] bg-[#FBF9F4]/95 px-2.5 py-2 shadow-[0_8px_30px_rgba(28,25,23,0.08)] backdrop-blur-md sm:w-auto">
                <div className="relative min-w-0 flex-1 sm:w-44">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8C8479]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find member..."
                    className="w-full rounded-lg border border-[#E5DDD1] bg-white py-1.5 pl-8 pr-2.5 text-xs text-[#1C1917] placeholder-[#A89F91] focus:border-[#8C6A4A] focus:outline-none"
                  />
                  {searchQuery.trim() && (
                    <div className="absolute bottom-10 left-0 z-40 max-h-60 w-64 overflow-y-auto rounded-xl border border-[#E5DDD1] bg-white p-1.5 shadow-xl">
                      {searchMatches.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-[#8C8479]">No matches</div>
                      ) : (
                        searchMatches.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => {
                              focusPersonOnCanvas(p.id);
                              setSearchQuery('');
                            }}
                            className="flex w-full flex-col rounded-lg px-3 py-1.5 text-left hover:bg-[#F7F3EC]"
                          >
                            <span className="text-xs font-semibold text-[#1C1917]">
                              {getDisplayName(p)}
                            </span>
                            {(p.occupation || p.maidenName) && (
                              <span className="text-[11px] text-[#78716C]">
                                {[p.maidenName ? `née ${p.maidenName}` : '', p.occupation ?? '']
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {allTags.length > 0 && (
                  <div className="hidden items-center gap-1 rounded-lg bg-[#EFE9DF] p-0.5 sm:flex">
                    <button
                      onClick={() => {
                        setActiveTag('');
                        setRelationshipBanner(null);
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                        !activeTag
                          ? 'bg-white text-[#1C1917] shadow-2xs'
                          : 'text-[#78716C] hover:text-[#1C1917]'
                      }`}
                    >
                      All
                    </button>
                    {allTags.slice(0, 3).map((tag) => (
                      <button
                        key={tag}
                        onClick={() => {
                          setActiveTag(activeTag === tag ? '' : tag);
                          setRelationshipBanner(null);
                        }}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                          activeTag === tag
                            ? 'bg-white text-[#1C1917] shadow-2xs'
                            : 'text-[#78716C] hover:text-[#1C1917]'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  onClick={() => fitView({ padding: 0.25, duration: 350 })}
                  title="Fit tree to view"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E5DDD1] bg-white text-[#57534E] hover:border-[#8C6A4A] hover:text-[#1C1917]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Empty State Overlay */}
            {loaded && peopleCount === 0 && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-4">
                <div className="pointer-events-auto lw-paper-card w-full max-w-md rounded-2xl p-6 text-center sm:p-8">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F3EC] text-[#8C6A4A]">
                    <Plus className="h-6 w-6" />
                  </div>
                  <h2 className="font-serif-editorial mt-4 text-xl font-semibold text-[#1C1917]">
                    Begin your family archive
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#78716C]">
                    Add your first member, import a <code>.json</code> backup or <code>.ged</code>{' '}
                    file, or load the sample heritage tree to explore.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                    <button
                      onClick={handleAddStandalone}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-semibold text-[#F7F3EC] transition hover:bg-[#8C6A4A]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add First Member
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD3C4] bg-white px-4 py-2 text-xs font-medium text-[#44403C] hover:border-[#8C6A4A]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Import File
                    </button>
                    <button
                      onClick={handleLoadSample}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD3C4] bg-[#F7F3EC] px-4 py-2 text-xs font-medium text-[#44403C] hover:border-[#8C6A4A]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#8C6A4A]" />
                      Load Sample
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Active Relationship / Tag Banner */}
            {(relationshipBanner || activeTag) && (
              <div className="absolute right-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] items-center justify-between gap-2.5 rounded-xl border border-[#DDD3C4] bg-white/95 px-4 py-2.5 text-xs text-[#1C1917] shadow-md backdrop-blur sm:right-4 sm:max-w-lg">
                {relationshipBanner ? (
                  <div className="min-w-0">
                    <span className="font-bold text-[#1C1917]">{relationshipBanner.label}</span>
                    {relationshipBanner.hindiLabel && (
                      <span className="ml-1.5 font-semibold text-[#8C6A4A]">
                        · {relationshipBanner.hindiLabel}
                      </span>
                    )}
                    <span className="mx-1.5 text-[#D6CEC2]">·</span>
                    <span className="text-[#78716C]">{relationshipBanner.description}</span>
                  </div>
                ) : (
                  <span className="font-medium text-[#44403C]">
                    Showing tag: <span className="font-semibold text-[#8C6A4A]">#{activeTag}</span>
                  </span>
                )}
                <button
                  onClick={() => {
                    setRelationshipBanner(null);
                    setActiveTag('');
                  }}
                  className="shrink-0 rounded-md p-1 text-[#8C8479] hover:bg-[#F7F3EC] hover:text-[#1C1917]"
                  aria-label="Clear highlight"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {view === 'timeline' && (
          <TimelineView tree={tree} onSelectPerson={focusPersonOnCanvas} />
        )}

        {view === 'relationship' && (
          <RelationshipView
            tree={tree}
            onHighlightPath={(result) => {
              setRelationshipBanner(result);
              setSelectedPersonId(null);
              setView('tree');
              setTimeout(() => fitView({ padding: 0.25, duration: 450 }), 80);
            }}
          />
        )}

        {/* Responsive Side Inspector Drawer */}
        {view === 'tree' && selectedPerson && (
          <PersonInspector
            key={selectedPerson.id}
            person={selectedPerson}
            tree={tree}
            onClose={() => {
              setSelectedPersonId(null);
              setRelationshipBanner(null);
            }}
            onUpdate={handleUpdatePerson}
            onUpdateUnion={handleUpdateUnion}
            onDelete={handleDeletePerson}
            onAddParent={handleAddParent}
            onAddSpouse={handleAddSpouse}
            onAddChild={handleAddChild}
            onMoveSibling={handleMoveSelectedSibling}
            canMoveSibling={canMoveSelectedSibling}
            onHighlightRelationship={(res) => setRelationshipBanner(res)}
          />
        )}

        {/* Toast Notification */}
        {statusMessage && (
          <div className="fixed bottom-20 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-xl bg-[#1C1917] px-4 py-2.5 text-center text-xs font-medium text-[#F7F3EC] shadow-xl">
            {statusMessage}
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <FamilyTreeStudio />
    </ReactFlowProvider>
  );
}
