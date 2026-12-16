import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Stage, Layer, Rect, Circle, Text, Group, Transformer } from 'react-konva';
import { apiFetch, useOwner } from './api.js';
import { PageHeader, Modal, StatusBadge } from './components/OwnerUI.jsx';

const GRID = 20;
const snap = (v) => Math.round(v / GRID) * GRID;

const ELEMENT_COLORS = {
  table: '#0284c7',
  chair: '#64748b',
  wall: '#334155',
  door: '#d97706',
  window: '#38bdf8',
  kitchen: '#ea580c',
  reception: '#059669',
};

export function FloorEditor() {
  const { branches, activeBranchId, notify } = useOwner();
  const branchId = activeBranchId !== 'all' ? activeBranchId : (branches[0]?._id || '');
  const [floors, setFloors] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [history, setHistory] = useState([]);
  const [scale, setScale] = useState(1);
  const [newFloorModal, setNewFloorModal] = useState(false);
  const [newFloorName, setNewFloorName] = useState('');
  const trRef = useRef(null);
  const refs = useRef({});

  const loadFloors = useCallback(async () => {
    if (!branchId) return;
    try {
      const data = await apiFetch(`/api/v1/floors/branch/${branchId}`);
      const list = data.floors || [];
      setFloors(list);
      if (list.length && (!activeId || !list.some((f) => f._id === activeId))) {
        setActiveId(list[0]._id);
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  }, [branchId, activeId, notify]);

  useEffect(() => { loadFloors(); }, [loadFloors]);

  const active = floors.find((f) => f._id === activeId) || floors[0];
  const elements = active?.elements || [];
  const selected = elements.find((e) => e.elementId === selectedId);

  useEffect(() => {
    if (trRef.current && selectedId && refs.current[selectedId]) {
      trRef.current.nodes([refs.current[selectedId]]);
      trRef.current.getLayer()?.batchDraw();
    } else if (trRef.current) {
      trRef.current.nodes([]);
    }
  }, [selectedId, activeId, elements.length]);

  const setElements = (next) => {
    if (!active) return;
    setFloors((prev) => prev.map((f) => (f._id === active._id ? { ...f, elements: next } : f)));
  };

  const push = (next) => {
    setHistory((h) => [...h, elements]);
    setElements(next);
  };

  const addObj = (kind, shape = 'rect') => {
    if (!active) return notify('Create or select a floor first', 'error');
    const n = elements.length + 1;
    const tableCount = elements.filter((e) => e.kind === 'table').length + 1;
    const id = `${kind}-${Date.now().toString(36).slice(-4)}-${n}`;
    const width = kind === 'wall' ? 140 : kind === 'window' ? 100 : kind === 'kitchen' || kind === 'reception' ? 130 : kind === 'chair' ? 24 : shape === 'wide' ? 96 : 64;
    const height = kind === 'wall' || kind === 'window' || kind === 'door' ? 14 : kind === 'chair' ? 24 : 64;
    const label = kind === 'table' ? `T${tableCount}` : kind.charAt(0).toUpperCase() + kind.slice(1);
    push([
      ...elements,
      {
        elementId: id,
        kind,
        shape: shape === 'round' ? 'round' : 'rect',
        label,
        minCapacity: 2,
        maxCapacity: shape === 'wide' ? 6 : 4,
        x: 80 + ((n * 20) % 240),
        y: 80 + ((n * 20) % 180),
        width,
        height,
        rotation: 0,
      },
    ]);
    setSelectedId(id);
  };

  const saveFloor = async (publish = false) => {
    if (!active || !branchId) return;
    try {
      const saved = await apiFetch(`/api/v1/floors/branch/${branchId}`, {
        method: 'POST',
        body: JSON.stringify({ _id: active._id, name: active.name, elements: active.elements || [] }),
      });
      if (publish && saved.floor?._id) {
        await apiFetch(`/api/v1/floors/${saved.floor._id}/publish`, { method: 'POST' });
        notify(`${active.name} published & synced with Live Table Board!`);
      } else {
        notify(`${active.name} draft saved`);
      }
      await loadFloors();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const createFloor = async (e) => {
    e.preventDefault();
    if (!newFloorName.trim() || !branchId) return;
    try {
      const data = await apiFetch(`/api/v1/floors/branch/${branchId}`, {
        method: 'POST',
        body: JSON.stringify({ name: newFloorName.trim(), elements: [] }),
      });
      setNewFloorName('');
      setNewFloorModal(false);
      await loadFloors();
      if (data.floor?._id) setActiveId(data.floor._id);
      notify('Floor created');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteFloor = async () => {
    if (!active?._id) return;
    try {
      await apiFetch(`/api/v1/floors/${active._id}`, { method: 'DELETE' });
      notify('Floor deleted');
      setSelectedId(null);
      setActiveId('');
      await loadFloors();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="2D Floor Designer"
        subtitle="Design floors, drag & rotate tables, add walls/doors/kitchen zones, and publish to Live Table Board."
        actions={
          <>
            <button type="button" onClick={() => saveFloor(false)} className="px-3.5 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold hover:bg-slate-50">
              Save Draft
            </button>
            <button type="button" onClick={() => saveFloor(true)} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold">
              Publish &amp; Sync Tables
            </button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {floors.map((f) => (
          <button
            key={f._id}
            type="button"
            onClick={() => { setActiveId(f._id); setSelectedId(null); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${f._id === active?._id ? 'bg-sky-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
          >
            <span>{f.name} (v{f.version || 1})</span>
            <StatusBadge label={f.status || 'Draft'} />
          </button>
        ))}
        <button type="button" onClick={() => setNewFloorModal(true)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50">
          + New Floor
        </button>
        {active && floors.length > 1 && (
          <button type="button" onClick={deleteFloor} className="px-3 py-1.5 border border-rose-200 text-rose-600 rounded-xl text-xs font-semibold bg-white hover:bg-rose-50">
            Delete Floor
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => addObj('table', 'rect')} className="px-3 py-1.5 bg-sky-600 text-white rounded-lg text-xs font-semibold">+ Square Table</button>
        <button type="button" onClick={() => addObj('table', 'wide')} className="px-3 py-1.5 bg-sky-600 text-white rounded-lg text-xs font-semibold">+ Rect Table</button>
        <button type="button" onClick={() => addObj('table', 'round')} className="px-3 py-1.5 bg-sky-600 text-white rounded-lg text-xs font-semibold">+ Round Table</button>
        <button type="button" onClick={() => addObj('chair', 'round')} className="px-3 py-1.5 bg-slate-600 text-white rounded-lg text-xs font-semibold">+ Chair</button>
        <button type="button" onClick={() => addObj('wall', 'rect')} className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-semibold">+ Wall</button>
        <button type="button" onClick={() => addObj('door', 'rect')} className="px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-semibold">+ Door</button>
        <button type="button" onClick={() => addObj('window', 'rect')} className="px-3 py-1.5 bg-sky-400 text-white rounded-lg text-xs font-semibold">+ Window</button>
        <button type="button" onClick={() => addObj('kitchen', 'rect')} className="px-3 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-semibold">+ Kitchen</button>
        <button type="button" onClick={() => addObj('reception', 'rect')} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold">+ Reception</button>
        <button type="button" onClick={() => { if (history.length) { setElements(history[history.length - 1]); setHistory(history.slice(0, -1)); } }} disabled={!history.length} className="px-3 py-1.5 border bg-white rounded-lg text-xs disabled:opacity-40">Undo</button>
        <button type="button" onClick={() => setScale((s) => Math.min(1.6, +(s + 0.1).toFixed(1)))} className="px-3 py-1.5 border bg-white rounded-lg text-xs">Zoom +</button>
        <button type="button" onClick={() => setScale((s) => Math.max(0.6, +(s - 0.1).toFixed(1)))} className="px-3 py-1.5 border bg-white rounded-lg text-xs">Zoom -</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 border border-slate-200 rounded-2xl overflow-auto bg-white shadow-xs">
          <Stage width={760} height={440} scaleX={scale} scaleY={scale} onMouseDown={(e) => { if (e.target === e.target.getStage()) setSelectedId(null); }}>
            <Layer>
              {elements.map((el, idx) => (
                <Group
                  key={el.elementId}
                  ref={(n) => { refs.current[el.elementId] = n; }}
                  x={el.x}
                  y={el.y}
                  rotation={el.rotation || 0}
                  draggable
                  onClick={() => setSelectedId(el.elementId)}
                  onDragEnd={(e) => {
                    const next = [...elements];
                    next[idx] = { ...el, x: snap(e.target.x()), y: snap(e.target.y()) };
                    push(next);
                  }}
                  onTransformEnd={(e) => {
                    const node = e.target;
                    const sx = node.scaleX();
                    const sy = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);
                    const next = [...elements];
                    next[idx] = {
                      ...el,
                      x: snap(node.x()),
                      y: snap(node.y()),
                      rotation: Math.round(node.rotation()),
                      width: Math.max(20, Math.round((el.width || 64) * sx)),
                      height: Math.max(12, Math.round((el.height || 64) * sy)),
                    };
                    push(next);
                  }}
                >
                  {el.shape === 'round' ? (
                    <Circle radius={(el.width || 56) / 2} fill={ELEMENT_COLORS[el.kind] || '#0284c7'} />
                  ) : (
                    <Rect width={el.width || 64} height={el.height || 64} fill={ELEMENT_COLORS[el.kind] || '#475569'} cornerRadius={6} />
                  )}
                  {el.kind !== 'wall' && el.kind !== 'chair' && (
                    <Text
                      text={el.kind === 'table' ? `${el.label} (${el.maxCapacity || 4}p)` : el.label}
                      fill="#fff"
                      fontSize={11}
                      x={el.shape === 'round' ? -18 : 8}
                      y={el.shape === 'round' ? -6 : 8}
                    />
                  )}
                </Group>
              ))}
              <Transformer ref={trRef} rotateEnabled />
            </Layer>
          </Stage>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
          <h2 className="font-bold text-sm">Element Properties</h2>
          {selected ? (
            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Label / Table Number</label>
                <input
                  value={selected.label}
                  onChange={(e) => setElements(elements.map((el) => el.elementId === selectedId ? { ...el, label: e.target.value } : el))}
                  className="w-full px-3 py-1.5 border rounded-xl"
                />
              </div>
              {selected.kind === 'table' && (
                <div>
                  <label className="block font-semibold mb-1">Seat Capacity</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={selected.maxCapacity || 4}
                    onChange={(e) => setElements(elements.map((el) => el.elementId === selectedId ? { ...el, maxCapacity: Number(e.target.value) } : el))}
                    className="w-full px-3 py-1.5 border rounded-xl"
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold mb-1">Rotation (deg)</label>
                <input
                  type="number"
                  value={selected.rotation || 0}
                  onChange={(e) => setElements(elements.map((el) => el.elementId === selectedId ? { ...el, rotation: Number(e.target.value) } : el))}
                  className="w-full px-3 py-1.5 border rounded-xl"
                />
              </div>
              <button
                type="button"
                onClick={() => { push(elements.filter((e) => e.elementId !== selectedId)); setSelectedId(null); }}
                className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold"
              >
                Delete Element
              </button>
            </div>
          ) : (
            <p className="text-slate-400">Click any table, wall, or zone on the canvas to edit or rotate it.</p>
          )}
        </div>
      </div>

      <Modal open={newFloorModal} onClose={() => setNewFloorModal(false)} title="Create New Floor">
        <form onSubmit={createFloor} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">Floor Name *</label><input required value={newFloorName} onChange={(e) => setNewFloorName(e.target.value)} placeholder="e.g. Rooftop Lounge" className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewFloorModal(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Create</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
