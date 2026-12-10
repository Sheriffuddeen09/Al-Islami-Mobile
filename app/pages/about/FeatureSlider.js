
import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    Image,
    FlatList,
    ScrollView,
} from "react-native";

const sliderGroups = [
    [
        {
            title: "Dua",
            image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQEjO4Td1E_YFJLs-1MLnmEKWnnb6Tm-tnArw&s",
        },
        {
            title: "Daily Reminder",
            image: "https://cdn.shopify.com/s/files/1/0011/0850/8735/files/3_daily_480x480.png?v=1645717178",
        },
        {
            title: "Calendar",
            image: "https://muslimaid-2022.storage.googleapis.com/upload/img_cache/file-22050-5c099713a00707878dac7d9d2c6bc4a2.jpg",
        },
    ],
    [
        {
            title: "Prayer Time",
            image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSyPBDvs0pUmKaKgZFPpHa0PKp9ciLpFjQ5vw&s",
        },
        {
            title: "Quran Download",
            image: "https://i0.wp.com/afosa.org/wp-content/uploads/2019/01/quran-2784477_1920.jpg?resize=1170%2C600&ssl=1",
        },
        {
            title: "Encryption",
            image: "https://content.kaspersky-labs.com/se/com/content/en-global/images/repository/isc/2021/encryption-1/encryption-1.jpg",
        },
    ],
    [
        {
            title: "Student Performance",
            image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRDFufe2wx3VtRVvUrnEkGxFUqSu3EJ0CMeKQ&s",
        },
        {
            title: "Exam & Assignment",
            image: "https://makemyassignment419318342.wordpress.com/wp-content/uploads/2019/11/images-53.jpg?w=524",
        },
        {
            title: "Product Visibility",
            image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTJQbYGuVBumZoE9-j2Qe0ic1QZ7CJ1lY6m-g&s",
        },
    ],
    [
        {
            title: "Library",
            image: "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?q=80&w=1200&auto=format&fit=crop",
        },
        {
            title: "Reels",
            image: "https://t4.ftcdn.net/jpg/04/56/20/89/360_F_456208906_h2bZ51348xqpFcYXh4sGUiQDF5zolfRm.jpg",
        },
        {
            title: "Switch Account",
            image: "https://images.unsplash.com/photo-1516321165247-4aa89a48be28?q=80&w=1200&auto=format&fit=crop",
        },
    ],
    [
        {
            title: "Delete Account",
            image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRWYsz-NuqWeF3KuhNI6hY2a8eQJj73b21lug&s",
        },
        {
            title: "Bio Data",
            image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=1200&auto=format&fit=crop",
        },
        {
            title: "Appearance Update",
            image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?q=80&w=1200&auto=format&fit=crop",
        },
    ],
    [
        {
            title: "Passkeys Security",
            image: "https://images.unsplash.com/photo-1484417894907-623942c8ee29?q=80&w=1200&auto=format&fit=crop",
        },
        {
            title: "Secure Messaging",
            image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQf2ui4bOD9PJalHQ6FX_m1VR5XvJQ8989JKg&s",
        },
        {
            title: "Daily Notifications",
            image: "https://images.unsplash.com/photo-1496171367470-9ed9a91ea931?q=80&w=1200&auto=format&fit=crop",
        },
    ],
    [
        {
            title: "Community Groups",
            image: "https://www.shareicon.net/data/2017/02/15/878677_community_512x512.png",
        },
        {
            title: "Online Teaching",
            image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR8SWo4Ma368FDs8DzgXatNpLiY6IaUjJJY9w&s",
        },
        {
            title: "Islamic Discussions",
            image: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?q=80&w=1200&auto=format&fit=crop",
        },
    ],
    [
        {
            title: "Islamic Articles",
            image: "https://images.unsplash.com/photo-1455390582262-044cdead277a?q=80&w=1200&auto=format&fit=crop",
        },
        {
            title: "Student Learning",
            image: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?q=80&w=1200&auto=format&fit=crop",
        },
        {
            title: "Knowledge Hub",
            image: "https://yt3.googleusercontent.com/bPyfOFWXnrbOvJevGg8J0AI1SSc0c0TJODtfu8hv1mlvCmQ1nxEyNwMMYvCo9qauPswkxr8jERM=s900-c-k-c0x00ffffff-no-rj",
        },
    ],
];

const SliderCard = ({ item }) => {
    return (
        <View className="bg-white rounded-xl overflow-hidden">
            <Image
                source={{ uri: item.image }}
                className="w-full h-[200px]"
                resizeMode="cover"
            />

            <View className="p-4 items-center justify-center">
                <Text className="text-black text-lg font-bold text-center">
                    {item.title}
                </Text>
            </View>
        </View>
    );
};

const SingleSlider = ({ items }) => {
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setActiveIndex((previous) => (previous + 1) % items.length);
        }, 3000);

        return () => clearInterval(timer);
    }, [items.length]);

    return (
        <View className="w-[300px] rounded-xl overflow-hidden bg-white shadow-lg">
            <FlatList
                data={items}
                horizontal
                pagingEnabled
                scrollEnabled={false}
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.title}
                renderItem={({ item }) => (
                    <View style={{ width: 300 }}>
                        <SliderCard item={item} />
                    </View>
                )}
                initialScrollIndex={activeIndex}
                getItemLayout={(_, index) => ({
                    length: 300,
                    offset: 300 * index,
                    index,
                })}
                extraData={activeIndex}
                onScrollToIndexFailed={() => {}}
                ref={(ref) => {
                    if (ref) {
                        ref.scrollToIndex({
                            index: activeIndex,
                            animated: true,
                        });
                    }
                }}
            />

            <View className="flex-row justify-center items-center gap-2 py-3 bg-white">
                {items.map((_, index) => (
                    <View
                        key={index}
                        className={`h-2 rounded-full ${
                            activeIndex === index
                                ? "w-6 bg-emerald-600"
                                : "w-2 bg-gray-300"
                        }`}
                    />
                ))}
            </View>
        </View>
    );
};

export default function FeatureSlider() {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
                paddingHorizontal: 15,
                paddingVertical: 25,
                alignItems: "center",
                gap: 20,
            }}
        >
            {sliderGroups.map((items, index) => (
                <SingleSlider
                    key={`slider-${index + 1}`}
                    items={items}
                />
            ))}
        </ScrollView>
    );
}
