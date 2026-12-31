import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  cancelBooking,
  createBooking,
  getBooking,
  listBookings,
  listLabs,
  type BookingParams,
} from "@/api/bookings";

export function useBookings(
  role: "teacher" | "dean",
  params: BookingParams,
  enabled = true,
) {
  return useQuery({
    queryKey: ["bookings", role, params],
    queryFn: () => listBookings(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useBookingDetails(id: string, enabled = true) {
  return useQuery({
    queryKey: ["booking", id],
    queryFn: () => getBooking(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useLabs(enabled = true) {
  return useQuery({
    queryKey: ["labs"],
    queryFn: listLabs,
    enabled,
  });
}

function useBookingMutation<TVariables, TData>(
  mutationFn: (variables: TVariables) => Promise<TData>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      if (
        typeof variables === "object" &&
        variables !== null &&
        "id" in variables &&
        typeof variables.id === "string"
      ) {
        void queryClient.invalidateQueries({
          queryKey: ["booking", variables.id],
        });
      }
    },
  });
}

export function useCreateBooking() {
  return useBookingMutation(createBooking);
}

export function useCancelBooking() {
  return useBookingMutation(cancelBooking);
}
