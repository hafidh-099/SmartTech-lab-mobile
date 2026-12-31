import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createInvitation,
  deleteInvitation,
  listInvitations,
  revokeInvitation,
  type InvitationsParams,
} from "@/api/invitations";

export function useInvitations(params: InvitationsParams, enabled = true) {
  return useQuery({
    queryKey: ["invitations", params],
    queryFn: () => listInvitations(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

function useInvitationMutation<TVariables, TData>(
  mutationFn: (variables: TVariables) => Promise<TData>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["invitations"] });
    },
  });
}

export function useCreateInvitation() {
  return useInvitationMutation(createInvitation);
}

export function useRevokeInvitation() {
  return useInvitationMutation(revokeInvitation);
}

export function useDeleteInvitation() {
  return useInvitationMutation(deleteInvitation);
}
