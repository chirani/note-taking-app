// hooks/use-sound.ts

import { useAudioPlayer } from "expo-audio";

const sounds = {
  click: require("@/assets/sounds/click.mp3"),
  success: require("@/assets/sounds/success.mp3"),
  error: require("@/assets/sounds/error.mp3"),
  confetti: require("@/assets/sounds/confetti.mp3"),
};

type SoundName = keyof typeof sounds;

export function useSoundEffect() {
  const clickPlayer = useAudioPlayer(sounds.click);
  const successPlayer = useAudioPlayer(sounds.success);
  const errorPlayer = useAudioPlayer(sounds.error);
  const confettiPlayer = useAudioPlayer(sounds.confetti);

  const play = (sound: SoundName) => {
    const players = {
      click: clickPlayer,
      success: successPlayer,
      error: errorPlayer,
      confetti: confettiPlayer,
    };

    const player = players[sound];

    player.seekTo(0);
    player.play();
  };

  return { play };
}
