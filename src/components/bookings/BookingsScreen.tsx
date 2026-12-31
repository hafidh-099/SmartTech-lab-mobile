import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import type { Booking, BookingStatus } from "@/api/bookings";
import { FilterChips } from "@/components/inventory/InventoryComponents";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import {
  useBookingDetails,
  useBookings,
  useCancelBooking,
} from "@/hooks/bookings";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { apiErrorMessage, showApiErrorToast } from "@/lib/api-errors";
import { formatTimestamp } from "@/lib/inventory-dates";
import { useAuthStore } from "@/store/auth.store";
import { homePath } from "@/navigation/role-routes";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";
import { BookingFormModal } from "./BookingFormModal";

type StatusFilter = BookingStatus | "all";

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export function BookingsScreen() {
  const role = useAuthStore((state) => state.user?.role);
  const isDean = role === "dean";
  const isTeacher = role === "teacher";
  const allowed = isDean || isTeacher;
  const queryRole = isDean ? "dean" : "teacher";
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState("");
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());

  const query = useBookings(
    queryRole,
    {
      page,
      limit: 100,
      ...(status === "all" ? {} : { status }),
    },
    allowed,
  );
  const cancelMutation = useCancelBooking();
  const bookings = useMemo(() => {
    const term = debouncedSearch.toLowerCase();
    return (query.data?.data ?? []).filter(
      (booking) =>
        !term ||
        [
          booking.title,
          booking.topic,
          booking.teacher?.fullName ?? "",
          booking.className,
          booking.lab?.name ?? "",
        ].some((value) => value.toLowerCase().includes(term)),
    );
  }, [debouncedSearch, query.data?.data]);

  useEffect(() => {
    if (role && !allowed) router.replace(homePath(role) as never);
  }, [allowed, role]);

  useEffect(() => {
    if (query.isError)
      showApiErrorToast(query.error, "Could not load bookings.");
  }, [query.error, query.isError]);

  useEffect(() => {
    if (cancelMutation.isError) {
      showApiErrorToast(cancelMutation.error, "Could not cancel booking.");
    }
  }, [cancelMutation.error, cancelMutation.isError]);

  if (!allowed) {
    return (
      <Screen>
        <Card>
          <Text className="font-semibold text-white">
            Bookings are available to Deans and Teachers.
          </Text>
        </Card>
      </Screen>
    );
  }

  const counts = (query.data?.data ?? []).reduce<Record<BookingStatus, number>>(
    (result, booking) => {
      result[booking.status] += 1;
      return result;
    },
    { pending: 0, approved: 0, rejected: 0, completed: 0, cancelled: 0 },
  );

  return (
    <Screen
      scroll
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          tintColor={colors.primaryLight}
          colors={[colors.primaryLight]}
        />
      }
    >
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-2xl font-bold text-white">
            {isTeacher ? "My Bookings" : "Bookings"}
          </Text>
          <Text className="mt-1 text-sm text-slate-400">
            {isTeacher
              ? "Request and track your lab sessions."
              : "Review bookings for your school."}
          </Text>
        </View>
        {isTeacher ? (
          <Button className="px-3" onPress={() => setCreateOpen(true)}>
            + New
          </Button>
        ) : null}
      </View>

      {isDean && status === "all" && query.data ? (
        <Card className="mb-4">
          <Text className="mb-2 text-sm font-medium text-slate-300">
            Status counts on this page
          </Text>
          <Text className="text-sm text-slate-200">
            Pending {counts.pending} · Approved {counts.approved} · Completed{" "}
            {counts.completed}
          </Text>
        </Card>
      ) : null}

      <Input
        label={isTeacher ? "Search my bookings" : "Search bookings"}
        value={search}
        onChangeText={(value) => {
          setSearch(value);
          setPage(1);
        }}
        placeholder="Title, topic, teacher, class, lab"
        returnKeyType="search"
      />
      <Text className="mb-1 text-sm font-medium text-slate-300">Status</Text>
      <FilterChips
        accessibilityLabel="Booking status filters"
        options={statusOptions}
        selected={status}
        onChange={(value) => {
          setStatus(value);
          setPage(1);
        }}
      />

      {query.isLoading ? (
        <ActivityIndicator className="mt-8" color={colors.primaryLight} />
      ) : query.isError && !query.data ? (
        <Card>
          <Text className="font-semibold text-red-300">
            Could not load bookings
          </Text>
          <Text className="mt-2 text-sm text-slate-300">
            {apiErrorMessage(query.error, "Please try again.")}
          </Text>
          <Button
            className="mt-4"
            variant="secondary"
            onPress={() => void query.refetch()}
          >
            Try again
          </Button>
        </Card>
      ) : bookings.length === 0 ? (
        <Card>
          <Text className="font-semibold text-white">No bookings found</Text>
          <Text className="mt-1 text-sm text-slate-400">
            {debouncedSearch
              ? "Try another search or filter."
              : isTeacher
                ? "You have not requested a lab session yet."
                : "There are no bookings to review."}
          </Text>
          {isTeacher ? (
            <Button className="mt-4" onPress={() => setCreateOpen(true)}>
              New booking
            </Button>
          ) : null}
        </Card>
      ) : (
        bookings.map((booking) => (
          <BookingCard
            key={booking.id}
            booking={booking}
            isDean={isDean}
            onOpen={() => setDetailId(booking.id)}
            onCancel={() => setCancelTarget(booking)}
          />
        ))
      )}

      {query.data && query.data.meta.totalPages > 1 ? (
        <View className="my-2 flex-row items-center justify-between">
          <Button
            variant="secondary"
            disabled={page <= 1}
            onPress={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <Text className="text-sm text-slate-400">
            Page {query.data.meta.page} of {query.data.meta.totalPages}
          </Text>
          <Button
            variant="secondary"
            disabled={page >= query.data.meta.totalPages}
            onPress={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </View>
      ) : null}

      <BookingDetailModal
        bookingId={detailId}
        isDean={isDean}
        onClose={() => setDetailId("")}
        onCancel={(booking) => {
          setDetailId("");
          setCancelTarget(booking);
        }}
      />
      <CancelBookingModal
        booking={cancelTarget}
        pending={cancelMutation.isPending}
        error={
          cancelMutation.isError
            ? apiErrorMessage(cancelMutation.error, "Could not cancel booking.")
            : undefined
        }
        onClose={() => {
          setCancelTarget(null);
          cancelMutation.reset();
        }}
        onSubmit={(reason) => {
          if (!cancelTarget) return;
          cancelMutation.mutate(
            { id: cancelTarget.id, reason },
            {
              onSuccess: () => {
                setCancelTarget(null);
                cancelMutation.reset();
                showToast("Booking cancelled.");
              },
            },
          );
        }}
      />
      {isTeacher ? (
        <BookingFormModal
          visible={createOpen}
          onClose={() => setCreateOpen(false)}
        />
      ) : null}
    </Screen>
  );
}

