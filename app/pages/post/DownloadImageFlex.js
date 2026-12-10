
import React from "react";

import {
    View,
    Image,
    TouchableOpacity,
    Text,
} from "react-native";


export default function DownloadImageFlex({
    media = [],
    downloadSingleImage,
    progressMap = {},
}) {

    if (!media.length) return null;


    return (

        <View className="w-full flex-row flex-wrap justify-between">

            {media.map((img) => {

                const progress = progressMap[img.id];

                return (

                    <TouchableOpacity
                        key={img.id}
                        activeOpacity={0.8}
                        onPress={() => downloadSingleImage(img)}
                        className="w-[49%] mb-2"
                    >

                        {/* IMAGE */}

                        <Image
                            source={{ uri: img.url }}
                            className="w-full h-32 rounded-lg"
                            resizeMode="cover"
                        />


                        {/* DOWNLOAD PROGRESS */}

                        {progress !== undefined && (

                            <View className="w-full mt-2">

                                <View className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">

                                    <View
                                        className="h-2 bg-blue-600 rounded-full"
                                        style={{
                                            width: `${Math.min(100, Math.max(0, progress))}%`,
                                        }}
                                    />

                                </View>


                                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-right">
                                    {Math.round(progress)}%
                                </Text>

                            </View>

                        )}

                    </TouchableOpacity>

                );
            })}

        </View>
    );
}
