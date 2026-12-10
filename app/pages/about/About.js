
import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Pressable,
    StatusBar,
    Dimensions,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import FeatureSlider from "./FeatureSlider";

const { width } = Dimensions.get("window");

const slides = [
    {
        title: "Welcome to Islamic Path",
        desc: "Begin your journey of authentic Islamic learning built upon Quran and Sunnah. Explore structured lessons that guide you from foundational beliefs in Aqeedah, daily worship in Fiqh, understanding Hadith, and reflections from Tafsir — all designed to strengthen your connection with Allah step by step in a clear and practical way.",
        icon: "book-open-page-variant",
        color: "#059669",
    },
    {
        title: "Learn with Structured Courses",
        desc: "Access a complete learning system designed for students of all levels. Whether you are a beginner or advanced learner, our structured modules help you progress gradually through Islamic studies with clarity, proper understanding, and guided resources from trusted sources.",
        icon: "school",
        color: "#2563eb",
    },
    {
        title: "Shop Islamic Knowledge Resources",
        desc: "Discover a wide collection of authentic Islamic books, digital courses, lecture notes, and educational materials carefully selected to help you grow in knowledge. Every resource is aimed at improving your understanding of Deen and strengthening your daily practice of Islam.",
        icon: "shopping",
        color: "#1d4ed8",
    },
    {
        title: "Join a Living Community",
        desc: "Connect with a global community of students, teachers, and scholars where knowledge is shared, questions are answered, and meaningful discussions take place. Learn together in a respectful environment built for growth, unity, and mutual benefit in Islam.",
        icon: "chat-processing",
        color: "#9333ea",
    },
    {
        title: "Grow With Beneficial Content Every Day",
        desc: "Stay consistent in your Deen through daily reminders, Islamic content, learning challenges, and guided reflections. This platform helps you build discipline in worship, improve your character, and remain connected to your purpose as a Muslim.",
        icon: "star-four-points",
        color: "#ea580c",
    },
];

const sections = [
    {
        title: "Islam Path",
        desc: "A complete structured journey for learning authentic Islamic knowledge from basics of Aqeedah, Fiqh, Hadith, and Tafsir to advanced understanding of the Deen in a simple guided system.",
        icon: "book-open-page-variant",
        color: "#10b981",
        link: "IslamPath",
    },
    {
        title: "Online Market",
        desc: "Buy carefully selected Islamic books, digital courses, educational materials, and learning resources to strengthen your understanding of Islam.",
        icon: "shopping",
        color: "#3b82f6",
        link: "Shop",
    },
    {
        title: "Posts & Content",
        desc: "Read, share, and engage with authentic Islamic posts, reminders, articles, and beneficial knowledge shared by scholars and community members.",
        icon: "file-document",
        color: "#a855f7",
        link: "Posts",
    },
    {
        title: "Online Teaching",
        desc: "Join live lectures, Islamic classes, and structured online sessions with teachers, scholars, and mentors guiding you step-by-step.",
        icon: "video",
        color: "#ef4444",
        link: "Teaching",
    },
    {
        title: "Exams & Assignments",
        desc: "Test your understanding through quizzes, assignments, and structured assessments designed to improve your Islamic knowledge and retention.",
        icon: "school",
        color: "#eab308",
        link: "Exams",
    },
    {
        title: "Group Chat",
        desc: "Collaborate and discuss with study groups, classmates, and learning circles in a focused Islamic learning environment.",
        icon: "account-group",
        color: "#6366f1",
        link: "Groups",
    },
    {
        title: "Add Friends",
        desc: "Connect with fellow students, scholars, and learners to build meaningful educational and spiritual connections.",
        icon: "account-plus",
        color: "#06b6d4",
        link: "Friends",
    },
    {
        title: "Community Chat",
        desc: "Join an Islamic community where students, scholars, and seekers of knowledge come together to ask questions, share reminders, and grow spiritually with respect and guidance built upon Quran and Sunnah.",
        icon: "earth",
        color: "#f97316",
        link: "Community",
    },
];

