import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  adjustEquipment,
  createChemical,
  createEquipment,
  deactivateChemical,
  getChemical,
  getEquipment,
  listChemicals,
  listEquipment,
  recordEquipmentService,
  restockChemical,
  updateChemical,
  updateEquipment,
  type ChemicalListParams,
  type EquipmentListParams,
} from "@/api/inventory";

export function useChemicals(params: ChemicalListParams, enabled = true) {
  return useQuery({
    queryKey: ["chemicals", params],
    queryFn: () => listChemicals(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useChemical(id: string) {
  return useQuery({
    queryKey: ["chemical", id],
    queryFn: () => getChemical(id),
    enabled: Boolean(id),
  });
}

function invalidateChemicals(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ["chemicals"] });
  void queryClient.invalidateQueries({ queryKey: ["chemical"] });
  void queryClient.invalidateQueries({ queryKey: ["chemicals", "alerts"] });
  void queryClient.invalidateQueries({ queryKey: ["chemicals", "expiring"] });
}

export function useCreateChemical() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createChemical,
    onSuccess: () => invalidateChemicals(queryClient),
  });
}

export function useUpdateChemical() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateChemical,
    onSuccess: () => invalidateChemicals(queryClient),
  });
}

export function useRestockChemical() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: restockChemical,
    onSuccess: () => invalidateChemicals(queryClient),
  });
}

export function useDeactivateChemical() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateChemical,
    onSuccess: () => invalidateChemicals(queryClient),
  });
}

export function useEquipmentList(params: EquipmentListParams, enabled = true) {
  return useQuery({
    queryKey: ["equipment", params],
    queryFn: () => listEquipment(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useEquipment(id: string) {
  return useQuery({
    queryKey: ["equipment-item", id],
    queryFn: () => getEquipment(id),
    enabled: Boolean(id),
  });
}

function invalidateEquipment(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ["equipment"] });
  void queryClient.invalidateQueries({ queryKey: ["equipment-item"] });
}

export function useCreateEquipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createEquipment,
    onSuccess: () => invalidateEquipment(queryClient),
  });
}

export function useUpdateEquipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateEquipment,
    onSuccess: () => invalidateEquipment(queryClient),
  });
}

export function useAdjustEquipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adjustEquipment,
    onSuccess: () => invalidateEquipment(queryClient),
  });
}

export function useRecordEquipmentService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: recordEquipmentService,
    onSuccess: () => invalidateEquipment(queryClient),
  });
}