function BookingCard({
  booking,
  isDean,
  onOpen,
  onCancel,
}: {
  booking: Booking;
  isDean: boolean;
  onOpen: () => void;
  onCancel: () => void;
}) {
  return (
    <Card className="mb-3">
      <Pressable accessibilityRole="button" onPress={onOpen}>
        <View className="flex-row items-start justify-between gap-2">
          <Text className="flex-1 text-base font-semibold text-white">
            {booking.title}
          </Text>
          <BookingStatusBadge status={booking.status} />
        </View>
        <Text className="mt-1 text-sm text-blue-200">{booking.topic}</Text>
        <Text className="mt-2 text-sm text-slate-300">
          {booking.lab?.name ?? "Lab unavailable"} · {booking.className} ·{" "}
          {booking.studentCount} students
        </Text>
        {isDean ? (
          <Text className="mt-1 text-sm text-slate-400">
            Requested by {booking.teacher?.fullName ?? "Unknown"}
          </Text>
        ) : null}
        <Text className="mt-2 text-sm text-slate-300">
          {formatTimestamp(booking.startTime)} –{" "}
          {formatTimestamp(booking.endTime)}
        </Text>
        <Text className="mt-2 text-xs text-slate-400">
          {booking.items?.length ?? 0} requested item
          {booking.items?.length === 1 ? "" : "s"} · {booking.priority}
        </Text>
        <Text className="mt-2 text-xs font-medium text-blue-300">
          View details
        </Text>
      </Pressable>
      {canCancel(booking) ? (
        <Button className="mt-3" variant="danger" onPress={onCancel}>
          Cancel booking
        </Button>
      ) : null}
    </Card>
  );
}

