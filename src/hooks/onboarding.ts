import { create } from "zustand";

interface OnboardingState {
  /**
   * `null` until the saved value is loaded from SQLite. `false` means the
   * user should be sent through the one-time onboarding flow.
   */
  completed: boolean | null;
  setCompleted: (completed: boolean) => void;
}

export const useOnboarding = create<OnboardingState>()((set) => ({
  completed: null,
  setCompleted: (completed) => set({ completed }),
}));
