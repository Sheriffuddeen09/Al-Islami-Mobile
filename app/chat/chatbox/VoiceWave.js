
import { useEffect, useRef } from "react";
import { View, Animated, Easing } from "react-native";

export default function VoiceWave({ active }) {
  const bars = useRef(
    Array.from({ length: 15 }, () => new Animated.Value(5))
  ).current;

  useEffect(() => {
    let animations = [];

    if (active) {
      animations = bars.map((bar) => {
        const animate = () => {
          const height = Math.floor(Math.random() * 20) + 5;

          Animated.timing(bar, {
            toValue: height,
            duration: 150,
            easing: Easing.linear,
            useNativeDriver: false,
          }).start(({ finished }) => {
            if (finished && active) {
              animate();
            }
          });
        };

        animate();
      });
    } else {
      bars.forEach((bar) => {
        bar.stopAnimation();

        Animated.timing(bar, {
          toValue: 5,
          duration: 150,
          useNativeDriver: false,
        }).start();
      });
    }

    return () => {
      bars.forEach((bar) => bar.stopAnimation());
    };
  }, [active, bars]);

  return (
    <View className="flex-row items-end gap-[2px] h-6">
      {bars.map((bar, index) => (
        <Animated.View
          key={index}
          style={{
            height: bar,
            width: 5,
            backgroundColor: "#EF4444",
            borderRadius: 3,
          }}
        />
      ))}
    </View>
  );
}
