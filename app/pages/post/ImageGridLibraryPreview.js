
import React, { useRef, useState } from "react";
import {
    View,
    Text,
    Image,
    TouchableOpacity,
    Modal,
    StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const API_URL = "http://127.0.0.1:8000";

export default function ImageGridLibraryPreview({
    media = [],
    postId,
}) {
    const total = media.length;

    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewIndex, setPreviewIndex] = useState(0);

    const touchStartX = useRef(null);
    const touchStartY = useRef(null);

    if (!total) return null;

    const getSrc = (img) =>
        `${API_URL}/storage/${img.path}`;

    // OPEN PREVIEW
    const openPreview = (index) => {
        setPreviewIndex(index);
        setPreviewOpen(true);
    };

    // CLOSE PREVIEW
    const closePreview = () => {
        setPreviewOpen(false);
    };

    // PREVIOUS
    const goPrevious = () => {
        setPreviewIndex((index) =>
            Math.max(index - 1, 0)
        );
    };

    // NEXT
    const goNext = () => {
        setPreviewIndex((index) =>
            Math.min(index + 1, media.length - 1)
        );
    };

    // SWIPE START
    const handleTouchStart = (event) => {
        const touch = event.nativeEvent;

        touchStartX.current = touch.pageX;
        touchStartY.current = touch.pageY;
    };

    // SWIPE END
    const handleTouchEnd = (event) => {
        if (touchStartX.current === null) return;

        const touch = event.nativeEvent;

        const deltaX = touch.pageX - touchStartX.current;
        const deltaY = touch.pageY - touchStartY.current;

        touchStartX.current = null;
        touchStartY.current = null;

        // Ignore vertical swipes
        if (Math.abs(deltaX) < Math.abs(deltaY)) return;

        // Minimum swipe distance
        if (Math.abs(deltaX) < 50) return;

        // Swipe left = next
        if (deltaX < 0) goNext();

        // Swipe right = previous
        if (deltaX > 0) goPrevious();
    };

    // PREVIEW MODAL
    const renderPreview = () => {
        const current = media[previewIndex];

        if (!current) return null;

        return (
            <Modal
                visible={previewOpen}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={closePreview}
            >
                <StatusBar
                    backgroundColor="#000"
                    barStyle="light-content"
                />

                <View className="flex-1 bg-black/95 items-center justify-center">

                    {/* CLOSE */}
                    <TouchableOpacity
                        onPress={closePreview}
                        activeOpacity={0.8}
                        className="absolute top-12 right-5 z-50 w-11 h-11 rounded-full bg-white items-center justify-center"
                    >
                        <Ionicons
                            name="close"
                            size={27}
                            color="#000"
                        />
                    </TouchableOpacity>

                    {/* IMAGE / SWIPE AREA */}
                    <View
                        className="flex-1 w-full items-center justify-center"
                        onTouchStart={handleTouchStart}
                        onTouchEnd={handleTouchEnd}
                    >
                        <Image
                            source={{ uri: getSrc(current) }}
                            resizeMode="contain"
                            className="w-full h-full"
                        />
                    </View>

                    {/* PREVIOUS */}
                    {previewIndex > 0 && (
                        <TouchableOpacity
                            onPress={goPrevious}
                            activeOpacity={0.7}
                            className="absolute left-3 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full border-2 border-white bg-black/50 items-center justify-center"
                        >
                            <Ionicons
                                name="chevron-back"
                                size={30}
                                color="#fff"
                            />
                        </TouchableOpacity>
                    )}

                    {/* NEXT */}
                    {previewIndex < media.length - 1 && (
                        <TouchableOpacity
                            onPress={goNext}
                            activeOpacity={0.7}
                            className="absolute right-3 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full border-2 border-white bg-black/50 items-center justify-center"
                        >
                            <Ionicons
                                name="chevron-forward"
                                size={30}
                                color="#fff"
                            />
                        </TouchableOpacity>
                    )}

                    {/* COUNTER */}
                    {media.length > 1 && (
                        <View className="absolute bottom-8 self-center bg-black/70 px-4 py-2 rounded-full">
                            <Text className="text-white text-xs">
                                {previewIndex + 1} / {media.length}
                            </Text>
                        </View>
                    )}

                </View>
            </Modal>
        );
    };

    // ONE IMAGE
    if (total === 1) {
        return (
            <View>
                <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => openPreview(0)}
                >
                    <Image
                        source={{ uri: getSrc(media[0]) }}
                        resizeMode="cover"
                        className="w-full h-60 rounded-lg"
                    />
                </TouchableOpacity>

                {renderPreview()}
            </View>
        );
    }

    // TWO IMAGES
    if (total === 2) {
        return (
            <View>
                <View className="flex-row gap-1 overflow-hidden">
                    {media.map((img, index) => (
                        <TouchableOpacity
                            key={img.id ?? index}
                            activeOpacity={0.9}
                            onPress={() => openPreview(index)}
                            className="flex-1"
                        >
                            <Image
                                source={{ uri: getSrc(img) }}
                                resizeMode="cover"
                                className="w-full h-60 rounded-lg"
                            />
                        </TouchableOpacity>
                    ))}
                </View>

                {renderPreview()}
            </View>
        );
    }

    // THREE IMAGES
    if (total === 3) {
        return (
            <View>
                <View className="flex-row gap-1 overflow-hidden">

                    {/* FIRST IMAGE */}
                    <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => openPreview(0)}
                        className="flex-1"
                    >
                        <Image
                            source={{ uri: getSrc(media[0]) }}
                            resizeMode="cover"
                            className="w-full h-[484px] rounded-lg"
                        />
                    </TouchableOpacity>

                    {/* SECOND AND THIRD IMAGES */}
                    <View className="flex-1 gap-1">
                        {media.slice(1).map((img, index) => (
                            <TouchableOpacity
                                key={img.id ?? index}
                                activeOpacity={0.9}
                                onPress={() => openPreview(index + 1)}
                            >
                                <Image
                                    source={{ uri: getSrc(img) }}
                                    resizeMode="cover"
                                    className="w-full h-60 rounded-lg"
                                />
                            </TouchableOpacity>
                        ))}
                    </View>

                </View>

                {renderPreview()}
            </View>
        );
    }

    // FOUR OR MORE IMAGES
    const visible = media.slice(0, 4);
    const remaining = total - 4;

    return (
        <View>
            <View className="flex-row flex-wrap justify-between gap-y-1">

                {visible.map((img, index) => {
                    const isLast =
                        index === 3 && remaining > 0;

                    return (
                        <TouchableOpacity
                            key={img.id ?? index}
                            activeOpacity={0.9}
                            onPress={() => openPreview(index)}
                            className="w-[49.5%] h-60 relative"
                        >
                            <Image
                                source={{ uri: getSrc(img) }}
                                resizeMode="cover"
                                className="w-full h-60 rounded-lg"
                            />

                            {isLast && (
                                <View className="absolute inset-0 bg-black/60 items-center justify-center rounded-lg">
                                    <Text className="text-white text-2xl font-bold">
                                        +{remaining}
                                    </Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    );
                })}

            </View>

            {renderPreview()}
        </View>
    );
}
