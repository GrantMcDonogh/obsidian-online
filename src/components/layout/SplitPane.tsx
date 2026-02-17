import { useState, useCallback, useRef, type ReactNode, type MouseEvent as ReactMouseEvent } from "react";

interface SplitPaneProps {
  direction: "horizontal" | "vertical";
  children: ReactNode[];
}

export function SplitPane({ direction, children }: SplitPaneProps) {
  const [splitRatio, setSplitRatio] = useState(0.5);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const handleMouseDown = useCallback(
    (e: ReactMouseEvent) => {
      e.preventDefault();
      dragging.current = true;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        if (!dragging.current || !containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        let ratio: number;
        if (direction === "vertical") {
          ratio = (moveEvent.clientX - rect.left) / rect.width;
        } else {
          ratio = (moveEvent.clientY - rect.top) / rect.height;
        }
        setSplitRatio(Math.max(0.2, Math.min(0.8, ratio)));
      };

      const handleMouseUp = () => {
        dragging.current = false;
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [direction],
  );

  const isVertical = direction === "vertical";
  const childArray = Array.isArray(children) ? children : [children];

  return (
    <div
      ref={containerRef}
      className={`flex h-full ${isVertical ? "flex-row" : "flex-col"}`}
    >
      <div
        style={{
          [isVertical ? "width" : "height"]: `${splitRatio * 100}%`,
        }}
        className="overflow-hidden"
      >
        {childArray[0]}
      </div>
      <div
        className={`${isVertical ? "w-1 cursor-col-resize" : "h-1 cursor-row-resize"} bg-obsidian-border hover:bg-obsidian-accent shrink-0`}
        onMouseDown={handleMouseDown}
      />
      <div
        style={{
          [isVertical ? "width" : "height"]: `${(1 - splitRatio) * 100}%`,
        }}
        className="overflow-hidden"
      >
        {childArray[1]}
      </div>
    </div>
  );
}