const extraFeatures = [
    {
        title: "Daily Islamic Reminders",
        desc: "Receive beneficial daily reminders, Quran verses, Hadith, and motivational Islamic content that helps strengthen your Imaan and keep you connected to remembrance of Allah every single day.",
        icon: "bell",
        color: "#10b981",
    },
    {
        title: "Messages",
        desc: "Private messaging system for direct communication between students, teachers, and community members securely.",
        icon: "chat",
        color: "#ec4899",
    },
    {
        title: "Job Post & Finder",
        desc: "Create halal job listings as an employer or explore available jobs as a job seeker. Connect with trusted opportunities in the community.",
        icon: "briefcase",
        color: "#ef4444",
    },
    {
        title: "Halal Jobs",
        desc: "Post halal job opportunities or discover trusted jobs that match your skills and qualifications in a secure Islamic community.",
        icon: "briefcase-check",
        color: "#ef4444",
    },
    {
        title: "Job Post & Finder",
        desc: "Post jobs or find halal career opportunities based on your approved job profile.",
        icon: "briefcase",
        color: "#ef4444",
    },
    {
        title: "Passkeys & Secure Protection",
        desc: "Advanced account security with passkeys, encrypted authentication, and safe login systems designed to keep your Islamic Path account protected and secure from unauthorized access.",
        icon: "shield-check",
        color: "#06b6d4",
    },
    {
        title: "Smart Message Notifications",
        desc: "Get instant notifications for new messages, class updates, replies, assignments, community discussions, and important activities happening across the platform in real time.",
        icon: "lock",
        color: "#a855f7",
    },
    {
        title: "Daily Post Updates",
        desc: "Stay updated with daily beneficial Islamic posts, educational content, reflections, scholar reminders, and knowledge-sharing articles from the community and teachers.",
        icon: "star-four-points",
        color: "#f97316",
    },
];

const visionFeatures = [
    {
        title: "Authentic Islamic Learning",
        desc: "Providing structured Islamic knowledge based on Quran and Sunnah with clarity, proper understanding, and organized educational systems.",
        icon: "book-open-page-variant",
        color: "#10b981",
    },
    {
        title: "Global Islamic Community",
        desc: "Connecting Muslims from around the world through beneficial discussions, group learning, mentorship, and meaningful Islamic interaction.",
        icon: "account-group",
        color: "#06b6d4",
    },
    {
        title: "Modern Educational Experience",
        desc: "Combining modern technology with Islamic values to create interactive learning systems, assignments, communication, online classes, and spiritual development tools.",
        icon: "school",
        color: "#a855f7",
    },
];

const Icon = ({ name, size = 26, color = "#ffffff" }) => (
    <MaterialCommunityIcons name={name} size={size} color={color} />
);

function SectionCard({ item, onPress }) {
    return (
        <View className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 mb-4">
            <View className="flex-row items-start">
                <View
                    className="w-14 h-14 rounded-2xl items-center justify-center mr-4"
                    style={{ backgroundColor: item.color }}
                >
                    <Icon name={item.icon} size={27} />
                </View>

                <View className="flex-1">
                    <Text className="text-white text-lg font-bold">
                        {item.title}
                    </Text>

                    <Text className="text-gray-300 text-sm leading-6 mt-3">
                        {item.desc}
                    </Text>
                </View>
            </View>

            <TouchableOpacity
                onPress={onPress}
                className="self-end flex-row items-center mt-5 bg-white/10 border border-white/10 px-4 py-2 rounded-xl"
            >
                <Text className="text-emerald-400 font-semibold text-sm">
                    Explore
                </Text>
                <Ionicons
                    name="arrow-forward"
                    size={16}
                    color="#34d399"
                    style={{ marginLeft: 7 }}
                />
            </TouchableOpacity>
        </View>
    );
}

function ExtraFeatureCard({ item }) {
    return (
        <View className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 mb-4">
            <View
                className="w-14 h-14 rounded-2xl items-center justify-center"
                style={{ backgroundColor: `${item.color}25` }}
            >
                <Icon name={item.icon} color={item.color} size={28} />
            </View>

            <Text className="text-white text-lg font-bold mt-5">
                {item.title}
            </Text>

            <Text className="text-gray-300 text-sm leading-6 mt-3">
                {item.desc}
            </Text>
        </View>
    );
}

function VisionCard({ item }) {
    return (
        <View className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 mb-4">
            <View className="flex-row items-start">
                <View
                    className="w-14 h-14 rounded-2xl items-center justify-center mr-4"
                    style={{ backgroundColor: `${item.color}25` }}
                >
                    <Icon name={item.icon} color={item.color} size={28} />
                </View>

                <View className="flex-1">
                    <Text className="text-white font-bold text-base">
                        {item.title}
                    </Text>

                    <Text className="text-gray-300 text-sm leading-6 mt-2">
                        {item.desc}
                    </Text>
                </View>
            </View>
        </View>
    );
}

