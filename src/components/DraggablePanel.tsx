import { useState, useEffect, useRef } from "preact/hooks";
import type { ComponentChildren } from "preact";

interface PanelLayout {
  dx: number;
  dy: number;
  scale: number;
}

function loadLayout(id: string): PanelLayout {
  try {
    const raw = localStorage.getItem(`panel:${id}`);
    if (raw) return JSON.parse(raw) as PanelLayout;
  } catch {}
  return { dx: 0, dy: 0, scale: 1 };
}

function saveLayout(id: string, layout: PanelLayout) {
  try {
    localStorage.setItem(`panel:${id}`, JSON.stringify(layout));
  } catch {}
}

interface Props {
  id: string;
  class?: string;
  children: ComponentChildren;
}

export function DraggablePanel({ id, class: className, children }: Props) {
  const [layout, setLayout] = useState<PanelLayout>(() => loadLayout(id));
  const [isDragging, setIsDragging] = useState(false);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const panelRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const hasMoved = useRef(false);
  const dragStart = useRef({ mouseX: 0, mouseY: 0, dx: 0, dy: 0 });

  useEffect(() => {
    function onMove(e: MouseEvent) {
      if (!dragging.current) return;
      const mdx = e.clientX - dragStart.current.mouseX;
      const mdy = e.clientY - dragStart.current.mouseY;
      // threshold: ignore tiny accidental moves
      if (!hasMoved.current && Math.abs(mdx) < 5 && Math.abs(mdy) < 5) return;
      if (!hasMoved.current) {
        hasMoved.current = true;
        setIsDragging(true);
      }
      const dx = dragStart.current.dx + mdx;
      const dy = dragStart.current.dy + mdy;
      setLayout((prev) => ({ ...prev, dx, dy }));
    }
    function onUp(e: MouseEvent) {
      if (!dragging.current) return;
      dragging.current = false;
      if (hasMoved.current) {
        const dx = dragStart.current.dx + (e.clientX - dragStart.current.mouseX);
        const dy = dragStart.current.dy + (e.clientY - dragStart.current.mouseY);
        const next = { ...layoutRef.current, dx, dy };
        setLayout(next);
        saveLayout(id, next);
      }
      hasMoved.current = false;
      setIsDragging(false);
    }
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
  }, [id]);

  // passive:false required to call preventDefault on wheel
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = -e.deltaY * 0.002;
      const scale = Math.max(0.4, Math.min(2.5, layoutRef.current.scale + delta));
      const next = { ...layoutRef.current, scale };
      setLayout(next);
      saveLayout(id, next);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [id]);

  function onMouseDown(e: MouseEvent) {
    // Skip buttons and interactive elements
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    dragging.current = true;
    hasMoved.current = false;
    dragStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      dx: layoutRef.current.dx,
      dy: layoutRef.current.dy,
    };
  }

  function onDblClick(_e: MouseEvent) {
    if (hasMoved.current) return;
    const next = { dx: 0, dy: 0, scale: 1 };
    setLayout(next);
    saveLayout(id, next);
  }

  return (
    <div
      ref={panelRef}
      class={`draggable-panel${isDragging ? " draggable-panel--dragging" : ""}${className ? ` ${className}` : ""}`}
      style={{
        transform: `translate(${layout.dx}px, ${layout.dy}px) scale(${layout.scale})`,
        transformOrigin: "50% 0",
      }}
      onMouseDown={onMouseDown}
      onDblClick={onDblClick}
      title="Arrastrar para mover · Rueda para escalar · Doble clic para restablecer"
    >
      {children}
      <div class="panel-move-icon" aria-hidden="true">✛</div>
    </div>
  );
}
