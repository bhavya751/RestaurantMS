import React, { useState, useRef, useEffect } from 'react';
import { Stage, Layer, Rect, Circle, Text, Group, Transformer } from 'react-konva';

const GRID = 20;
const snap = (v) => Math.round(v / GRID) * GRID;

export function FloorEditor() {
  const [floors, setFloors] = useState([
    { id: 'f1', name: 'Ground Floor', version: 1, status: 'Published', elements: [
      { elementId: 'T1', kind: 'table', shape: 'rect', label: 'T1', minCapacity: 2, maxCapacity: 4, bookable: true, features: ['window'], x: 80, y: 80, width: 64, height: 64, rotation: 0 },
    ]},
    { id: 'f2', name: 'Rooftop', version: 1, status: 'Draft', elements: [] },
  ]);
  const [activeId, setActiveId] = useState('f1');
  const [selectedId, setSelectedId] = useState('T1');
  const [history, setHistory] = useState([]);
  const [scale, setScale] = useState(1);
  const [msg, setMsg] = useState('');
  const trRef = useRef(null);
  const refs = useRef({});

  const active = floors.find((f) => f.id === activeId) || floors[0];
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

  const setElements = (next) => setFloors((prev) => prev.map((f) => (f.id === active.id ? { ...f, elements: next } : f)));
  const push = (next) => { setHistory((h) => [...h, elements]); setElements(next); };

  const addObj = (kind, shape = 'rect') => {
    const n = elements.length + 1;
    const id = `${kind}-${n}`;
    push([...elements, { elementId: id, kind, shape, label: kind === 'table' ? `T${n}` : kind, minCapacity: 2, maxCapacity: 4, bookable: kind === 'table', features: [], x: 100 + (n * 20) % 200, y: 100 + (n * 20) % 160, width: kind === 'wall' ? 120 : 64, height: kind === 'wall' ? 12 : 64, rotation: 0 }]);
    setSelectedId(id);
  };

  const save = (publish = false) => {
    const codes = elements.filter((e) => e.kind === 'table').map((e) => e.label);
    if (new Set(codes).size !== codes.length) return setMsg('Error: Duplicate table codes');
    const ver = publish ? active.version + 1 : active.version;
    setFloors(floors.map((f) => (f.id === active.id ? { ...f, version: ver, status: publish ? 'Published' : 'Draft' } : f)));
    setMsg(`${active.name} v${ver} ${publish ? 'Published' : 'Saved Draft'}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h1 className="text-2xl font-bold">2D Floor Designer</h1>
        <div className="flex gap-2">
          <button onClick={() => save(false)} className="px-3 py-1.5 border rounded-lg text-xs bg-white">Save Draft</button>
          <button onClick={() => save(true)} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs">Publish</button>
        </div>
      </div>
      {msg && <div className="p-2 bg-orange-50 text-orange-700 rounded text-xs">{msg}</div>}
      <div className="flex flex-wrap gap-2 border-b pb-2">
        {floors.map((f) => (
          <button key={f.id} onClick={() => setActiveId(f.id)} className={`px-3 py-1.5 rounded-lg text-xs ${f.id === active.id ? 'bg-orange-600 text-white' : 'bg-white border'}`}>
            {f.name} (v{f.version} • {f.status})
          </button>
        ))}
        <button onClick={() => { const name = prompt('Floor name:'); if (name) { const id = `f-${Date.now()}`; setFloors([...floors, { id, name, version: 1, status: 'Draft', elements: [] }]); setActiveId(id); } }} className="px-2.5 py-1.5 border rounded-lg text-xs bg-white">+ Floor</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => addObj('table', 'rect')} className="px-3 py-1.5 bg-orange-600 text-white rounded text-xs">+ Rect Table</button>
        <button onClick={() => addObj('table', 'round')} className="px-3 py-1.5 bg-orange-600 text-white rounded text-xs">+ Round Table</button>
        <button onClick={() => addObj('wall', 'rect')} className="px-3 py-1.5 bg-slate-700 text-white rounded text-xs">+ Wall</button>
        <button onClick={() => addObj('door', 'rect')} className="px-3 py-1.5 bg-slate-600 text-white rounded text-xs">+ Door</button>
        <button onClick={() => { if (history.length) { setElements(history[history.length - 1]); setHistory(history.slice(0, -1)); } }} disabled={!history.length} className="px-3 py-1.5 border rounded text-xs disabled:opacity-40">Undo</button>
        <button onClick={() => setScale((s) => Math.min(2, s + 0.1))} className="px-3 py-1.5 border rounded text-xs">Zoom +</button>
        <button onClick={() => setScale((s) => Math.max(0.5, s - 0.1))} className="px-3 py-1.5 border rounded text-xs">Zoom -</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 border rounded-xl overflow-hidden bg-white">
          <Stage width={740} height={420} scaleX={scale} scaleY={scale} onMouseDown={(e) => { if (e.target === e.target.getStage()) setSelectedId(null); }}>
            <Layer>
              {elements.map((el, idx) => (
                <Group key={el.elementId} ref={(n) => { refs.current[el.elementId] = n; }} x={el.x} y={el.y} rotation={el.rotation || 0} draggable onClick={() => setSelectedId(el.elementId)} onDragEnd={(e) => { const next = [...elements]; next[idx] = { ...el, x: snap(e.target.x()), y: snap(e.target.y()) }; push(next); }}>
                  {el.shape === 'round' ? <Circle radius={26} fill={el.kind === 'table' ? '#ea580c' : '#64748b'} /> : <Rect width={el.width || 64} height={el.height || 64} fill={el.kind === 'table' ? '#ea580c' : '#475569'} cornerRadius={6} />}
                  {el.kind === 'table' && <Text text={el.label} fill="#fff" fontSize={12} x={10} y={10} />}
                </Group>
              ))}
              <Transformer ref={trRef} rotateEnabled />
            </Layer>
          </Stage>
        </div>
        <div className="bg-white p-4 rounded-xl border space-y-3">
          <h2 className="font-semibold text-sm">Properties</h2>
          {selected ? (
            <>
              <input value={selected.label} onChange={(e) => setElements(elements.map((el) => el.elementId === selectedId ? { ...el, label: e.target.value } : el))} className="w-full px-2 py-1 border rounded text-sm" />
              <button onClick={() => { push(elements.filter((e) => e.elementId !== selectedId)); setSelectedId(null); }} className="w-full py-1.5 bg-rose-600 text-white rounded text-xs">Delete</button>
            </>
          ) : <p className="text-xs text-slate-400">Select an object</p>}
        </div>
      </div>
    </div>
  );
}
