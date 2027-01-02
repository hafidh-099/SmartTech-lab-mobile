import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  controlCenterApi,
  type ListParams,
} from "@/api/control-center";

const rootKey = ["cc"] as const;

export function useControlCenterOverview() {
  return useQuery({
    queryKey: [...rootKey, "overview"],
    queryFn: controlCenterApi.overview,
  });
}

export function useControlCenterSchools(params: ListParams) {
  return useQuery({
    queryKey: [...rootKey, "schools", params],
    queryFn: () => controlCenterApi.schools(params),
    placeholderData: keepPreviousData,
  });
}

export function useControlCenterSchool(id: string) {
  return useQuery({
    queryKey: [...rootKey, "school", id],
    queryFn: () => controlCenterApi.school(id),
    enabled: Boolean(id),
  });
}

export function useControlCenterDeans(params: ListParams, enabled = true) {
  return useQuery({
    queryKey: [...rootKey, "deans", params],
    queryFn: () => controlCenterApi.deans(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useControlCenterUsers(params: ListParams, enabled = true) {
  return useQuery({
    queryKey: [...rootKey, "users", params],
    queryFn: () => controlCenterApi.users(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useControlCenterSubscriptions(params: ListParams) {
  return useQuery({
    queryKey: [...rootKey, "subscriptions", params],
    queryFn: () => controlCenterApi.subscriptions(params),
    placeholderData: keepPreviousData,
  });
}

export function useControlCenterSubscriptionsSummary() {
  return useQuery({
    queryKey: [...rootKey, "subscriptions", "summary"],
    queryFn: controlCenterApi.subscriptionsSummary,
  });
}

export function useControlCenterAuditLogs(params: ListParams) {
  return useQuery({
    queryKey: [...rootKey, "audit-logs", params],
    queryFn: () => controlCenterApi.auditLogs(params),
    placeholderData: keepPreviousData,
  });
}

function useControlCenterMutation<TVariables, TData>(
  mutationFn: (variables: TVariables) => Promise<TData>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: rootKey });
    },
  });
}

export function useCreateSchool() {
  return useControlCenterMutation(controlCenterApi.createSchool);
}

export function useUpdateSchool() {
  return useControlCenterMutation(controlCenterApi.updateSchool);
}

export function useUpdateSchoolSubscription() {
  return useControlCenterMutation(controlCenterApi.updateSubscription);
}

export function useLockSchool() {
  return useControlCenterMutation(controlCenterApi.lockSchool);
}

export function useUnlockSchool() {
  return useControlCenterMutation(controlCenterApi.unlockSchool);
}

export function useDeactivateSchool() {
  return useControlCenterMutation(controlCenterApi.deactivateSchool);
}

export function useCreateDean() {
  return useControlCenterMutation(controlCenterApi.createDean);
}

export function useUpdateDean() {
  return useControlCenterMutation(controlCenterApi.updateDean);
}

export function useUpdateDeanStatus() {
  return useControlCenterMutation(controlCenterApi.updateDeanStatus);
}

export function useDeactivateDean() {
  return useControlCenterMutation(controlCenterApi.deactivateDean);
}

export function useResetDeanPassword() {
  return useControlCenterMutation(controlCenterApi.resetDeanPassword);
}

export function useUpdateUserStatus() {
  return useControlCenterMutation(controlCenterApi.updateUserStatus);
}

export function useResetUserPassword() {
  return useControlCenterMutation(controlCenterApi.resetUserPassword);
}
