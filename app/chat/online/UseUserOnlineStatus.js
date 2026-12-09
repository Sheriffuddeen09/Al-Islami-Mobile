
import { useEffect, useState } from "react";
import api from "../../Api/axios";

export function useUserOnlineStatus(userId) {
  const [status, setStatus] = useState({
    online: false,
    lastSeen: null,
  });

  useEffect(() => {
    if (!userId) {
      setStatus({
        online: false,
        lastSeen: null,
      });
      return;
    }

    let cancelled = false;

    const fetchStatus = async () => {
      try {
        const res = await api.get(
          `/api/users/${userId}/status`
        );

        if (cancelled) return;

        setStatus({
          online: !!res.data.online,
          lastSeen: res.data.last_seen_at || null,
        });
      } catch (error) {
        if (cancelled) return;

        setStatus({
          online: false,
          lastSeen: null,
        });
      }
    };

    fetchStatus();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return status;
}
