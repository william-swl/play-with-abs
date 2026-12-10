import type { ImageSource } from "../logic/export";
import type { Mode } from "../theme";
import { InfoCard } from "./InfoCard";
import { SubclassRail } from "./SubclassRail";
import { Viewer3D } from "./Viewer3D";
import "./Stage.css";

export function Stage({
  mode,
  onImageSource,
}: {
  mode: Mode;
  onImageSource: (source: ImageSource) => void;
}) {
  return (
    <div className="stage">
      <SubclassRail />
      <section className="center">
        <Viewer3D mode={mode} onImageSource={onImageSource} />
      </section>
      <InfoCard />
    </div>
  );
}