function BookingDetailModal({
  bookingId,
  isDean,
  onClose,
  onCancel,
}: {
  bookingId: string;
  isDean: boolean;
  onClose: () => void;
  onCancel: (booking: Booking) => void;
}) {
  const query = useBookingDetails(bookingId, Boolean(bookingId));
  const booking = query.data;
  return (
    <Modal
      transparent
      animationType="slide"
      visible={Boolean(bookingId)}
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/70">
        <View className="max-h-[90%] rounded-t-3xl border border-slate-700 bg-slate-900 p-5">
          <ScrollView>
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="flex-1 pr-3 text-xl font-bold text-white">
                Booking details
              </Text>
              <Pressable accessibilityRole="button" onPress={onClose}>
                <Text className="px-2 py-1 text-blue-300">Close</Text>
              </Pressable>
            </View>
            {query.isLoading ? (
              <ActivityIndicator className="my-8" color={colors.primaryLight} />
            ) : null}
            {query.isError ? (
              <Card>
                <Text className="font-semibold text-red-300">
                  Could not load booking details
                </Text>
                <Text className="mt-2 text-sm text-slate-300">
                  {apiErrorMessage(query.error, "Please try again.")}
                </Text>
                <Button
                  className="mt-4"
                  variant="secondary"
                  onPress={() => void query.refetch()}
                >
                  Try again
                </Button>
              </Card>
            ) : null}
            {booking ? (
              <>
                <View className="mb-3 flex-row flex-wrap items-center gap-2">
                  <BookingStatusBadge status={booking.status} />
                  {booking.priority === "urgent" ? (
                    <Badge label="Urgent" tone="red" />
                  ) : null}
                </View>
                <Text className="mb-1 text-lg font-bold text-white">
                  {booking.title}
                </Text>
                <Text className="mb-4 text-sm text-blue-200">
                  {booking.topic}
                </Text>
                <DetailLine
                  label="Teacher"
                  value={`${booking.teacher?.fullName ?? "Unknown"}${booking.teacher?.email ? ` · ${booking.teacher.email}` : ""}`}
                />
                <DetailLine
                  label="Lab"
                  value={`${booking.lab?.name ?? "Unavailable"}${booking.lab?.location ? ` · ${booking.lab.location}` : ""}`}
                />
                <DetailLine label="Class" value={booking.className} />
                <DetailLine
                  label="Students"
                  value={String(booking.studentCount)}
                />
                <DetailLine
                  label="Starts"
                  value={formatTimestamp(booking.startTime)}
                />
                <DetailLine
                  label="Ends"
                  value={formatTimestamp(booking.endTime)}
                />
                <DetailLine
                  label="Description"
                  value={booking.description || "—"}
                />
                <Text className="mb-2 mt-4 text-base font-semibold text-white">
                  Requested items
                </Text>
                {booking.items?.length ? (
                  booking.items.map((item, index) => {
                    const name =
                      item.chemical?.name ??
                      item.equipment?.name ??
                      "Item unavailable";
                    const available =
                      item.chemical?.currentQuantity ??
                      item.equipment?.currentQuantity;
                    return (
                      <Card
                        key={
                          item.id ??
                          `${item.chemicalId ?? item.equipmentId}-${index}`
                        }
                        className="mb-2"
                      >
                        <Text className="font-medium text-white">{name}</Text>
                        <Text className="mt-1 text-sm text-slate-300">
                          {item.quantity} {item.unit} ·{" "}
                          {item.chemicalId ? "Chemical" : "Equipment"}
                          {available !== undefined
                            ? ` · Available ${available} ${item.unit}`
                            : ""}
                        </Text>
                      </Card>
                    );
                  })
                ) : (
                  <Text className="text-sm text-slate-400">
                    No items were requested.
                  </Text>
                )}
                {booking.approvedAt || booking.approvedBy ? (
                  <Card className="mt-3">
                    <Text className="font-semibold text-white">
                      Approval timeline
                    </Text>
                    <Text className="mt-1 text-sm text-slate-300">
                      {booking.approvedBy?.fullName ?? "Approval recorded"}
                      {booking.approvedAt
                        ? ` · ${formatTimestamp(booking.approvedAt)}`
                        : ""}
                    </Text>
                  </Card>
                ) : null}
                {booking.rejectionReason ? (
                  <DetailLine
                    label="Rejection reason"
                    value={booking.rejectionReason}
                  />
                ) : null}
                {booking.proposedStartTime ? (
                  <Card className="mt-3">
                    <Text className="font-semibold text-amber-300">
                      Reschedule request
                    </Text>
                    <Text className="mt-1 text-sm text-slate-200">
                      {formatTimestamp(booking.proposedStartTime)}
                      {booking.proposedEndTime
                        ? ` – ${formatTimestamp(booking.proposedEndTime)}`
                        : ""}
                    </Text>
                    {booking.rescheduleNote ? (
                      <Text className="mt-1 text-sm text-slate-400">
                        {booking.rescheduleNote}
                      </Text>
                    ) : null}
                  </Card>
                ) : null}
                {canCancel(booking) ? (
                  <Button
                    className="mt-4"
                    variant="danger"
                    onPress={() => onCancel(booking)}
                  >
                    {isDean ? "Cancel booking" : "Cancel my booking"}
                  </Button>
                ) : null}
              </>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function DetailLine({ label, value }: { label: string; value: string }) {
  return (
    <View className="mb-3 border-b border-slate-800 pb-3">
      <Text className="text-xs uppercase text-slate-500">{label}</Text>
      <Text className="mt-1 text-sm text-slate-100">{value}</Text>
    </View>
  );
}

function CancelBookingModal({
  booking,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  booking: Booking | null;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (!booking) {
      setReason("");
      setValidationError("");
    }
  }, [booking]);

  return (
    <Modal
      transparent
      animationType="fade"
      visible={booking !== null}
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-center bg-black/70 p-5">
        <View className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
          <Text className="text-xl font-bold text-white">Cancel booking?</Text>
          <Text className="mb-4 mt-2 text-sm text-slate-300">
            {booking?.title}
          </Text>
          <Input
            label="Reason"
            value={reason}
            onChangeText={setReason}
            maxLength={1000}
            placeholder="Why is this booking being cancelled?"
          />
          {validationError ? (
            <Text className="mb-3 text-sm text-red-300">{validationError}</Text>
          ) : null}
          {error ? (
            <Text className="mb-3 text-sm text-red-300">{error}</Text>
          ) : null}
          <View className="flex-row gap-2">
            <Button
              className="flex-1"
              variant="secondary"
              disabled={pending}
              onPress={onClose}
            >
              Keep booking
            </Button>
            <Button
              className="flex-1"
              variant="danger"
              loading={pending}
              onPress={() => {
                const trimmed = reason.trim();
                if (!trimmed) {
                  setValidationError("Enter a cancellation reason.");
                  return;
                }
                setValidationError("");
                onSubmit(trimmed);
              }}
            >
              Confirm cancel
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const tones: Record<
    BookingStatus,
    "amber" | "green" | "red" | "blue" | "gray"
  > = {
    pending: "amber",
    approved: "green",
    rejected: "red",
    completed: "blue",
    cancelled: "gray",
  };
  return <Badge label={status} tone={tones[status]} />;
}

function canCancel(booking: Booking): boolean {
  return booking.status === "pending" || booking.status === "approved";
}
