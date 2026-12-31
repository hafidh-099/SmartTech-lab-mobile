import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createBreakage,
  getBreakagesSummary,
  listBreakages,
  payBreakage,
  waiveBreakage,
  type BreakagesParams,
} from "@/api/breakages";

export function useBreakages(params: BreakagesParams, enabled = true) {
  return useQuery({
    queryKey: ["breakages", params],
    queryFn: () => listBreakages(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useBreakagesSummary(enabled = true) {
  return useQuery({
    queryKey: ["breakages", "summary"],
    queryFn: getBreakagesSummary,
    enabled,
  });
}

function invalidateBreakages(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ["breakages"] });
}

export function useCreateBreakage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBreakage,
    onSuccess: () => {
      invalidateBreakages(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["chemicals"] });
      void queryClient.invalidateQueries({ queryKey: ["chemicals", "alerts"] });
      void queryClient.invalidateQueries({ queryKey: ["equipment"] });
    },
  });
}

export function usePayBreakage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: payBreakage,
    onSuccess: () => invalidateBreakages(queryClient),
  });
}

export function useWaiveBreakage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: waiveBreakage,
    onSuccess: () => {
      invalidateBreakages(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["chemicals"] });
      void queryClient.invalidateQueries({ queryKey: ["chemicals", "alerts"] });
      void queryClient.invalidateQueries({ queryKey: ["equipment"] });
    },
  });
}
