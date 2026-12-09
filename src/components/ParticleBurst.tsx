import { useEffect, useMemo } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

export type ParticleShape = "square" | "rect" | "circle";

/** Where a burst starts: raining in from the top, or exploding from the center. */
export type ParticleOrigin = "top" | "center";

const DEFAULT_SHAPES: readonly ParticleShape[] = ["square", "rect", "circle"];

interface Particle {
  id: number;
  /** Starting position, in pixels. */
  startLeft: number;
  startTop: number;
  /** Distance travelled from the start position, in pixels. */
  travelX: number;
  travelY: number;
  delay: number;
  duration: number;
  /** Total rotation in degrees; negative values spin the other way. */
  spin: number;
  size: number;
  color: string;
  shape: ParticleShape;
}

const randomBetween = (min: number, max: number) =>
  min + Math.random() * (max - min);

interface ParticleOptions {
  colors: readonly string[];
  particleCount: number;
  minSize: number;
  maxSize: number;
  shapes: readonly ParticleShape[];
  minDuration: number;
  maxDuration: number;
  maxDelay: number;
  maxDrift: number;
  minSpin: number;
  maxSpin: number;
  origin: ParticleOrigin;
  width: number;
  height: number;
}

const createParticles = ({
  colors,
  particleCount,
  minSize,
  maxSize,
  shapes,
  minDuration,
  maxDuration,
  maxDelay,
  maxDrift,
  minSpin,
  maxSpin,
  origin,
  width,
  height,
}: ParticleOptions): Particle[] => {
  // A center burst fills a circle around the middle of the screen.
  const maxRadius = Math.min(width, height) * 0.45;

  return Array.from({ length: particleCount }, (_, id) => {
    const size = randomBetween(minSize, maxSize);
    const common = {
      id,
      size,
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      delay: randomBetween(0, maxDelay),
      duration: randomBetween(minDuration, maxDuration),
      spin: randomBetween(minSpin, maxSpin) * (Math.random() < 0.5 ? -1 : 1),
    };

    if (origin === "center") {
      const angle = Math.random() * Math.PI * 2;
      const distance = randomBetween(maxRadius * 0.25, maxRadius);

      return {
        ...common,
        startLeft: width / 2 - size / 2,
        startTop: height / 2 - size / 2,
        travelX: Math.cos(angle) * distance,
        travelY: Math.sin(angle) * distance,
      };
    }

    return {
      ...common,
      startLeft: Math.random() * (width - 16),
      startTop: -40,
      travelX: randomBetween(-maxDrift, maxDrift),
      travelY: height + 80,
    };
  });
};

interface ParticleViewProps {
  particle: Particle;
  twinkle: boolean;
}

const ParticleView: React.FC<ParticleViewProps> = ({ particle, twinkle }) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(
        particle.delay,
        withTiming(1, {
          duration: particle.duration,
          easing: Easing.out(Easing.cubic),
        }),
      ),
    );
  }, [particle, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: twinkle
      ? interpolate(
          progress.value,
          [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1],
          [1, 0.35, 1, 0.4, 1, 0.85, 0],
        )
      : interpolate(progress.value, [0, 0.75, 1], [1, 1, 0]),
    transform: [
      {
        translateX: interpolate(progress.value, [0, 1], [0, particle.travelX]),
      },
      {
        translateY: interpolate(progress.value, [0, 1], [0, particle.travelY]),
      },
      {
        rotate: `${interpolate(progress.value, [0, 1], [0, particle.spin])}deg`,
      },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          left: particle.startLeft,
          top: particle.startTop,
          width: particle.size,
          height:
            particle.shape === "rect" ? particle.size * 1.8 : particle.size,
          borderRadius:
            particle.shape === "circle"
              ? particle.size / 2
              : particle.shape === "rect"
                ? 1
                : 0,
          backgroundColor: particle.color,
        },
        animatedStyle,
      ]}
    />
  );
};

export interface ParticleBurstProps {
  /** Fill colors picked at random for each particle. */
  colors: readonly string[];
  /** How many particles to draw. Defaults to 28. */
  particleCount?: number;
  /** Smallest particle edge in pixels. Defaults to 6. */
  minSize?: number;
  /** Largest particle edge in pixels. Defaults to 11. */
  maxSize?: number;
  /** Shapes to pick from. Defaults to squares, rectangles, and circles. */
  shapes?: readonly ParticleShape[];
  /** Shortest flight time in milliseconds. Defaults to 1400. */
  minDuration?: number;
  /** Longest flight time in milliseconds. Defaults to 2200. */
  maxDuration?: number;
  /** Longest delay before a particle starts moving. Defaults to 250ms. */
  maxDelay?: number;
  /** Furthest a raining particle drifts sideways, either way. Defaults to 70px. */
  maxDrift?: number;
  /** Slowest spin in degrees over the flight. Defaults to 360. */
  minSpin?: number;
  /** Fastest spin in degrees over the flight. Defaults to 1080. */
  maxSpin?: number;
  /**
   * Starts the particles at the top of the screen (`"top"`, the default) or
   * explodes them radially from the center (`"center"`).
   */
  origin?: ParticleOrigin;
  /** Pulses the opacity while moving so particles sparkle. Defaults to false. */
  twinkle?: boolean;
  /** Called once every particle has finished moving. */
  onFinished?: () => void;
}

/**
 * A decorative, full-screen particle effect. Rain falls from just above the
 * top edge with random drift and spin; a center burst explodes outward in a
 * circle. Particles can be made to twinkle for a glitter look. The overlay
 * never captures touches and is hidden from screen readers; when the system's
 * reduce-motion setting is on, nothing is rendered.
 */
const ParticleBurst: React.FC<ParticleBurstProps> = ({
  colors,
  particleCount = 28,
  minSize = 6,
  maxSize = 11,
  shapes = DEFAULT_SHAPES,
  minDuration = 1400,
  maxDuration = 2200,
  maxDelay = 250,
  maxDrift = 70,
  minSpin = 360,
  maxSpin = 1080,
  origin = "top",
  twinkle = false,
  onFinished,
}) => {
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();

  const particles = useMemo(
    () =>
      createParticles({
        colors,
        particleCount,
        minSize,
        maxSize,
        shapes,
        minDuration,
        maxDuration,
        maxDelay,
        maxDrift,
        minSpin,
        maxSpin,
        origin,
        width,
        height,
      }),
    [
      colors,
      particleCount,
      minSize,
      maxSize,
      shapes,
      minDuration,
      maxDuration,
      maxDelay,
      maxDrift,
      minSpin,
      maxSpin,
      origin,
      width,
      height,
    ],
  );

  const totalDuration = useMemo(
    () => Math.max(...particles.map(({ delay, duration }) => delay + duration)),
    [particles],
  );

  // Unmount through the parent once the last particle has landed.
  useEffect(() => {
    if (reduceMotion || !onFinished) return;

    const timeout = setTimeout(onFinished, totalDuration + 100);
    return () => clearTimeout(timeout);
  }, [onFinished, reduceMotion, totalDuration]);

  if (reduceMotion) return null;

  return (
    <View
      pointerEvents="none"
      style={styles.overlay}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {particles.map((particle) => (
        <ParticleView key={particle.id} particle={particle} twinkle={twinkle} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
    elevation: 10,
  },
  particle: {
    position: "absolute",
  },
});

export default ParticleBurst;
