import { useEffect, useMemo, useState } from "react";
import { Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Clock, Search } from "lucide-react-native";
import { SALON_THEME, formatCurrency } from "@salon/theme";
import type { Service } from "@salon/shared";
import { mobileApi } from "../../src/lib/api";
import { resolveSalonImage } from "../../src/lib/images";

const CATEGORIES = ["All", "Hair", "Skin", "Nails", "Makeup"];

export default function MobileServicesScreen() {
  const [services, setServices] = useState<Service[]>([]);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");

  useEffect(() => {
    mobileApi.getServices().then(setServices).catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    return services.filter((s) => {
      const catOk = category === "All" || s.category.toLowerCase() === category.toLowerCase();
      const q = query.trim().toLowerCase();
      const textOk =
        !q || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [services, category, query]);

  return (
    <SafeAreaView className="flex-1 bg-alabaster" edges={["top"]}>
      <ScrollView className="flex-1 px-6 py-5" showsVerticalScrollIndicator={false}>
        <Text className="text-bronze text-[10px] uppercase tracking-[2px] font-medium">
          Treatment Directory
        </Text>
        <Text
          style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
          className="text-3xl text-espresso mt-1 mb-4"
        >
          Services & Rituals
        </Text>

        {/* Search Input */}
        <View className="flex-row items-center bg-white border border-taupe rounded-full px-4 py-2.5 mb-4">
          <Search size={16} color={SALON_THEME.palette.bronze} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search hair, facial, nails..."
            placeholderTextColor="#9CA3AF"
            className="flex-1 ml-2.5 text-sm text-espresso"
          />
        </View>

        {/* Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                className={`px-4 py-2 rounded-full ${
                  active ? "bg-espresso" : "bg-surface border border-taupe"
                }`}
              >
                <Text
                  className={`text-xs uppercase tracking-widest font-medium ${
                    active ? "text-alabaster" : "text-muted"
                  }`}
                >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View className="space-y-4 pb-10">
          {filtered.map((svc) => (
            <Pressable
              key={svc.id}
              onPress={() => router.push(`/services/${svc.id}`)}
              className="bg-white border border-taupe rounded-2xl overflow-hidden"
            >
              <Image
                source={resolveSalonImage(svc.image_url)}
                className="w-full h-44"
                resizeMode="cover"
              />
              <View className="p-5 space-y-2">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] uppercase tracking-widest text-bronze font-medium">
                    {svc.category}
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <Clock size={12} color={SALON_THEME.palette.bronze} />
                    <Text className="text-xs text-muted">{svc.duration_minutes} min</Text>
                  </View>
                </View>
                <Text
                  style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                  className="text-xl text-espresso"
                >
                  {svc.name}
                </Text>
                <Text className="text-xs text-muted leading-5" numberOfLines={2}>
                  {svc.description}
                </Text>
                <View className="flex-row items-center justify-between pt-3 border-t border-taupe">
                  <Text className="text-base font-medium text-espresso">
                    From {formatCurrency(svc.price)}
                  </Text>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: "/book", params: { service: String(svc.id) } })
                    }
                    className="bg-espresso px-5 py-2 rounded-full"
                  >
                    <Text className="text-alabaster text-[11px] uppercase tracking-widest font-medium">
                      Book Now
                    </Text>
                  </Pressable>
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
