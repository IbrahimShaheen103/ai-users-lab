import { useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type Ref } from "react";
import type { ChartView } from "../../users/profile-navigation";
import styles from "./org-chart.module.css";

export type ViewportHandle = { currentView: () => ChartView; restore: (view: ChartView) => void };

export function ChartViewport({ children, controls, ref }: {
  children: ReactNode; controls: ReactNode; ref: Ref<ViewportHandle>;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const [view, setView] = useState({ zoom: 100, left: 0, top: 0 });
  useImperativeHandle(ref, () => ({
    currentView: () => ({
      zoom: view.zoom, left: viewport.current?.scrollLeft ?? 0, top: viewport.current?.scrollTop ?? 0,
    }),
    restore: setView,
  }), [view.zoom]);

  // Apply pan offsets after the browser has laid out the scaled tree.
  useLayoutEffect(() => {
    viewport.current?.scrollTo(view.left, view.top);
  }, [view]);

  function zoomTo(zoom: number) {
    const element = viewport.current;
    if (!element) return;
    const ratio = zoom / view.zoom;
    const center = element.clientWidth / 2;
    const left = (element.scrollLeft + center) * ratio - center;
    setView({ zoom, left, top: element.scrollTop * ratio });
  }

  function startPan(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || event.pointerType === "touch") return;
    if (event.target instanceof Element && event.target.closest("button")) return;

    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      x: event.clientX + element.scrollLeft,
      y: event.clientY + element.scrollTop,
    };
  }

  function pan(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (start?.id === event.pointerId) {
      event.currentTarget.scrollTo(start.x - event.clientX, start.y - event.clientY);
    }
  }

  return (
    <>
      <div className={styles.toolbar}>
        <h2 id="chart-heading" className="mr-auto text-lg font-semibold">Org chart</h2>
        {controls}
        <div className={styles.zoomControls} role="group" aria-label="Chart view">
          <button type="button" aria-label="Zoom out" title="Zoom out"
            disabled={view.zoom === 50} onClick={() => zoomTo(view.zoom - 25)}>−</button>
          <output aria-label="Zoom level">{view.zoom}%</output>
          <button type="button" aria-label="Zoom in" title="Zoom in"
            disabled={view.zoom === 200} onClick={() => zoomTo(view.zoom + 25)}>+</button>
          <button type="button" onClick={() => setView({ zoom: 100, left: 0, top: 0 })}>
            Reset view
          </button>
        </div>
      </div>
      <p id="chart-pan" className="sr-only">Use the arrow keys to pan the chart.</p>
      <div ref={viewport} className={styles.viewport} tabIndex={0} role="region"
        aria-labelledby="chart-heading" aria-describedby="chart-pan"
        onPointerDown={startPan} onPointerMove={pan}
        onLostPointerCapture={event => {
          if (drag.current?.id === event.pointerId) drag.current = null;
        }}>
        <div className={styles.tree} style={{ "--scale": view.zoom / 100 } as CSSProperties}>
          {children}
        </div>
      </div>
    </>
  );
}
