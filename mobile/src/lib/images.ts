import type { ImageSourcePropType } from "react-native";

const LOCAL_ASSETS: Record<string, ImageSourcePropType> = {
  "/images/hero-editorial.jpg": require("../../assets/images/hero-editorial.jpg"),
  "/images/service-hair.jpg": require("../../assets/images/service-hair.jpg"),
  "/images/service-skin.jpg": require("../../assets/images/service-skin.jpg"),
  "/images/service-nails.jpg": require("../../assets/images/service-nails.jpg"),
  "/images/service-makeup.jpg": require("../../assets/images/service-makeup.jpg"),
  "/images/gallery-transform.jpg": require("../../assets/images/gallery-transform.jpg"),
  "/images/stylist-1.jpg": require("../../assets/images/stylist-1.jpg"),
  "/images/stylist-2.jpg": require("../../assets/images/stylist-2.jpg"),
  "/images/stylist-3.jpg": require("../../assets/images/stylist-3.jpg"),
};

export function resolveSalonImage(
  pathOrUrl: string | undefined | null,
  fallbackKey: keyof typeof LOCAL_ASSETS = "/images/service-hair.jpg"
): ImageSourcePropType {
  if (pathOrUrl && LOCAL_ASSETS[pathOrUrl]) {
    return LOCAL_ASSETS[pathOrUrl];
  }
  if (pathOrUrl && pathOrUrl.startsWith("http")) {
    return { uri: pathOrUrl };
  }
  return LOCAL_ASSETS[fallbackKey];
}
