import { useEffect, useMemo, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ArrowRight, Clock, MapPin, ShieldCheck, Sparkles, Star } from "lucide-react-native";
import { SALON_THEME, formatCurrency } from "@salon/theme";
import type { Review, Service, StaffMember } from "@salon/shared";
import { mobileApi } from "../../src/lib/api";
import { resolveSalonImage } from "../../src/lib/images";

export default function MobileHomeScreen() {
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [offerIdx, setOfferIdx] = useState(0);
  const [showBeforeMap, setShowBeforeMap] = useState<Record<number, boolean>>({});

  useEffect(() => {
    mobileApi.getServices().then(setServices).catch(() => {});
    mobileApi.getStaff().then(setStaff).catch(() => {});
    mobileApi.getPublicReviews(false).then(setReviews).catch(() => {});

    const timer = setInterval(() => {
      setOfferIdx((i) => (i + 1) % SALON_THEME.announcements.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const featuredServices = useMemo(() => {
    const cats = ["Hair", "Skin", "Nails", "Makeup"];
    const picked = cats
      .map((c) => services.find((s) => s.category.toLowerCase() === c.toLowerCase()))
      .filter((s): s is Service => Boolean(s));
    return picked.length ? picked : services.slice(0, 4);
  }, [services]);

  const galleryItems = useMemo(
    () => reviews.filter((r) => r.consent_gallery && r.after_image_url),
    [reviews]
  );

  return (
    <SafeAreaView className="flex-1 bg-alabaster" edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        {/* Announcement Banner */}
        <View className="bg-espresso px-4 py-2.5 flex-row items-center justify-center gap-2">
          <Sparkles size={13} color={SALON_THEME.palette.bronze} />
          <Text
            numberOfLines={1}
            className="text-alabaster text-[10px] uppercase tracking-widest flex-1 text-center"
          >
            {SALON_THEME.announcements[offerIdx]}
          </Text>
        </View>

        {/* Wordmark Header */}
        <View className="px-6 pt-5 pb-3 border-b border-taupe flex-row items-center justify-between">
          <Text
            style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
            className="text-espresso text-sm tracking-[3px]"
          >
            {SALON_THEME.brandWordmark}
          </Text>
          <Pressable
            onPress={() => router.push("/book")}
            className="bg-espresso px-4 py-2 rounded-full"
          >
            <Text className="text-alabaster text-[10px] uppercase tracking-widest font-medium">
              Book
            </Text>
          </Pressable>
        </View>

        {/* Hero Section */}
        <View className="px-6 py-7 space-y-5">
          <View className="self-start flex-row items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface border border-taupe">
            <Sparkles size={12} color={SALON_THEME.palette.bronze} />
            <Text className="text-bronze text-[10px] uppercase tracking-widest font-medium">
              Private Sanctuary · Indiranagar
            </Text>
          </View>

          <Text
            style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
            className="text-espresso text-4xl leading-tight"
          >
            {SALON_THEME.heroHeadline}
          </Text>

          <Text className="text-muted text-sm leading-6">{SALON_THEME.heroSubcopy}</Text>

          <View className="flex-row flex-wrap gap-3 pt-1">
            <Pressable
              onPress={() => router.push("/book")}
              className="bg-espresso px-6 py-3.5 rounded-full flex-row items-center gap-2"
            >
              <Text className="text-alabaster text-xs uppercase tracking-widest font-medium">
                Book Appointment
              </Text>
              <ArrowRight size={14} color="#FAF8F5" />
            </Pressable>
            <Pressable
              onPress={() => router.push("/quiz")}
              className="border border-espresso/30 px-5 py-3.5 rounded-full"
            >
              <Text className="text-espresso text-xs uppercase tracking-widest font-medium">
                Consultation Quiz
              </Text>
            </Pressable>
          </View>

          <View className="rounded-3xl overflow-hidden border border-taupe bg-surface h-80 mt-2">
            <Image
              source={resolveSalonImage("/images/hero-editorial.jpg")}
              className="w-full h-full"
              resizeMode="cover"
            />
          </View>
        </View>

        {/* Featured Services */}
        <View className="py-6">
          <View className="px-6 flex-row items-end justify-between mb-4">
            <View>
              <Text className="text-bronze text-[10px] uppercase tracking-[2px] font-medium">
                Curated Rituals
              </Text>
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-espresso text-2xl mt-0.5"
              >
                Signature Treatments
              </Text>
            </View>
            <Pressable onPress={() => router.push("/services")}>
              <Text className="text-xs uppercase tracking-wider text-bronze underline">
                See All
              </Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24, gap: 14 }}
          >
            {featuredServices.map((svc) => (
              <Pressable
                key={svc.id}
                onPress={() => router.push(`/services/${svc.id}`)}
                className="w-60 bg-white rounded-2xl border border-taupe overflow-hidden"
              >
                <Image
                  source={resolveSalonImage(svc.image_url)}
                  className="w-full h-44"
                  resizeMode="cover"
                />
                <View className="p-4 space-y-2">
                  <Text className="text-[10px] uppercase tracking-widest text-bronze font-medium">
                    {svc.category}
                  </Text>
                  <Text
                    style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                    className="text-lg text-espresso"
                    numberOfLines={1}
                  >
                    {svc.name}
                  </Text>
                  <View className="flex-row items-center justify-between pt-2 border-t border-taupe">
                    <Text className="text-sm font-medium text-espresso">
                      From {formatCurrency(svc.price)}
                    </Text>
                    <View className="flex-row items-center gap-1">
                      <Clock size={12} color={SALON_THEME.palette.bronze} />
                      <Text className="text-xs text-muted">{svc.duration_minutes}m</Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Why Choose Us - 4 Pillars */}
        <View className="bg-surface border-y border-taupe px-6 py-8 space-y-4">
          <Text className="text-bronze text-[10px] uppercase tracking-[2px] font-medium">
            The Atelier Standard
          </Text>
          <Text
            style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
            className="text-2xl text-espresso"
          >
            Why Clients Choose Us
          </Text>
          <View className="space-y-3 pt-1">
            {SALON_THEME.whyChooseUs.map((p) => (
              <View key={p.title} className="bg-alabaster border border-taupe rounded-2xl p-4 space-y-1">
                <Text className="text-[10px] uppercase tracking-widest text-bronze font-medium">
                  {p.eyebrow}
                </Text>
                <Text
                  style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                  className="text-base text-espresso"
                >
                  {p.title}
                </Text>
                <Text className="text-xs text-muted leading-5">{p.description}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Our Experts */}
        <View className="py-8">
          <View className="px-6 mb-4">
            <Text className="text-bronze text-[10px] uppercase tracking-[2px] font-medium">
              Master Artists
            </Text>
            <Text
              style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
              className="text-2xl text-espresso mt-0.5"
            >
              Meet Our Experts
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24, gap: 14 }}
          >
            {staff.map((member) => (
              <View
                key={member.id}
                className="w-64 bg-white border border-taupe rounded-2xl overflow-hidden"
              >
                <Image
                  source={resolveSalonImage(member.avatar_url, "/images/stylist-1.jpg")}
                  className="w-full h-56"
                  resizeMode="cover"
                />
                <View className="p-4 space-y-2">
                  <Text className="text-[10px] uppercase tracking-widest text-bronze" numberOfLines={1}>
                    {member.specialty}
                  </Text>
                  <Text
                    style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                    className="text-xl text-espresso"
                  >
                    {member.name}
                  </Text>
                  <Text className="text-xs text-muted leading-4" numberOfLines={2}>
                    {member.bio}
                  </Text>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: "/book", params: { stylist: String(member.id) } })
                    }
                    className="mt-2 border border-espresso rounded-full py-2.5 items-center"
                  >
                    <Text className="text-[11px] uppercase tracking-widest text-espresso font-medium">
                      Book with {member.name.split(" ")[0]}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* Transformations & Reviews */}
        <View className="bg-espresso px-6 py-8 space-y-4">
          <Text className="text-bronze text-[10px] uppercase tracking-[2px] font-medium">
            Verified Transformations
          </Text>
          <Text
            style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
            className="text-2xl text-alabaster"
          >
            Before & After Gallery
          </Text>

          {galleryItems.map((item) => {
            const showBefore = !!showBeforeMap[item.id];
            const imgPath =
              showBefore && item.before_image_url ? item.before_image_url : item.after_image_url;
            return (
              <View
                key={item.id}
                className="bg-[#25201D] border border-[#3A332E] rounded-2xl overflow-hidden"
              >
                <View className="relative h-56">
                  <Image
                    source={resolveSalonImage(imgPath, "/images/gallery-transform.jpg")}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                  <View className="absolute top-3 left-3 bg-espresso/80 px-3 py-1 rounded-full flex-row items-center gap-1">
                    <ShieldCheck size={12} color={SALON_THEME.palette.bronze} />
                    <Text className="text-[10px] text-alabaster uppercase tracking-wider">
                      Consent Verified
                    </Text>
                  </View>
                  {item.before_image_url && item.before_image_url !== item.after_image_url && (
                    <Pressable
                      onPress={() =>
                        setShowBeforeMap((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className="absolute bottom-3 right-3 bg-alabaster px-3 py-1.5 rounded-full"
                    >
                      <Text className="text-[10px] uppercase tracking-wider text-espresso font-medium">
                        {showBefore ? "View After" : "Compare Before"}
                      </Text>
                    </Pressable>
                  )}
                </View>
                <View className="p-4 space-y-1.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-[10px] uppercase tracking-widest text-bronze">
                      {item.service_category} Ritual
                    </Text>
                    <View className="flex-row gap-0.5">
                      {Array.from({ length: item.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          size={11}
                          color={SALON_THEME.palette.bronze}
                          fill={SALON_THEME.palette.bronze}
                        />
                      ))}
                    </View>
                  </View>
                  <Text className="text-xs text-taupe leading-5">“{item.comment}”</Text>
                  <Text className="text-[11px] text-taupe/60">— {item.customer_name}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Location & Contact */}
        <View className="px-6 py-8 space-y-4">
          <Text className="text-bronze text-[10px] uppercase tracking-[2px] font-medium">
            Visit Flagship
          </Text>
          <Text
            style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
            className="text-2xl text-espresso"
          >
            Location & Hours
          </Text>
          <View className="bg-surface border border-taupe rounded-2xl p-5 space-y-3">
            <View className="flex-row items-start gap-2.5">
              <MapPin size={16} color={SALON_THEME.palette.bronze} />
              <View className="flex-1">
                <Text className="text-sm font-medium text-espresso">
                  {SALON_THEME.contact.addressLine1}
                </Text>
                <Text className="text-xs text-muted">{SALON_THEME.contact.addressLine2}</Text>
              </View>
            </View>
            {SALON_THEME.contact.hours.map((h) => (
              <View key={h.days} className="flex-row justify-between pt-2 border-t border-taupe">
                <Text className="text-xs font-medium text-espresso">{h.days}</Text>
                <Text className="text-xs text-muted">{h.time}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
