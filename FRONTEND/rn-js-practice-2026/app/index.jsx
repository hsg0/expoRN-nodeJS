import { useEffect } from "react";
import { Image, View } from "react-native";
import { useRouter } from "expo-router";
import colorTheme from "../extra/colorTheme";

export default function Index() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/(tabs)");
    }, 1000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: colorTheme.background,
      }}
    >
      <Image
        source={require("../assets/images/imageIconandLogo.png")}
        style={{ width: 220, height: 220, resizeMode: "contain" }}
      />
    </View>
  );
}
