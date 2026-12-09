
import { useEffect, useRef, useState } from "react";

export default function useExamTimer(durationSeconds, onExpire) {
  const [timeLeft, setTimeLeft] = useState(durationSeconds);

  const onExpireRef = useRef(onExpire);
  const expiredRef = useRef(false);

  // Keep the latest expiration callback
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  // Reset timer when a new duration is supplied
  useEffect(() => {
    setTimeLeft(durationSeconds);
    expiredRef.current = false;
  }, [durationSeconds]);

  useEffect(() => {
    if (timeLeft == null || timeLeft <= 0) {
      if (
        timeLeft === 0 &&
        !expiredRef.current
      ) {
        expiredRef.current = true;
        onExpireRef.current?.();
      }

      return;
    }

    const interval = setInterval(() => {
      setTimeLeft((prev) =>
        prev == null ? null : Math.max(prev - 1, 0)
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft]);

  return {
    timeLeft,
    setTimeLeft,
  };
}
