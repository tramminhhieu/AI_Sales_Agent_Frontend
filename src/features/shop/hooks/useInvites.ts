import { useCallback, useEffect, useState } from "react";
import { inviteApi } from "../api/inviteApi";
import type { Invite } from "../types/invite";

interface UseInvitesResult {
  invites: Invite[];
  reload: () => void;
}

/** Lời mời chưa được nhận. Lỗi tải thì coi như rỗng — không làm hỏng cả trang Members. */
export function useInvites(): UseInvitesResult {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    inviteApi
      .getPending()
      .then((list) => !cancelled && setInvites(list))
      .catch(() => !cancelled && setInvites([]));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  return { invites, reload };
}