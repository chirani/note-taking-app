import { useOnboarding } from "@/hooks/onboarding";
import { Redirect } from "expo-router";

const IndexPage = () => {
  const completed = useOnboarding((state) => state.completed);

  // The status is restored before the navigator mounts, so the first screen can
  // be chosen directly with no intermediate loading route. Treat an unknown
  // status as completed to keep the fast path on the tabs.
  return <Redirect href={completed === false ? "/onboarding" : "/(tabs)"} />;
};

export default IndexPage;
