import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useTema } from "../tema";

export default function Layout() {
  const { c, modo } = useTema();
  return (
    <>
      <StatusBar style={modo === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />
    </>
  );
}
