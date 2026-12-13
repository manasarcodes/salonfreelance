import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Award, Calendar, CheckCircle2, Gift, LogOut, Shield } from "lucide-react-native";
import { SALON_THEME, formatCurrency } from "@salon/theme";
import { phoneLoginSchema, registerSchema } from "@salon/shared";
import type { AnalyticsReport, Booking, GiftCard, LoyaltySummary } from "@salon/shared";
import { mobileApi } from "../../src/lib/api";
import { useAuth } from "../../src/context/AuthContext";

export default function MobilePortalScreen() {
  const { user, login, register, logout, loading } = useAuth();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<"visits" | "loyalty" | "gifts" | "studio">("visits");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null);
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [adminReport, setAdminReport] = useState<AnalyticsReport | null>(null);
  const [adminAppts, setAdminAppts] = useState<Booking[]>([]);
  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const [gcRecipient, setGcRecipient] = useState("");
  const [gcAmount, setGcAmount] = useState(1500);
  const [gcCodeCheck, setGcCodeCheck] = useState("");
  const [gcBalanceText, setGcBalanceText] = useState("");

  const loadData = async () => {
    if (!user) return;
    try {
      const [b, l, g] = await Promise.all([
        mobileApi.getMyBookings(),
        mobileApi.getLoyalty(),
        mobileApi.getMyGiftCards(),
      ]);
      setBookings(b);
      setLoyalty(l);
      setGiftCards(g);
      if (user.role === "admin" || user.role === "staff") {
        const [rep, allAppts] = await Promise.all([
          mobileApi.getAdminReports(),
          mobileApi.getAdminAppointments("all"),
        ]);
        setAdminReport(rep);
        setAdminAppts(allAppts);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleAuth = async () => {
    setAuthError("");
    try {
      if (authMode === "login") {
        const parsed = phoneLoginSchema.safeParse({ phone, password });
        if (!parsed.success) {
          setAuthError(parsed.error.issues[0]?.message || "Invalid phone number or password");
          return;
        }
        await login({ phone: phone.trim(), password });
      } else {
        const parsed = registerSchema.safeParse({ name, phone, password });
        if (!parsed.success) {
          setAuthError(parsed.error.issues[0]?.message || "Please complete all fields");
          return;
        }
        await register({
          name: name.trim(),
          phone: phone.trim(),
          password,
          marketing_consent: true,
        });
      }
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : "Authentication failed");
    }
  };

  const handleCancel = async (id: number) => {
    setMsg("");
    setErrMsg("");
    try {
      await mobileApi.updateBookingStatus(id, "cancelled");
      setMsg("Appointment cancelled.");
      await loadData();
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : "Cannot cancel");
    }
  };

  const handleRedeem = async (points: number, rewardName: string) => {
    setMsg("");
    setErrMsg("");
    try {
      const updated = await mobileApi.redeemLoyalty(points, rewardName);
      setLoyalty(updated);
      setMsg(`Redeemed ${rewardName}!`);
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : "Redemption failed");
    }
  };

  const handleBuyGiftCard = async () => {
    if (!gcRecipient.includes("@")) return;
    setMsg("");
    try {
      const created = await mobileApi.purchaseGiftCard(gcRecipient.trim(), gcAmount);
      setGiftCards((p) => [created, ...p]);
      setGcRecipient("");
      setMsg(`Issued ${created.code}`);
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : "Purchase failed");
    }
  };

  const handleCheckGc = async () => {
    if (!gcCodeCheck.trim()) return;
    try {
      const res = await mobileApi.checkGiftCardBalance(gcCodeCheck.trim());
      setGcBalanceText(`${res.code}: ${formatCurrency(res.remaining_balance)} remaining`);
    } catch {
      setGcBalanceText("Code not found");
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-alabaster items-center justify-center">
        <Text className="text-muted text-sm">Loading portal...</Text>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView className="flex-1 bg-alabaster" edges={["top"]}>
        <ScrollView className="flex-1 px-6 py-8">
          <View className="bg-white border border-taupe rounded-3xl p-6 space-y-4">
            <Text className="text-bronze text-[10px] uppercase tracking-[2px] text-center font-medium">
              Private Access
            </Text>
            <Text
              style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
              className="text-3xl text-espresso text-center"
            >
              {authMode === "login" ? "Client Portal" : "Create Account"}
            </Text>

            {authError ? (
              <View className="p-3 rounded-xl bg-red-50 border border-red-200">
                <Text className="text-xs text-red-700">{authError}</Text>
              </View>
            ) : null}

            {authMode === "register" && (
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Full Name"
                className="bg-alabaster border border-taupe rounded-xl px-4 py-3 text-sm"
              />
            )}

            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="Phone Number (+91 98201 44120)"
              className="bg-alabaster border border-taupe rounded-xl px-4 py-3 text-sm"
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="give ur own password"
              className="bg-alabaster border border-taupe rounded-xl px-4 py-3 text-sm"
            />

            <Pressable onPress={handleAuth} className="bg-espresso rounded-full py-4 items-center">
              <Text className="text-alabaster text-xs uppercase tracking-widest font-medium">
                {authMode === "login" ? "Sign In" : "Register"}
              </Text>
            </Pressable>

            <Pressable onPress={() => setAuthMode(authMode === "login" ? "register" : "login")}>
              <Text className="text-xs text-center text-muted underline">
                {authMode === "login"
                  ? "New guest? Create account"
                  : "Already registered? Sign in"}
              </Text>
            </Pressable>

            <View className="pt-4 border-t border-taupe space-y-2">
              <Text className="text-[10px] uppercase tracking-widest text-bronze text-center">
                Quick Demo Client Fill
              </Text>
              <Pressable
                onPress={() => {
                  setAuthMode("login");
                  setPhone("9820144120");
                  setPassword("ClientPass!23");
                }}
                className="bg-surface py-2.5 rounded-xl items-center"
              >
                <Text className="text-xs text-espresso">Fill Demo Client (9820144120)</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-alabaster" edges={["top"]}>
      <ScrollView className="flex-1 px-6 py-5" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center justify-between mb-4">
          <View>
            <Text className="text-bronze text-[10px] uppercase tracking-[2px]">
              {user.role.toUpperCase()}
            </Text>
            <Text
              style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
              className="text-2xl text-espresso"
            >
              {user.name}
            </Text>
          </View>
          <Pressable
            onPress={logout}
            className="flex-row items-center gap-1.5 px-3.5 py-2 rounded-full border border-taupe"
          >
            <LogOut size={13} color={SALON_THEME.palette.ink} />
            <Text className="text-[11px] uppercase tracking-wider text-espresso">Sign out</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
        >
          {[
            { id: "visits", label: "Visits", icon: Calendar },
            { id: "loyalty", label: "Loyalty", icon: Award },
            { id: "gifts", label: "Gift Cards", icon: Gift },
            ...(user.role === "admin" || user.role === "staff"
              ? [{ id: "studio", label: "Studio", icon: Shield }]
              : []),
          ].map((item) => {
            const active = tab === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setTab(item.id as typeof tab)}
                className={`px-4 py-2 rounded-full ${
                  active ? "bg-espresso" : "bg-surface border border-taupe"
                }`}
              >
                <Text
                  className={`text-xs uppercase tracking-wider ${
                    active ? "text-alabaster" : "text-muted"
                  }`}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {msg ? (
          <View className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <Text className="text-xs text-emerald-800">{msg}</Text>
          </View>
        ) : null}
        {errMsg ? (
          <View className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200">
            <Text className="text-xs text-red-700">{errMsg}</Text>
          </View>
        ) : null}

        {tab === "visits" && (
          <View className="space-y-3 pb-10">
            {bookings.map((b) => (
              <View key={b.id} className="bg-white border border-taupe rounded-2xl p-4 space-y-2">
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-bronze font-medium">{b.booking_ref}</Text>
                  <Text className="text-[10px] uppercase tracking-wider bg-surface px-2.5 py-1 rounded-full">
                    {b.status}
                  </Text>
                </View>
                <Text
                  style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                  className="text-lg text-espresso"
                >
                  {b.service_names.join(" + ")}
                </Text>
                <Text className="text-xs text-muted">
                  with {b.staff_name} · {formatCurrency(b.total_price)}
                </Text>
                <Text className="text-xs text-espresso">
                  {new Date(b.start_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </Text>
                {(b.status === "pending" || b.status === "confirmed") && (
                  <Pressable
                    onPress={() => handleCancel(b.id)}
                    className="self-start mt-1 px-4 py-1.5 rounded-full border border-red-200"
                  >
                    <Text className="text-[11px] text-red-700">Cancel Booking</Text>
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === "loyalty" && loyalty && (
          <View className="space-y-4 pb-10">
            <View className="bg-espresso rounded-3xl p-6 space-y-2">
              <Text className="text-bronze text-[10px] uppercase tracking-widest">Current Tier</Text>
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-3xl text-alabaster"
              >
                {loyalty.tier}
              </Text>
              <Text className="text-2xl text-bronze font-medium">{loyalty.total_points} pts</Text>
              <Text className="text-xs text-taupe">
                {loyalty.next_tier
                  ? `${loyalty.points_to_next_tier} pts to ${loyalty.next_tier}`
                  : "Top Atelier tier unlocked"}
              </Text>
            </View>

            <Pressable
              disabled={loyalty.total_points < 100}
              onPress={() => handleRedeem(100, "Botanical Scalp Elixir")}
              className={`rounded-2xl p-4 border ${
                loyalty.total_points >= 100 ? "bg-white border-taupe" : "bg-surface opacity-50 border-taupe"
              }`}
            >
              <Text className="text-sm font-medium text-espresso">
                Redeem 100 pts → Botanical Scalp Elixir
              </Text>
            </Pressable>
          </View>
        )}

        {tab === "gifts" && (
          <View className="space-y-4 pb-10">
            <View className="bg-white border border-taupe rounded-2xl p-5 space-y-3">
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-xl text-espresso"
              >
                Send Gift Voucher
              </Text>
              <TextInput
                value={gcRecipient}
                onChangeText={setGcRecipient}
                placeholder="Recipient Email"
                autoCapitalize="none"
                className="bg-alabaster border border-taupe rounded-xl px-4 py-2.5 text-sm"
              />
              <View className="flex-row gap-2">
                {[1000, 2500, 5000].map((amt) => (
                  <Pressable
                    key={amt}
                    onPress={() => setGcAmount(amt)}
                    className={`flex-1 py-2 rounded-xl border items-center ${
                      gcAmount === amt ? "bg-espresso border-espresso" : "border-taupe"
                    }`}
                  >
                    <Text className={`text-xs ${gcAmount === amt ? "text-alabaster" : "text-espresso"}`}>
                      {formatCurrency(amt)}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Pressable onPress={handleBuyGiftCard} className="bg-bronze rounded-full py-3 items-center">
                <Text className="text-alabaster text-xs uppercase tracking-widest">
                  Issue Voucher
                </Text>
              </Pressable>
            </View>

            <View className="bg-surface border border-taupe rounded-2xl p-4 space-y-2">
              <Text className="text-xs font-medium text-espresso">Check Code Balance</Text>
              <View className="flex-row gap-2">
                <TextInput
                  value={gcCodeCheck}
                  onChangeText={setGcCodeCheck}
                  autoCapitalize="characters"
                  placeholder="GFT-LUXE-2026"
                  className="flex-1 bg-white border border-taupe rounded-xl px-3 py-2 text-xs"
                />
                <Pressable onPress={handleCheckGc} className="bg-espresso px-4 rounded-xl justify-center">
                  <Text className="text-alabaster text-xs">Check</Text>
                </Pressable>
              </View>
              {gcBalanceText ? <Text className="text-xs text-espresso">{gcBalanceText}</Text> : null}
            </View>

            {giftCards.map((gc) => (
              <View key={gc.id} className="bg-espresso rounded-2xl p-5 space-y-2">
                <View className="flex-row justify-between">
                  <Text className="text-[10px] uppercase tracking-widest text-bronze">Gift Card</Text>
                  <Text className="text-xs text-alabaster font-mono">{gc.code}</Text>
                </View>
                <Text
                  style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                  className="text-2xl text-alabaster"
                >
                  {formatCurrency(gc.remaining_balance)}
                </Text>
              </View>
            ))}
          </View>
        )}

        {tab === "studio" && adminReport && (
          <View className="space-y-4 pb-10">
            <View className="flex-row flex-wrap gap-2.5">
              {[
                { label: "Today", val: adminReport.kpis.today_appointments },
                { label: "Upcoming", val: adminReport.kpis.upcoming_bookings },
                { label: "Revenue", val: formatCurrency(adminReport.kpis.monthly_revenue) },
                { label: "Pending", val: adminReport.kpis.pending_approvals },
              ].map((k) => (
                <View key={k.label} className="w-[48%] bg-white border border-taupe rounded-2xl p-4">
                  <Text className="text-[10px] uppercase tracking-wider text-muted">{k.label}</Text>
                  <Text
                    style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                    className="text-2xl text-espresso mt-1"
                  >
                    {k.val}
                  </Text>
                </View>
              ))}
            </View>

            {adminAppts.slice(0, 10).map((ap) => (
              <View key={ap.id} className="bg-white border border-taupe rounded-2xl p-4 space-y-2">
                <Text className="text-xs text-bronze font-medium">
                  {ap.booking_ref} · {ap.status.toUpperCase()}
                </Text>
                <Text className="text-sm font-medium text-espresso">
                  {ap.customer_name} — {ap.service_names.join(" + ")}
                </Text>
                {(ap.status === "pending" || ap.status === "confirmed") && (
                  <Pressable
                    onPress={async () => {
                      await mobileApi.updateBookingStatus(ap.id, "completed");
                      await loadData();
                    }}
                    className="self-start bg-espresso px-4 py-1.5 rounded-full flex-row items-center gap-1"
                  >
                    <CheckCircle2 size={12} color="#FAF8F5" />
                    <Text className="text-alabaster text-[11px]">Mark Completed</Text>
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
