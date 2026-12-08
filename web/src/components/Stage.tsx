import type { Mode } from "../theme";
import { InfoCard } from "./InfoCard";
import { SubclassRail } from "./SubclassRail";
import { Viewer3D } from "./Viewer3D";
import { WalkBar } from "./WalkBar";
import "./Stage.css";

export function Stage({ mode }: { mode: Mode }) {
  return (
    <div className="stage">
      <SubclassRail />
      <section className="center">
        <Viewer3D mode={mode} />
        <WalkBar />
      </section>
      <InfoCard />
    </div>
  );
}
