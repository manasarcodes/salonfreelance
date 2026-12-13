import "../global.css";
import { useEffect } from "react";
import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_500Medium,
  PlayfairDisplay_600SemiBold,
} from "@expo-google-fonts/playfair-display";
import { DMSans_400Regular, DMSans_500Medium, DMSans_700Bold } from "@expo-google-fonts/dm-sans";
import { SALON_THEME } from "@salon/theme";
import { AuthProvider } from "../src/context/AuthContext";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_500Medium,
    PlayfairDisplay_600SemiBold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <AuthProvider>
      <StatusBar style="dark" backgroundColor={SALON_THEME.palette.background} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: SALON_THEME.palette.background },
          headerTintColor: SALON_THEME.palette.ink,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: SALON_THEME.palette.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="services/[id]"
          options={{
            title: "Treatment Details",
            headerTitleStyle: {
              fontFamily: SALON_THEME.typography.mobileSerifMedium,
              fontSize: 18,
            },
          }}
        />
      </Stack>
    </AuthProvider>
  );
}
