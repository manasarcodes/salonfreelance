import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowRight, CheckCircle2, Clock, ShieldCheck } from "lucide-react-native";
import { SALON_THEME, formatCurrency } from "@salon/theme";
import type { ServiceDetail } from "@salon/shared";
import { mobileApi } from "../../src/lib/api";
import { resolveSalonImage } from "../../src/lib/images";

export default function MobileServiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [service, setService] = useState<ServiceDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    mobileApi
      .getServiceDetail(Number(id))
      .then(setService)
      .catch((e) => setError(e instanceof Error ? e.message : "Service unavailable"));
  }, [id]);

  if (error) {
    return (
      <View className="flex-1 bg-alabaster items-center justify-center p-6">
        <Text className="text-espresso text-lg">{error}</Text>
      </View>
    );
  }

  if (!service) {
    return (
      <View className="flex-1 bg-alabaster items-center justify-center">
        <Text className="text-muted text-sm">Loading treatment...</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-alabaster" showsVerticalScrollIndicator={false}>
      <Image
        source={resolveSalonImage(service.image_url)}
        className="w-full h-80"
        resizeMode="cover"
      />
      <View className="p-6 space-y-5">
        <View>
          <Text className="text-xs uppercase tracking-widest text-bronze font-medium">
            {service.category} Ritual
          </Text>
          <Text
            style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
            className="text-3xl text-espresso mt-1"
          >
            {service.name}
          </Text>
          <Text className="text-base font-medium text-espresso mt-2">
            From {formatCurrency(service.price)} ·{" "}
            <Text className="text-muted font-normal">{service.duration_minutes} min</Text>
          </Text>
        </View>

        <Text className="text-sm text-muted leading-6">{service.description}</Text>

        <View className="bg-surface border border-taupe rounded-2xl p-4 space-y-2.5">
          <View className="flex-row items-center gap-2">
            <Clock size={15} color={SALON_THEME.palette.bronze} />
            <Text className="text-xs text-espresso">
              Dedicated {service.duration_minutes}-minute private suite session
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <ShieldCheck size={15} color={SALON_THEME.palette.bronze} />
            <Text className="text-xs text-espresso">
              Autoclave sterilization & clean botanical formulations
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <CheckCircle2 size={15} color={SALON_THEME.palette.bronze} />
            <Text className="text-xs text-espresso">
              Server-verified pricing with zero hidden fees
            </Text>
          </View>
        </View>

        <View className="space-y-3">
          <Text className="text-xs uppercase tracking-widest text-muted font-medium">
            Assigned Specialists ({service.stylists.length})
          </Text>
          {service.stylists.map((st) => (
            <Pressable
              key={st.id}
              onPress={() =>
                router.push({
                  pathname: "/book",
                  params: { service: String(service.id), stylist: String(st.id) },
                })
              }
              className="flex-row items-center gap-3 bg-white border border-taupe rounded-2xl p-3"
            >
              <Image
                source={resolveSalonImage(st.avatar_url, "/images/stylist-1.jpg")}
                className="w-12 h-12 rounded-full"
                resizeMode="cover"
              />
              <View className="flex-1">
                <Text className="text-sm font-medium text-espresso">{st.name}</Text>
                <Text className="text-xs text-muted">{st.specialty}</Text>
              </View>
              <ArrowRight size={15} color={SALON_THEME.palette.bronze} />
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={() =>
            router.push({ pathname: "/book", params: { service: String(service.id) } })
          }
          className="bg-espresso rounded-full py-4 flex-row items-center justify-center gap-2 mt-2"
        >
          <Text className="text-alabaster text-xs uppercase tracking-widest font-medium">
            Book Now
          </Text>
          <ArrowRight size={14} color="#FAF8F5" />
        </Pressable>
      </View>
    </ScrollView>
  );
}
