import { getCurrentWindow } from "@tauri-apps/api/window";
import { isTauri } from "@/lib/tauri";

type Direction =
  | "East"
  | "North"
  | "NorthEast"
  | "NorthWest"
  | "South"
  | "SouthEast"
  | "SouthWest"
  | "West";

const HANDLES: Array<{
  direction: Direction;
  className: string;
  cursor: string;
}> = [
  { direction: "North", className: "left-4 right-4 top-2 h-2", cursor: "ns-resize" },
  {
    direction: "South",
    className: "bottom-2 left-4 right-4 h-2",
    cursor: "ns-resize",
  },
  { direction: "West", className: "bottom-4 left-2 top-4 w-2", cursor: "ew-resize" },
  {
    direction: "East",
    className: "bottom-4 right-2 top-4 w-2",
    cursor: "ew-resize",
  },
  {
    direction: "NorthWest",
    className: "left-2 top-2 h-3 w-3",
    cursor: "nwse-resize",
  },
  {
    direction: "NorthEast",
    className: "right-2 top-2 h-3 w-3",
    cursor: "nesw-resize",
  },
  {
    direction: "SouthWest",
    className: "bottom-2 left-2 h-3 w-3",
    cursor: "nesw-resize",
  },
  {
    direction: "SouthEast",
    className: "bottom-2 right-2 h-3 w-3",
    cursor: "nwse-resize",
  },
];

export function ResizeHandles() {
  if (!isTauri()) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[80]">
      {HANDLES.map(({ direction, className, cursor }) => (
        <div
          key={direction}
          className={`pointer-events-auto absolute ${className}`}
          style={{ cursor }}
          onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void getCurrentWindow()
              .startResizeDragging(direction)
              .catch(() => undefined);
          }}
        />
      ))}
    </div>
  );
}
