import type { Mode } from "../theme";
import { Viewer3D } from "./Viewer3D";
import { WalkBar } from "./WalkBar";
import "./Stage.css";

export function Stage({ mode }: { mode: Mode }) {
  return (
    <div className="stage">
      <section className="center">
        <Viewer3D mode={mode} />
        <WalkBar />
      </section>
    </div>
  );
}
