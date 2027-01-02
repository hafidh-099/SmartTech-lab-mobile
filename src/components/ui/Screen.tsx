import type { PropsWithChildren, ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type ScrollViewProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface ScreenProps extends PropsWithChildren {
  scroll?: boolean;
  keyboard?: boolean;
  contentContainerStyle?: ScrollViewProps["contentContainerStyle"];
  refreshControl?: ScrollViewProps["refreshControl"];
  className?: string;
  header?: ReactNode;
}

export function Screen({
  children,
  scroll = false,
  keyboard = false,
  contentContainerStyle,
  refreshControl,
  className = "",
  header,
}: ScreenProps) {
  const content = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
      contentContainerStyle={[{ flexGrow: 1, padding: 20 }, contentContainerStyle]}
    >
      {header}
      {children}
    </ScrollView>
  ) : (
    <View className={`flex-1 p-5 ${className}`}>
      {header}
      {children}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      {keyboard ? (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}
