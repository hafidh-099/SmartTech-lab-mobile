import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createStaffInvitation,
  listStaff,
  updateStaffRole,
  updateStaffStatus,
  type StaffParams,
} from "@/api/staff";

export function useStaff(params: StaffParams, enabled = true) {
  return useQuery({
    queryKey: ["staff", params],
    queryFn: () => listStaff(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useUpdateStaffStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateStaffStatus,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
  });
}

export function useCreateStaffInvitation() {
  return useMutation({ mutationFn: createStaffInvitation });
}

export function useUpdateStaffRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateStaffRole,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
  });
}
