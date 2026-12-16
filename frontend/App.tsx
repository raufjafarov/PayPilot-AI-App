import "react-native-url-polyfill/auto";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Pilot } from "./src/Pilot";
export default function App() {
  return (
    <SafeAreaProvider>
      <Pilot />
    </SafeAreaProvider>
  );
}
