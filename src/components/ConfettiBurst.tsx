import { useTheme } from "@/hooks/theme";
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

const PARTICLE_COUNT = 28;
const MAX_DELAY_MS = 250;
const MIN_FALL_MS = 1400;
const MAX_FALL_MS = 2200;

type ParticleShape = "square" | "rect" | "circle";

interface Particle {
  id: number;
  /** Horizontal start as a fraction of the screen width (0–1). */
  x: number;
  delay: number;
  duration: number;
  /** Horizontal offset travelled while falling, in pixels. */
  drift: number;
  /** Total rotation in degrees; negative values spin the other way. */
  spin: number;
  size: number;
  color: string;
  shape: ParticleShape;
}

const randomBetween = (min: number, max: number) =>
  min + Math.random() * (max - min);

const createParticles = (palette: readonly string[]): Particle[] =>
  Array.from({ length: PARTICLE_COUNT }, (_, id) => {
    const shapeRoll = Math.random();
    const shape: ParticleShape =
      shapeRoll < 0.4 ? "square" : shapeRoll < 0.75 ? "rect" : "circle";
    const size = randomBetween(6, 11);

    return {
      id,
      x: Math.random(),
      delay: randomBetween(0, MAX_DELAY_MS),
      duration: randomBetween(MIN_FALL_MS, MAX_FALL_MS),
      drift: randomBetween(-70, 70),
      spin: randomBetween(360, 1080) * (Math.random() < 0.5 ? -1 : 1),
      size,
      color: palette[Math.floor(Math.random() * palette.length)],
      shape,
    };
  });

interface ParticleViewProps {
  particle: Particle;
  width: number;
  height: number;
}

const ParticleView: React.FC<ParticleViewProps> = ({
  particle,
  width,
  height,
}) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(
        particle.delay,
        withTiming(1, {
          duration: particle.duration,
          easing: Easing.out(Easing.quad),
        }),
      ),
    );
  }, [particle, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.75, 1], [1, 1, 0]),
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [-40, height + 40]) },
      { translateX: interpolate(progress.value, [0, 1], [0, particle.drift]) },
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
          left: particle.x * (width - 16),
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

export interface ConfettiBurstProps {
  /** Called once every particle has fallen off the bottom of the screen. */
  onFinished?: () => void;
}

/**
 * A decorative, full-screen confetti burst. Particles fall from just above the
 * top edge with random drift and spin, using the active theme's accent colors.
 * The overlay never captures touches and is hidden from screen readers; when
 * the system's reduce-motion setting is on, nothing is rendered.
 */
const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ onFinished }) => {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();

  const palette = useMemo(
    () => [
      colors.colorPrimary,
      colors.colorSecondary,
      colors.colorAccent,
      colors.colorSuccess,
      colors.colorWarning,
      colors.colorInfo,
    ],
    [colors],
  );
  const particles = useMemo(() => createParticles(palette), [palette]);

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
        <ParticleView
          key={particle.id}
          particle={particle}
          width={width}
          height={height}
        />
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
    top: 0,
  },
});

export default ConfettiBurst;
