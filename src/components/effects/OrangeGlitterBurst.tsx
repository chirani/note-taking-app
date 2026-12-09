import ParticleBurst from "@/components/effects/ParticleBurst";

/** Vivid orange tones that stay bright against both light and dark themes. */
const ORANGE_GLITTER_COLORS = ["#f97316", "#fb923c", "#fdba74"] as const;

const GLITTER_SHAPES = ["square", "circle"] as const;

export interface OrangeGlitterBurstProps {
  /** Called once every particle has finished moving. */
  onFinished?: () => void;
}

/** A quick glitter bomb: tiny orange sparkles exploding from screen center. */
const OrangeGlitterBurst: React.FC<OrangeGlitterBurstProps> = ({
  onFinished,
}) => (
  <ParticleBurst
    colors={ORANGE_GLITTER_COLORS}
    particleCount={56}
    minSize={2}
    maxSize={5}
    shapes={GLITTER_SHAPES}
    minDuration={700}
    maxDuration={1200}
    maxDelay={120}
    minSpin={180}
    maxSpin={540}
    origin="center"
    twinkle
    onFinished={onFinished}
  />
);

export default OrangeGlitterBurst;
