import MainTabbar from "@/components/MainTabbar";
import { useOnboarding } from "@/hooks/onboarding";
import { hideSplashOnce } from "@/lib/splash";
import { Tabs, useIsFocused } from "expo-router";
import { useEffect } from "react";

export default function TabLayout() {
  const isFocused = useIsFocused();
  const completed = useOnboarding((state) => state.completed);

  // The tabs may be mounted as the anchor underneath the index or onboarding
  // screen. Only lift the splash once they are focused and onboarding is done.
  // Wait two frames so the native tab screen has painted first; on Android the
  // splash returns to the window immediately, which can reveal a black frame.
  useEffect(() => {
    if (!isFocused || completed === false) return;

    let innerFrame = 0;
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(hideSplashOnce);
    });

    return () => {
      cancelAnimationFrame(outerFrame);
      cancelAnimationFrame(innerFrame);
    };
  }, [completed, isFocused]);

  return (
    <Tabs
      tabBar={(props) => <MainTabbar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Inbox" }} />
      <Tabs.Screen name="today" options={{ title: "Today" }} />
      <Tabs.Screen name="upcoming" options={{ title: "Upcoming" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
