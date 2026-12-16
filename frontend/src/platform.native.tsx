import React from "react";
import {
  View,
  Text as NativeText,
  ScrollView,
  Pressable,
  TextInput,
  useColorScheme,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import type {
  PanelProps,
  TextProps,
  ActionProps,
  FieldProps,
} from "./platform.tsx";
import type { Vault } from "./model.ts";
import { chunked } from "./vault.ts";
const secure: Vault = {
  getItem: (k) => SecureStore.getItemAsync(k),
  setItem: (k, v) =>
    SecureStore.setItemAsync(k, v, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    }),
  removeItem: (k) => SecureStore.deleteItemAsync(k),
};
export const vault = chunked(secure);
export const authStorage = vault;
function usePalette() {
  return useColorScheme() === "dark"
    ? {
        bg: "#0b1120",
        card: "#172339",
        ink: "#f5f9ff",
        sub: "#bbc9db",
        a: "#94b7ff",
        good: "#62e6c2",
        warn: "#ffcb82",
      }
    : {
        bg: "#f2f5fc",
        card: "#fff",
        ink: "#0e2140",
        sub: "#485c78",
        a: "#134bb6",
        good: "#00715c",
        warn: "#944500",
      };
}
export function Panel({ children, kind = "stack" }: PanelProps) {
  const p = usePalette();
  if (kind === "page")
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 80 }}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  const card = kind === "panel" || kind === "hero",
    row = ["nav", "row", "head", "brand", "bar"].includes(kind);
  return (
    <View
      style={{
        flexDirection: row ? "row" : "column",
        flexWrap: row ? "wrap" : "nowrap",
        gap: 10,
        alignItems: row ? "center" : "stretch",
        padding: card ? 16 : 0,
        borderRadius: 20,
        backgroundColor: card ? p.card : undefined,
      }}
    >
      {children}
    </View>
  );
}
export function Text({ children, kind = "body" }: TextProps) {
  const p = usePalette();
  return (
    <NativeText
      selectable
      style={{
        flexShrink: 1,
        fontSize:
          kind === "big"
            ? 32
            : kind === "title" || kind === "logo"
              ? 22
              : kind === "caption"
                ? 14
                : 16,
        fontWeight: kind === "body" || kind === "caption" ? "400" : "700",
        color:
          kind === "good"
            ? p.good
            : kind === "warn"
              ? p.warn
              : kind === "caption"
                ? p.sub
                : kind === "logo"
                  ? p.a
                  : p.ink,
      }}
    >
      {children}
    </NativeText>
  );
}
export function Action({
  label,
  press,
  active,
  primary,
  disabled,
}: ActionProps) {
  const p = usePalette();
  return (
    <Pressable
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active, disabled }}
      onPress={press}
      style={{
        minHeight: 46,
        padding: 12,
        justifyContent: "center",
        borderRadius: 14,
        backgroundColor: primary || active ? "#1854ca" : p.bg,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <NativeText
        style={{
          color: primary || active ? "white" : p.ink,
          fontWeight: "600",
        }}
      >
        {label}
      </NativeText>
    </Pressable>
  );
}
export function Field({
  label,
  value,
  set,
  numeric,
  secret,
  hint,
  multi,
}: FieldProps) {
  const p = usePalette();
  return (
    <View style={{ gap: 5, flexGrow: 1, flexShrink: 1, minWidth: 124 }}>
      <Text kind="caption">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        style={{
          padding: 12,
          minHeight: 48,
          borderRadius: 12,
          backgroundColor: p.bg,
          color: p.ink,
          fontSize: 17,
        }}
        keyboardType={numeric ? "decimal-pad" : "default"}
        multiline={multi}
        secureTextEntry={secret}
        maxLength={numeric ? 12 : multi ? 500000 : 500}
        value={value}
        placeholder={hint}
        placeholderTextColor={p.sub}
        onChangeText={set}
      />
    </View>
  );
}
