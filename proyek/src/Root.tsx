import { Composition } from "remotion";
import { FPS, FRAME, Iklan } from "./contoh/Iklan";

// Lembar gambarnya 1440x2560; render dengan --scale=0.75 untuk 1080x1920.
export const Root = () => <Composition id="Contoh" component={Iklan} width={1440} height={2560} fps={FPS} durationInFrames={FRAME} defaultProps={{ sampel: 24, kecil: 0.75 }} />;
