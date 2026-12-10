
import React from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

const sections = [
  {
    icon: "shield-checkmark-outline",
    color: "#2563eb",
    title: "Information We Collect",
    paragraphs: [
      "We may collect information that you voluntarily provide when creating an account, posting jobs, applying for jobs, submitting advertisements, communicating with other users, or contacting our support team.",
    ],
    bullets: [
      "Name and email address.",
      "Phone number.",
      "Location information.",
      "Job profile information.",
      "Uploaded documents and media files.",
      "Products and advertisements submitted.",
      "Community and channel activities.",
    ],
  },
  {
    icon: "server-outline",
    color: "#16a34a",
    title: "How We Use Your Information",
    paragraphs: [
      "Your information is used to improve our services, provide support, maintain platform security and deliver a better experience.",
    ],
    bullets: [
      "Create and manage your account.",
      "Verify submitted profiles.",
      "Provide customer support.",
      "Prevent fraud and abuse.",
      "Improve our services.",
      "Review advertisements and sponsored content.",
      "Protect our users and communities.",
    ],
  },
  {
    icon: "cookie-outline",
    color: "#ca8a04",
    title: "Cookies & Analytics",
    paragraphs: [
      "We may use cookies and analytics technologies to understand how users interact with our platform.",
    ],
    bullets: [
      "Remember login sessions.",
      "Improve website performance.",
      "Understand user preferences.",
      "Provide relevant advertisements.",
      "Maintain security measures.",
    ],
  },
  {
    icon: "cash-check",
    color: "#059669",
    title: "Advertisements & Sponsored Content",
    paragraphs: [
      "All advertisements, sponsorships and promotional materials submitted to our platform are reviewed before approval.",
    ],
    bullets: [
      "Advertisements must comply with applicable laws and our policies.",
      "Fraudulent or misleading advertisements are prohibited.",
      "Adult, gambling and unlawful advertisements are not permitted.",
      "Sponsored content must clearly represent what is being offered.",
      "We reserve the right to remove or reject any advertisement that violates our policies.",
    ],
  },
  {
    icon: "briefcase-outline",
    color: "#4f46e5",
    title: "Job Profiles & Employment Services",
    paragraphs: [
      "Job Creator and Job Finder profiles are reviewed before approval.",
    ],
    bullets: [
      "Profiles may require verification.",
      "Fraudulent employment opportunities are prohibited.",
      "Fake job postings will be removed immediately.",
      "Users may be suspended for violating our employment policies.",
      "Profile approval is required before accessing certain job-related services.",
    ],
  },
  {
    icon: "chatbubbles-outline",
    color: "#9333ea",
    title: "Community, Channels & Posts",
    paragraphs: [
      "Users are responsible for the content they share within communities, channels, posts, reels and videos.",
    ],
    bullets: [
      "No harassment or bullying.",
      "No spam or misleading content.",
      "No hate speech.",
      "No illegal activities.",
      "Users may report inappropriate content.",
    ],
  },
  {
    icon: "lock-closed-outline",
    color: "#2563eb",
    title: "Data Security",
    paragraphs: [
      "We implement reasonable security measures to protect user information from unauthorized access, disclosure and misuse.",
      "While we strive to protect your information, no method of electronic transmission is completely secure.",
    ],
  },
  {
    icon: "person-circle-outline",
    color: "#16a34a",
    title: "User Responsibilities",
    bullets: [
      "Provide accurate information.",
      "Protect your account credentials.",
      "Respect other members of the platform.",
      "Avoid fraudulent or misleading activities.",
      "Comply with our policies and community guidelines.",
    ],
  },
  {
    icon: "warning-outline",
    color: "#dc2626",
    title: "Account Suspension & Termination",
    paragraphs: [
      "Accounts may be suspended or permanently banned when users engage in activities that violate our policies.",
    ],
    bullets: [
      "Fraudulent activities.",
      "Fake identities.",
      "Illegal services.",
      "Spam or abuse.",
      "Copyright infringement.",
      "Misleading advertisements.",
      "Repeated policy violations.",
    ],
  },
  {
    icon: "globe-outline",
    color: "#2563eb",
    title: "Third-Party Services",
    paragraphs: [
      "We may integrate trusted third-party services for payments, analytics, authentication, cloud storage and advertisements.",
      "These services maintain their own privacy policies and practices.",
    ],
  },
  {
    icon: "people-outline",
    color: "#16a34a",
    title: "Children's Privacy",
    paragraphs: [
      "Our services are not intended for children who are prohibited from creating accounts under applicable laws. We do not knowingly collect personal information from children without proper authorization.",
    ],
  },
];

