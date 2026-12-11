
import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";
import {
  MapPin,
  Heart,
  GraduationCap,
  BriefcaseBusiness,
  Phone,
  Mail,
  Globe,
  User,
  Calendar,
  Eye,
  EyeOff,
  UserRound,
} from "lucide-react-native";

import api from "../Api/axios";

export default function BiodataDashboard({
  visibility = {},
  editVisibility,
  handleToggleVisibility,
  profile = {},
}) {
  const [loading, setLoading] = useState(true);
  const [bio, setBio] = useState(null);

  const fetchBiodata = useCallback(async () => {
    try {
      setLoading(true);

      const res = await api.get("/api/biodata/me");

      setBio(res.data);
    } catch (err) {
      console.log("Failed to fetch biodata:", err);
      setBio(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBiodata();
  }, [fetchBiodata]);

  if (loading) {
    return <Loader />;
  }

  if (!bio) {
    return (
      <View className="flex-1 items-center justify-center p-6 bg-[var(--bg-color)]">
        <UserRound size={40} color="#60A5FA" />

        <Text className="text-2xl font-bold text-[var(--text-color)] mt-4">
          No Biodata Added
        </Text>

        <Text className="mt-2 text-center text-[var(--text-color)] opacity-70">
          Your profile data will appear here once created.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-[var(--bg-color)]"
      contentContainerStyle={{
        padding: 16,
        paddingBottom: 40,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full gap-5">

        {/* PERSONAL INFORMATION */}
        <Section
          title="Personal Information"
          icon={<Calendar size={22} color="#60A5FA" />}
        >
          <InfoRow
            icon={<Heart size={17} color="#F472B6" />}
            label="Date of Birth"
            value={visibility.dob ? profile?.dob : "Hidden"}
            editable={editVisibility}
            onToggle={() => handleToggleVisibility("dob")}
            isVisible={visibility.dob}
          />

          <InfoRow
            icon={<MapPin size={17} color="#60A5FA" />}
            label="Location"
            value={visibility.location ? profile?.location : "Hidden"}
            editable={editVisibility}
            onToggle={() => handleToggleVisibility("location")}
            isVisible={visibility.location}
          />

          <InfoRow
            icon={<Mail size={17} color="#60A5FA" />}
            label="Email"
            value={visibility.email ? "Hidden" : profile?.email}
            editable={editVisibility}
            onToggle={() => handleToggleVisibility("email")}
            isVisible={visibility.email}
          />

          <InfoRow
            icon={<Phone size={17} color="#34D399" />}
            label="Phone"
            value={visibility.phone ? "Hidden" : profile?.phone}
            editable={editVisibility}
            onToggle={() => handleToggleVisibility("phone")}
            isVisible={visibility.phone}
          />

          <InfoRow
            icon={<User size={17} color="#A78BFA" />}
            label="Gender"
            value={visibility.gender ? profile?.gender : "Hidden"}
            editable={editVisibility}
            onToggle={() => handleToggleVisibility("gender")}
            isVisible={visibility.gender}
          />
        </Section>

        {/* BIO DATA */}
        {(bio.marital_status || bio.address || bio.state) && (
          <Section
            title="Bio Data"
            icon={<UserRound size={22} color="#60A5FA" />}
          >
            {bio.marital_status && (
              <InfoRow
                icon={<Heart size={17} color="#F472B6" />}
                label="Marital Status"
                value={bio.marital_status}
              />
            )}

            {bio.address && (
              <InfoRow
                icon={<MapPin size={17} color="#60A5FA" />}
                label="Address"
                value={bio.address}
              />
            )}

            {bio.state && (
              <InfoRow
                icon={<Globe size={17} color="#34D399" />}
                label="State"
                value={bio.state}
              />
            )}
          </Section>
        )}

        {/* EDUCATION */}
        {bio.educations?.length > 0 && (
          <Section
            title="Education"
            icon={<GraduationCap size={22} color="#60A5FA" />}
          >
            <View className="gap-3">
              {bio.educations.map((item) => (
                <View
                  key={item.id}
                  className="bg-black/20 p-4 rounded-2xl"
                >
                  <Text className="font-semibold text-base text-[var(--text-color)]">
                    {item.school}
                  </Text>

                  <Text className="text-sm opacity-70 text-[var(--text-color)] mt-1">
                    {item.course}
                  </Text>

                  {!!item.year && (
                    <View className="self-start mt-3 px-3 py-1 rounded-full bg-green-500/20">
                      <Text className="text-xs text-green-400">
                        {item.year}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </Section>
        )}

        {/* CAREER */}
        {bio.careers?.length > 0 && (
          <Section
            title="Career"
            icon={<BriefcaseBusiness size={22} color="#60A5FA" />}
          >
            <View className="gap-3">
              {bio.careers.map((item) => (
                <View
                  key={item.id}
                  className="bg-black/20 p-4 rounded-2xl"
                >
                  <Text className="font-semibold text-base text-[var(--text-color)]">
                    {item.company}
                  </Text>

                  <Text className="text-sm opacity-70 text-[var(--text-color)] mt-1">
                    {item.role}
                  </Text>

                  {!!item.duration && (
                    <View className="self-start mt-3 px-3 py-1 rounded-full bg-orange-500/20">
                      <Text className="text-xs text-orange-300">
                        {item.duration}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </Section>
        )}
      </View>
    </ScrollView>
  );
}

/* SECTION COMPONENT */

function Section({ title, icon, children }) {
  return (
    <View className="bg-white/10 border border-white/10 rounded-3xl p-5">
      <View className="flex-row items-center gap-3 mb-5">
        {icon}

        <Text className="text-lg font-bold text-[var(--text-color)]">
          {title}
        </Text>
      </View>

      {children}
    </View>
  );
}

/* INFORMATION ROW */

function InfoRow({
  icon,
  label,
  value,
  editable,
  onToggle,
  isVisible,
}) {
  return (
    <View className="flex-row items-start gap-3 mb-5 mt-2">
      <View className="bg-white/10 p-2 rounded-xl">
        {icon}
      </View>

      <View className="flex-1">
        <Text className="text-xs text-[var(--text-color)] opacity-70">
          {label}
        </Text>

        <Text className="font-medium text-[var(--text-color)] mt-1">
          {value || "Not added"}
        </Text>
      </View>

      {editable && (
        <Pressable
          onPress={onToggle}
          className="p-2"
          hitSlop={8}
        >
          {isVisible ? (
            <Eye size={21} color="#22C55E" />
          ) : (
            <EyeOff size={21} color="#EF4444" />
          )}
        </Pressable>
      )}
    </View>
  );
}

/* LOADING COMPONENT */

function Loader() {
  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ padding: 16 }}
    >
      <View className="bg-gray-500/20 border border-white/10 rounded-3xl p-5">
        <View className="flex-row items-center gap-3 mb-6">
          <View className="w-12 h-12 rounded-2xl bg-white/10" />

          <View className="h-5 w-40 rounded bg-white/10" />
        </View>

        <View className="gap-6">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <View
              key={item}
              className="flex-row items-start gap-3"
            >
              <View className="w-10 h-10 rounded-xl bg-white/10" />

              <View className="flex-1 gap-2">
                <View className="h-3 w-24 rounded bg-white/10" />
                <View className="h-4 w-full rounded bg-white/10" />
                <View className="h-4 w-4/5 rounded bg-white/10" />
              </View>
            </View>
          ))}
        </View>
      </View>

      <View className="absolute inset-0 items-center justify-center">
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    </ScrollView>
  );
}
