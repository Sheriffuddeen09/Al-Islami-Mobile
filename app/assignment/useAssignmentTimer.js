
import { useEffect, useState } from "react";

export default function useAssignmentTimer(durationSeconds) {
  const [timeLeft, setTimeLeft] = useState(
    durationSeconds ?? 0
  );

  useEffect(() => {
    // Reset timer when a new duration is supplied
    setTimeLeft(durationSeconds ?? 0);
  }, [durationSeconds]);

  useEffect(() => {
    if (timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft]);

  return {
    timeLeft,
    setTimeLeft,
  };
}
