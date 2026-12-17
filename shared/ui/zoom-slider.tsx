import type { OpenCamera } from "@/lib/documents/camera";

const MAX_ZOOM = 5;

type ZoomSliderProps = {
  zoom: NonNullable<OpenCamera["zoom"]>;
  onChange: (value: number) => void;
};

export function ZoomSlider({ zoom, onChange }: ZoomSliderProps) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm font-medium text-[#2f2f37]">
      Zoom
      <input
        type="range"
        min={zoom.min}
        max={Math.min(zoom.max, MAX_ZOOM)}
        step={zoom.step || 0.1}
        value={zoom.value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-11 w-full accent-[#6D28D9]"
      />
    </label>
  );
}
