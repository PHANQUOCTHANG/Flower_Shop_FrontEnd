import { useState, useEffect, useCallback } from "react";
import { settingsService } from "../services/settingsService";
import { SystemSettings } from "../types/settings.types";
import { getErrorMessage } from "@/utils/httpError";

export const useAdminSettings = () => {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      // Admin đọc toàn bộ khoá (kể cả khoá không công khai)
      const data = await settingsService.getAdminSettings();
      setSettings(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Không tải được cấu hình"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  const updateSetting = async (key: keyof SystemSettings, value: unknown) => {
    try {
      setSaving(true);
      const saved = await settingsService.updateSetting(key, value);
      setSettings((prev) => (prev ? { ...prev, [key]: saved ?? value } : prev));
      return { success: true as const };
    } catch (err: unknown) {
      return { success: false as const, message: getErrorMessage(err, "Cập nhật thất bại") };
    } finally {
      setSaving(false);
    }
  };

  return {
    settings,
    loading,
    saving,
    error,
    updateSetting,
    refetch: fetchSettings,
  };
};
