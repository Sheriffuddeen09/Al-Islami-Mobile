
import { useEffect, useRef, useState } from "react";
import { initEcho } from "../../echo";
import { useAuth } from "../../layout/AuthProvider";

export function useTyping(chatId) {
  const { user } = useAuth();

  const [typing, setTyping] = useState(false);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (!chatId || !user?.id) {
      setTyping(false);
      return;
    }

    let echo;
    let channel;

    try {
      echo = initEcho();

      if (!echo) return;

      channel = echo.private(`chat.${chatId}`);

      channel.listen("TypingEvent", (event) => {
        // Ignore the current user's typing event
        if (Number(event.userId) === Number(user.id)) {
          return;
        }

        setTyping(true);

        // Reset the previous timeout
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(() => {
          setTyping(false);
          timeoutRef.current = null;
        }, 1500);
      });
    } catch (error) {
      console.error("Typing listener error:", error);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      setTyping(false);

      if (echo && channel) {
        echo.leave(`chat.${chatId}`);
      }
    };
  }, [chatId, user?.id]);

  return typing;
}
