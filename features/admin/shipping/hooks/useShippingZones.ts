"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { shippingService, type ShippingZoneInput } from "../services/shippingService";

export const shippingKeys = { zones: ["admin", "shipping", "zones"] as const };

export const useShippingZones = () =>
  useQuery({
    queryKey: shippingKeys.zones,
    queryFn: shippingService.listZones,
    staleTime: 60_000,
  });

export const useShippingZoneMutations = () => {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: shippingKeys.zones });

  const create = useMutation({ mutationFn: (data: ShippingZoneInput) => shippingService.createZone(data), onSuccess: invalidate });
  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ShippingZoneInput> }) => shippingService.updateZone(id, data),
    onSuccess: invalidate,
  });
  const remove = useMutation({ mutationFn: (id: string) => shippingService.deleteZone(id), onSuccess: invalidate });

  return { create, update, remove };
};