const BulletList = ({ items = [] }) => (
  <View className="mt-3 gap-2">
    {items.map((item, index) => (
      <View key={index} className="flex-row items-start">
        <Text className="text-gray-700 dark:text-gray-300 mr-2">
          {"\u2022"}
        </Text>
        <Text className="flex-1 text-sm leading-6 text-gray-800 dark:text-gray-200">
          {item}
        </Text>
      </View>
    ))}
  </View>
);

const PolicySection = ({ section }) => (
  <View className="rounded-3xl border border-blue-300 p-4 shadow-sm bg-white dark:bg-gray-900">
    <View className="flex-row items-center gap-3 mb-4">
      <Ionicons
        name={section.icon}
        size={25}
        color={section.color}
      />

      <Text className="flex-1 text-lg font-bold text-gray-900 dark:text-white">
        {section.title}
      </Text>
    </View>

    {section.paragraphs?.map((paragraph, index) => (
      <Text
        key={index}
        className="text-sm leading-6 text-gray-800 dark:text-gray-200 mb-3"
      >
        {paragraph}
      </Text>
    ))}

    {section.bullets && (
      <BulletList items={section.bullets} />
    )}
  </View>
);

export default function PrivacyPolicy({
  onContactPress,
}) {
  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-gray-950"
      contentContainerClassName="px-4 py-8 pb-12"
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View className="border border-gray-300 dark:border-gray-700 rounded-xl p-4 mt-4 mb-4 shadow-sm">
        <Text className="text-center text-xl font-bold text-gray-900 dark:text-white">
          Privacy Policy
        </Text>

        <Text className="text-sm leading-7 text-center mt-4 text-gray-700 dark:text-gray-300">
          We are committed to protecting your privacy, promoting lawful and
          ethical services, and maintaining a safe and trusted environment for
          our users and community. This Privacy Policy explains how we collect,
          use, store, and safeguard your personal information when you use our
          platform.

          {"\n\n"}

          By accessing or using our services, you agree to the practices
          described in this policy. We collect only the information necessary
          to provide and improve our services, facilitate communication between
          users, enhance security, and comply with applicable legal obligations.

          {"\n\n"}

          We implement reasonable security measures to protect your data from
          unauthorized access, misuse, disclosure, or alteration. We are also
          committed to respecting your choices regarding your personal
          information and ensuring transparency in how your data is handled.

          {"\n\n"}

          Our goal is to foster a professional, secure, and inclusive platform
          where users can confidently engage with the services we provide. We
          encourage you to review this Privacy Policy carefully and contact us
          if you have any questions or concerns regarding your privacy.
        </Text>
      </View>

      {/* Ethical & Halal Policy */}
      <View className="bg-emerald-50 border border-emerald-200 rounded-3xl p-5 shadow-sm mb-4">
        <View className="flex-row items-center gap-3 mb-4">
          <Ionicons
            name="checkmark-circle"
            size={30}
            color="#059669"
          />

          <Text className="flex-1 text-xl font-bold text-emerald-700">
            Ethical & Halal Platform Policy
          </Text>
        </View>

        <Text className="text-sm leading-6 text-gray-900">
          Our platform promotes lawful, ethical and Halal services that
          support education, professional development and beneficial
          opportunities for our users. We reserve the right to reject, remove,
          suspend or permanently ban accounts, advertisements, products,
          communities or sponsored content that promote fraud, illegal
          activities, gambling, adult materials or other prohibited services.
        </Text>
      </View>

      {/* Policy Sections */}
      <View className="gap-3">
        {sections.map((section, index) => (
          <PolicySection
            key={index}
            section={section}
          />
        ))}
      </View>

      {/* Contact */}
      <View className="mt-4 rounded-3xl border border-blue-200 dark:border-blue-900 px-5 pt-6 pb-8 shadow-sm bg-white dark:bg-gray-900">
        <View className="flex-row items-center gap-3 mb-3">
          <Ionicons
            name="mail-outline"
            size={25}
            color="#2563eb"
          />

          <Text className="text-xl font-bold text-gray-900 dark:text-white">
            Contact Us
          </Text>
        </View>

        <Text className="text-sm leading-6 text-gray-800 dark:text-gray-300">
          If you have questions regarding this Privacy Policy,
          advertisements, sponsorships, account security or your personal
          information, please contact our support team through the platform's
          support page.
        </Text>

        <View className="items-end mt-5">
          <Pressable
            onPress={onContactPress}
            className="bg-black active:bg-gray-800 rounded-lg px-4 py-3"
          >
            <Text className="text-white font-semibold">
              Contact Us
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
