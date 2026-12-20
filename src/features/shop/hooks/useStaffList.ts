import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "@/utils";
import { staffApi } from "../api/staffApi";
import type { StaffMember } from "../types/staff";

interface UseStaffListResult {
  members: StaffMember[];
  isLoading: boolean;
  error: string | null;
  reload: () => void;
  /** Thay 1 thành viên bằng bản mới BE trả về → không cần tải lại cả danh sách. */
  updateMember: (updated: StaffMember) => void;
}

export function useStaffList(): UseStaffListResult {
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [rawError, setRawError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // Lần tải (reloadKey) gần nhất đã xong. Khác reloadKey hiện tại = đang tải.
  const [loadedKey, setLoadedKey] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    staffApi
      .getAll()
      .then((list) => {
        if (cancelled) return;
        setMembers(list);
        setRawError(null);
        setLoadedKey(reloadKey);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setRawError(getApiErrorMessage(err, "Can't load members."));
        setLoadedKey(reloadKey);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const isLoading = loadedKey !== reloadKey;

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const updateMember = useCallback(
    (updated: StaffMember) =>
      setMembers((list) =>
        list.map((m) => (m.id === updated.id ? updated : m)),
      ),
    [],
  );

  return {
    members,
    isLoading,
    error: isLoading ? null : rawError,
    reload,
    updateMember,
  };
}