export default function About() {
    const navigation = useNavigation();

    const [active, setActive] = useState(0);
    const [showMore, setShowMore] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => {
            setActive((previous) => (previous + 1) % slides.length);
        }, 5000);

        return () => clearInterval(timer);
    }, []);

    const next = () => {
        setActive((previous) => (previous + 1) % slides.length);
    };

    const prev = () => {
        setActive((previous) =>
            (previous - 1 + slides.length) % slides.length
        );
    };

    const navigateTo = (screen) => {
        try {
            navigation.navigate(screen);
        } catch (error) {
            console.warn(`Navigation screen "${screen}" is not registered.`);
        }
    };

    const currentSlide = slides[active];

    return (
        <View className="flex-1 bg-[#101820]">
            <StatusBar
                backgroundColor="#101820"
                barStyle="light-content"
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 40 }}
            >
                {/* INTRO SLIDER */}
                <View className="h-[560px] bg-[#071b20] overflow-hidden justify-center">
                    {/* Decorative stars */}
                    <View className="absolute inset-0">
                        {Array.from({ length: 65 }).map((_, index) => {
                            const left = (index * 37 + 11) % 100;
                            const top = (index * 53 + 7) % 100;
                            const size = index % 4 === 0 ? 3 : 2;

                            return (
                                <View
                                    key={index}
                                    className="absolute rounded-full bg-white"
                                    style={{
                                        left: `${left}%`,
                                        top: `${top}%`,
                                        width: size,
                                        height: size,
                                        opacity: 0.25 + (index % 5) * 0.12,
                                    }}
                                />
                            );
                        })}
                    </View>

                    {/* Decorative moon */}
                    <View className="absolute top-14 right-8">
                        <View
                            className="w-24 h-24 rounded-full bg-yellow-100"
                            style={{
                                shadowColor: "#ffffff",
                                shadowOpacity: 0.6,
                                shadowRadius: 30,
                                elevation: 10,
                            }}
                        >
                            <View className="absolute top-0 left-7 w-24 h-24 rounded-full bg-[#071b20]" />
                        </View>
                    </View>

                    {/* Decorative glow */}
                    <View className="absolute bottom-10 left-[-45px] w-48 h-48 rounded-full bg-emerald-500/10" />
                    <View className="absolute top-36 right-[-50px] w-48 h-48 rounded-full bg-blue-500/10" />

                    <View className="px-7 items-center justify-center">
                        <View
                            className="w-16 h-16 rounded-2xl items-center justify-center mb-6"
                            style={{ backgroundColor: `${currentSlide.color}35` }}
                        >
                            <Icon
                                name={currentSlide.icon}
                                size={34}
                                color="#ffffff"
                            />
                        </View>

                        <Text className="text-white text-3xl font-black text-center leading-10">
                            {currentSlide.title}
                        </Text>

                        <Text className="text-gray-200 text-base text-center leading-7 mt-5">
                            {currentSlide.desc}
                        </Text>
                    </View>

                    {/* Slider controls */}
                    <TouchableOpacity
                        onPress={prev}
                        className="absolute left-3 top-1/2 bg-black/50 w-10 h-10 rounded-full items-center justify-center"
                    >
                        <Ionicons name="chevron-back" size={24} color="#fff" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={next}
                        className="absolute right-3 top-1/2 bg-black/50 w-10 h-10 rounded-full items-center justify-center"
                    >
                        <Ionicons name="chevron-forward" size={24} color="#fff" />
                    </TouchableOpacity>

                    {/* Slider dots */}
                    <View className="absolute bottom-7 self-center flex-row items-center gap-3">
                        {slides.map((_, index) => (
                            <Pressable
                                key={index}
                                onPress={() => setActive(index)}
                                className={`h-2 rounded-full ${
                                    index === active
                                        ? "w-7 bg-white"
                                        : "w-2 bg-white/40"
                                }`}
                            />
                        ))}
                    </View>
                </View>

                {/* HEADER */}
                <View className="mx-3 mt-5 mb-6 p-5 rounded-2xl bg-[#064e3b] border border-white/10 flex-row items-center justify-between">
                    <View className="flex-1">
                        <Text className="text-white text-2xl font-bold">
                            Islamic Path
                        </Text>
                        <Text className="text-gray-200 text-xs mt-2">
                            Learn • Connect • Trade • Acquire Knowledge
                        </Text>
                    </View>

                    <View className="flex-row items-center gap-3">
                        <Ionicons name="notifications-outline" size={23} color="#fff" />
                        <View className="w-9 h-9 rounded-full bg-emerald-400 items-center justify-center">
                            <Text className="text-white font-bold">I</Text>
                        </View>
                    </View>
                </View>

                {/* MAIN SECTIONS */}
                <View className="px-4">
                    <Text className="text-white text-2xl font-black mb-5">
                        Explore Islamic Path
                    </Text>

                    {sections.map((item, index) => (
                        <SectionCard
                            key={index}
                            item={item}
                            onPress={() => navigateTo(item.link)}
                        />
                    ))}
                </View>

                {/* SEE MORE */}
                <TouchableOpacity
                    onPress={() => setShowMore(!showMore)}
                    className="self-center flex-row items-center justify-center gap-3 px-7 py-4 rounded-2xl bg-emerald-600 mt-5"
                >
                    <Text className="text-white font-bold">
                        {showMore ? "Hide Features" : "See More Features"}
                    </Text>

                    <Ionicons
                        name={showMore ? "chevron-up" : "chevron-down"}
                        size={20}
                        color="#ffffff"
                    />
                </TouchableOpacity>

                {/* EXTRA FEATURES */}
                {showMore && (
                    <View className="mx-4 mt-8 p-5 rounded-[28px] border border-white/10 bg-white/[0.04]">
                        <Text className="text-white text-2xl font-black text-center">
                            More Powerful Features
                        </Text>

                        <Text className="text-gray-300 text-sm text-center leading-6 mt-4 mb-7">
                            Islamic Path provides modern tools and beneficial systems designed to improve learning, communication, security, reminders, and spiritual growth in one complete platform.
                        </Text>

                        {extraFeatures.map((item, index) => (
                            <ExtraFeatureCard key={index} item={item} />
                        ))}
                    </View>
                )}

                {/* FEATURE SLIDER */}
                <View className="mt-8">
                    <FeatureSlider />
                </View>

                {/* FOUNDER SECTION */}
                <View className="mx-4 mt-10 p-6 rounded-[30px] border border-white/10 bg-[#17252b]">
                    <View className="items-center">
                        <View className="w-44 h-44 rounded-full border-4 border-emerald-500 items-center justify-center bg-[#0b1b20]">
                            <Text className="text-emerald-400 text-8xl font-black">
                                N
                            </Text>
                        </View>

                        <Text className="text-white text-2xl font-black text-center mt-6">
                            Sheriffuddeen Ibn Nuruddeen
                        </Text>

                        <Text className="text-emerald-400 text-xs font-bold text-center uppercase tracking-widest mt-3">
                            Founder • Visionary • Software Developer
                        </Text>
                    </View>

                    <View className="mt-7">
                        <Text className="text-gray-200 text-sm leading-7 font-medium italic mb-5">
                            Sheriffuddeen Ibn Nuruddeen is the visionary founder behind Islamic Path — a modern digital platform dedicated to making authentic Islamic learning more accessible, engaging, and spiritually beneficial for Muslims around the world. His work combines Islamic education with modern technology to create an environment where learning, communication, and community growth can exist together in one organized ecosystem.
                        </Text>

                        <Text className="text-gray-200 text-sm leading-7 font-medium italic mb-5">
                            Driven by a passion for beneficial knowledge, educational innovation, and software engineering, he developed Islamic Path to help Muslims strengthen their relationship with the Quran and Sunnah through structured lessons, interactive discussions, online teaching systems, community engagement, and Islamic resources designed for everyday practical learning.
                        </Text>

                        <Text className="text-gray-200 text-sm leading-7 font-medium italic">
                            His long-term mission is to build a trusted Islamic digital space that inspires growth in knowledge, worship, character, and unity among Muslims globally. Through creativity, dedication, and continuous development, he continues to expand the platform with tools that support meaningful learning experiences and positive online interaction rooted in authentic Islamic values.
                        </Text>
                    </View>

                    <View className="mt-10">
                        <View className="self-start flex-row items-center px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                            <View className="w-2 h-2 rounded-full bg-emerald-400 mr-2" />
                            <Text className="text-emerald-400 text-xs font-bold tracking-widest">
                                ABOUT THE PLATFORM
                            </Text>
                        </View>

                        <Text className="text-white text-3xl font-black leading-10 mt-6">
                            A Modern Platform Built For Islamic Learning & Spiritual Growth
                        </Text>

                        <Text className="text-gray-300 text-sm leading-7 font-medium italic mt-5">
                            Islamic Path was created with a clear purpose: to provide Muslims with a complete digital environment where authentic Islamic knowledge can be learned in an organized, engaging, and practical way. The platform is designed to combine education, community, communication, and spiritual development into a single experience that benefits learners of all levels.
                        </Text>

                        <Text className="text-gray-300 text-sm leading-7 font-medium italic mt-5">
                            Rather than focusing only on information delivery, Islamic Path aims to nurture understanding, consistency, and personal growth. Users can study structured Islamic subjects, join beneficial discussions, communicate with teachers and students, access educational resources, participate in assignments and exams, and stay connected to reminders that encourage daily improvement in worship and character.
                        </Text>

                        <Text className="text-gray-300 text-sm leading-7 font-medium italic mt-5">
                            The vision behind the platform is to bridge the gap between modern technology and authentic Islamic values by creating a safe, beneficial, and inspiring environment that supports Muslims in their journey of knowledge, discipline, unity, and spiritual excellence.
                        </Text>

                        {/* STATS */}
                        <View className="flex-row gap-3 mt-8">
                            <View className="flex-1 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                                <Text className="text-emerald-400 text-3xl font-black">
                                    24/7
                                </Text>
                                <Text className="text-gray-300 text-xs leading-5 mt-2">
                                    Continuous access to Islamic learning resources, discussions, and educational content.
                                </Text>
                            </View>

                            <View className="flex-1 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                                <Text className="text-emerald-400 text-3xl font-black">
                                    Global
                                </Text>
                                <Text className="text-gray-300 text-xs leading-5 mt-2">
                                    Designed to connect Muslims, students, and scholars from all around the world.
                                </Text>
                            </View>
                        </View>

                        <TouchableOpacity
                            onPress={() => navigateTo("Posts")}
                            className="self-start px-6 py-4 rounded-2xl bg-emerald-600 mt-8"
                        >
                            <Text className="text-white font-bold">
                                Explore Platform
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* WHY THE PLATFORM WAS CREATED */}
                <View className="mx-4 mt-10 rounded-[30px] overflow-hidden border border-white/10 bg-[#0f172a]">
                    <View className="p-5">
                        <Text className="text-emerald-400 text-center text-xs font-bold tracking-widest mt-5">
                            OUR PURPOSE
                        </Text>

                        <Text className="text-white text-3xl font-black text-center leading-10 mt-5">
                            Why Islamic Path{"\n"}
                            <Text className="text-emerald-400">
                                Was Created
                            </Text>
                        </Text>

                        <Text className="text-gray-300 text-sm leading-7 text-center font-medium italic mt-6">
                            Islamic Path was built to create a beneficial digital space where Muslims can learn authentic Islamic knowledge, strengthen their connection with Allah, and grow within a positive Islamic environment free from distractions and harmful content.
                        </Text>

                        {/* VISION */}
                        <View className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 mt-8">
                            <Text className="text-white text-xl font-bold mb-4">
                                The Vision Behind The Platform
                            </Text>

                            <Text className="text-gray-300 text-sm leading-7">
                                Many Muslims today desire authentic Islamic learning but often struggle to find organized, reliable, and engaging platforms dedicated to beneficial knowledge. Most online spaces are filled with distractions, misinformation, and content that weakens focus and spiritual growth.
                            </Text>

                            <Text className="text-gray-300 text-sm leading-7 mt-5">
                                Islamic Path was developed to solve this challenge by bringing together Islamic education, communication, community building, and modern technology into one complete experience that helps Muslims learn, interact, and improve consistently.
                            </Text>
                        </View>

                        {/* FOR EVERY MUSLIM */}
                        <View className="rounded-3xl border border-emerald-500/20 bg-emerald-500/10 p-5 mt-5">
                            <Text className="text-white text-lg font-bold mb-3">
                                A Platform Built For Every Muslim
                            </Text>

                            <Text className="text-gray-200 text-sm leading-7">
                                Whether someone is beginning their journey in Islam or already seeking advanced Islamic understanding, the platform is designed to support continuous learning, spiritual growth, beneficial interaction, and a stronger connection to Quran and Sunnah through modern digital tools.
                            </Text>
                        </View>

                        {/* VISION FEATURE CARDS */}
                        <View className="mt-6">
                            {visionFeatures.map((item, index) => (
                                <VisionCard key={index} item={item} />
                            ))}
                        </View>

                        {/* QUOTE */}
                        <View className="mt-5 rounded-3xl border border-emerald-500/20 bg-emerald-500/10 p-6">
                            <Text className="text-white text-center text-base font-bold leading-7">
                                “A platform created to help Muslims learn, connect, and grow through beneficial Islamic knowledge.”
                            </Text>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}
