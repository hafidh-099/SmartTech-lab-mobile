import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { Booking, BookingStatus } from "@/api/bookings";
import { FilterChips } from "@/components/inventory/InventoryComponents";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import {
  useApproveBooking,
  useBookingDetails,
  useBookings,
  useCancelBooking,
  useCompleteBooking,
  useRejectBooking,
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
  const isTechnician = role === "technician";
  const allowed = isDean || isTeacher || isTechnician;
  const queryRole = isDean ? "dean" : isTechnician ? "technician" : "teacher";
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
      limit: isDean ? 20 : 100,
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
          <Text className="font-semibold text-foreground">
            Bookings are available to lab staff and Teachers.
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
      {isDean || isTechnician ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace(homePath(role) as never);
          }}
          className="mb-3 h-10 w-10 items-center justify-center rounded-full bg-surface"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
      ) : null}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-2xl font-bold text-foreground">
            {isTeacher ? "My Bookings" : "Bookings"}
          </Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            {isTechnician
              ? "Review and manage lab session requests."
              : isTeacher
                ? "Request and track your lab sessions."
                : "All laboratory session requests for your school."}
          </Text>
        </View>
        {isTeacher ? (
          <Button className="px-3" onPress={() => setCreateOpen(true)}>
            + New
          </Button>
        ) : null}
      </View>

      {(isDean || isTechnician) && status === "all" && query.data ? (
        <Card className="mb-4">
          <Text className="mb-2 text-sm font-medium text-muted-foreground">
            Status counts on this page
          </Text>
          <Text className="text-sm text-foreground">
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
      <Text className="mb-1 text-sm font-medium text-muted-foreground">Status</Text>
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
          <Text className="font-semibold text-destructive-soft-foreground">
            Could not load bookings
          </Text>
          <Text className="mt-2 text-sm text-muted-foreground">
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
          <Text className="font-semibold text-foreground">No bookings found</Text>
          <Text className="mt-1 text-sm text-muted-foreground">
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
            isTeacher={isTeacher}
            isTechnician={isTechnician}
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
          <Text className="text-sm text-muted-foreground">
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
        isTechnician={isTechnician}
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
  isTeacher,
  isTechnician,
  onOpen,
  onCancel,
}: {
  booking: Booking;
  isTeacher: boolean;
  isTechnician: boolean;
  onOpen: () => void;
  onCancel: () => void;
}) {
  return (
    <Card className="mb-3">
      <Pressable accessibilityRole="button" onPress={onOpen}>
        <View className="flex-row items-start justify-between gap-2">
          <Text className="flex-1 text-base font-semibold text-foreground">
            {booking.title}
          </Text>
          <BookingStatusBadge status={booking.status} />
        </View>
        <Text className="mt-1 text-sm text-link">{booking.topic}</Text>
        <Text className="mt-2 text-sm text-muted-foreground">
          {booking.lab?.name ?? "Lab unavailable"} · {booking.className} ·{" "}
          {booking.studentCount} students
        </Text>
        {!isTeacher ? (
          <Text className="mt-1 text-sm text-muted-foreground">
            Requested by {booking.teacher?.fullName ?? "Unknown"}
          </Text>
        ) : null}
        <Text className="mt-2 text-sm text-muted-foreground">
          {formatTimestamp(booking.startTime)} –{" "}
          {formatTimestamp(booking.endTime)}
        </Text>
        <View className="mt-2 flex-row flex-wrap items-center gap-2">
          <Text className="text-xs text-muted-foreground">
            {booking.items?.length ?? 0} requested item
            {booking.items?.length === 1 ? "" : "s"}
          </Text>
          <Badge
            label={booking.priority}
            tone={booking.priority === "urgent" ? "amber" : "gray"}
          />
        </View>
        <Text className="mt-2 text-xs font-medium text-link">
          View details
        </Text>
      </Pressable>
      {!isTechnician && canCancel(booking) ? (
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
  isTechnician,
  onClose,
  onCancel,
}: {
  bookingId: string;
  isDean: boolean;
  isTechnician: boolean;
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
      <View className="flex-1 justify-end bg-overlay">
        <View className="max-h-[90%] rounded-t-3xl border border-border bg-background p-5">
          <ScrollView>
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="flex-1 pr-3 text-xl font-bold text-foreground">
                Booking details
              </Text>
              <Pressable accessibilityRole="button" onPress={onClose}>
                <Text className="px-2 py-1 text-link">Close</Text>
              </Pressable>
            </View>
            {query.isLoading ? (
              <ActivityIndicator className="my-8" color={colors.primaryLight} />
            ) : null}
            {query.isError ? (
              <Card>
                <Text className="font-semibold text-destructive-soft-foreground">
                  Could not load booking details
                </Text>
                <Text className="mt-2 text-sm text-muted-foreground">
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
                  <Badge
                    label={booking.priority}
                    tone={booking.priority === "urgent" ? "amber" : "gray"}
                  />
                </View>
                <Text className="mb-1 text-lg font-bold text-foreground">
                  {booking.title}
                </Text>
                <Text className="mb-4 text-sm text-link">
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
                <DetailLine
                  label="Created"
                  value={formatTimestamp(booking.createdAt)}
                />
                <Text className="mb-2 mt-4 text-base font-semibold text-foreground">
                  Requested items ·{" "}
                  {booking.items.filter((item) => item.chemicalId).length} chemicals ·{" "}
                  {booking.items.filter((item) => item.equipmentId).length} equipment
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
                    const hasStockHint = available !== undefined;
                    const isOverStock =
                      hasStockHint &&
                      Number(item.quantity) > Number(available);
                    return (
                      <Card
                        key={
                          item.id ??
                          `${item.chemicalId ?? item.equipmentId}-${index}`
                        }
                        className="mb-2"
                      >
                        <View className="mb-1 flex-row items-center">
                          <Ionicons
                            name={item.chemicalId ? "flask-outline" : "construct-outline"}
                            size={17}
                            color={colors.primaryLight}
                          />
                          <Text className="ml-2 text-xs uppercase text-muted-foreground">
                            {item.chemicalId ? "Chemical" : "Equipment"}
                          </Text>
                        </View>
                        <Text className="font-medium text-foreground">{name}</Text>
                        <Text
                          className={`mt-1 text-sm ${isOverStock ? "text-destructive-soft-foreground" : "text-muted-foreground"}`}
                        >
                          Requested {item.quantity} {item.unit} · Available{" "}
                          {hasStockHint ? `${available} ${item.unit}` : "—"}
                        </Text>
                        {isOverStock ? (
                          <Text className="mt-1 text-xs text-destructive-soft-foreground">
                            Requested quantity exceeds current stock.
                          </Text>
                        ) : null}
                      </Card>
                    );
                  })
                ) : (
                  <Text className="text-sm text-muted-foreground">
                    No items were requested.
                  </Text>
                )}
                {booking.approvedAt || booking.approvedBy ? (
                  <Card className="mt-3">
                    <Text className="font-semibold text-foreground">
                      Approval timeline
                    </Text>
                    <Text className="mt-1 text-sm text-muted-foreground">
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
                    <Text className="font-semibold text-warning-soft-foreground">
                      Reschedule request
                    </Text>
                    <Text className="mt-1 text-sm text-foreground">
                      {formatTimestamp(booking.proposedStartTime)}
                      {booking.proposedEndTime
                        ? ` – ${formatTimestamp(booking.proposedEndTime)}`
                        : ""}
                    </Text>
                    {booking.rescheduleNote ? (
                      <Text className="mt-1 text-sm text-muted-foreground">
                        {booking.rescheduleNote}
                      </Text>
                    ) : null}
                  </Card>
                ) : null}
                {!isTechnician && canCancel(booking) ? (
                  <Button
                    className="mt-4"
                    variant="danger"
                    onPress={() => onCancel(booking)}
                  >
                    {isDean ? "Cancel booking" : "Cancel my booking"}
                  </Button>
                ) : null}
                {isTechnician ? (
                  <TechnicianBookingActions
                    booking={booking}
                    onSuccess={() => void query.refetch()}
                  />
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
    <View className="mb-3 border-b border-border pb-3">
      <Text className="text-xs uppercase text-muted-foreground">{label}</Text>
      <Text className="mt-1 text-sm text-foreground">{value}</Text>
    </View>
  );
}

type TechnicianAction = "approve" | "reject" | "complete";

function TechnicianBookingActions({
  booking,
  onSuccess,
}: {
  booking: Booking;
  onSuccess: () => void;
}) {
  const [action, setAction] = useState<TechnicianAction | null>(null);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [deductInventory, setDeductInventory] = useState(true);
  const [validationError, setValidationError] = useState("");
  const approveMutation = useApproveBooking();
  const rejectMutation = useRejectBooking();
  const completeMutation = useCompleteBooking();
  const mutation =
    action === "approve"
      ? approveMutation
      : action === "reject"
        ? rejectMutation
        : completeMutation;
  const mutationError = mutation.isError
    ? apiErrorMessage(mutation.error, "Could not update booking.")
    : undefined;

  useEffect(() => {
    if (approveMutation.isError) {
      showApiErrorToast(approveMutation.error, "Could not approve booking.");
    }
  }, [approveMutation.error, approveMutation.isError]);
  useEffect(() => {
    if (rejectMutation.isError) {
      showApiErrorToast(rejectMutation.error, "Could not reject booking.");
    }
  }, [rejectMutation.error, rejectMutation.isError]);
  useEffect(() => {
    if (completeMutation.isError) {
      showApiErrorToast(completeMutation.error, "Could not complete booking.");
    }
  }, [completeMutation.error, completeMutation.isError]);

  function openAction(nextAction: TechnicianAction) {
    approveMutation.reset();
    rejectMutation.reset();
    completeMutation.reset();
    setNote("");
    setReason("");
    setValidationError("");
    setDeductInventory(true);
    setAction(nextAction);
  }

  function closeAction() {
    if (mutation.isPending) return;
    setAction(null);
    setValidationError("");
  }

  function submitAction() {
    if (!action) return;
    if (action === "approve") {
      const trimmedNote = note.trim();
      if (trimmedNote.length > 255) {
        setValidationError("Approval note must be 255 characters or fewer.");
        return;
      }
      approveMutation.mutate(
        {
          id: booking.id,
          ...(trimmedNote ? { note: trimmedNote } : {}),
        },
        {
          onSuccess: () => {
            setAction(null);
            showToast("Booking approved.");
            onSuccess();
          },
        },
      );
      return;
    }
    if (action === "reject") {
      const trimmedReason = reason.trim();
      if (trimmedReason.length < 5 || trimmedReason.length > 1000) {
        setValidationError("Enter a rejection reason between 5 and 1000 characters.");
        return;
      }
      rejectMutation.mutate(
        { id: booking.id, reason: trimmedReason },
        {
          onSuccess: () => {
            setAction(null);
            showToast("Booking rejected.");
            onSuccess();
          },
        },
      );
      return;
    }
    completeMutation.mutate(
      { id: booking.id, deductInventory },
      {
        onSuccess: () => {
          setAction(null);
          showToast("Booking completed.");
          onSuccess();
        },
      },
    );
  }

  const actionTitle =
    action === "approve"
      ? "Approve booking?"
      : action === "reject"
        ? "Reject booking?"
        : "Complete booking?";

  return (
    <>
      {booking.status === "pending" ? (
        <View className="mt-4 flex-row gap-2">
          <Button
            className="flex-1"
            onPress={() => openAction("approve")}
          >
            Approve
          </Button>
          <Button
            className="flex-1"
            variant="danger"
            onPress={() => openAction("reject")}
          >
            Reject
          </Button>
        </View>
      ) : null}
      {booking.status === "approved" && booking.items.length > 0 ? (
        <Button
          className="mt-3"
          onPress={() => openAction("complete")}
        >
          Complete booking
        </Button>
      ) : null}
      <Modal
        transparent
        animationType="fade"
        visible={action !== null}
        onRequestClose={closeAction}
      >
        <View className="flex-1 justify-center bg-overlay p-5">
          <View className="rounded-2xl border border-border bg-background p-5">
            <Text className="text-xl font-bold text-foreground">{actionTitle}</Text>
            <Text className="mb-4 mt-2 text-sm text-muted-foreground">
              {booking.title}
            </Text>
            {action === "approve" ? (
              <Input
                label="Note (optional)"
                value={note}
                onChangeText={setNote}
                maxLength={255}
                placeholder="Add an approval note"
              />
            ) : null}
            {action === "reject" ? (
              <Input
                label="Reason"
                value={reason}
                onChangeText={setReason}
                maxLength={1000}
                placeholder="Why is this request being rejected?"
              />
            ) : null}
            {action === "complete" ? (
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="mr-3 flex-1 text-sm text-foreground">
                  Deduct requested items from inventory
                </Text>
                <Switch
                  value={deductInventory}
                  onValueChange={setDeductInventory}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.text}
                />
              </View>
            ) : null}
            {validationError ? (
              <Text className="mb-3 text-sm text-destructive-soft-foreground">
                {validationError}
              </Text>
            ) : null}
            {mutationError ? (
              <Text className="mb-3 text-sm text-destructive-soft-foreground">{mutationError}</Text>
            ) : null}
            <View className="flex-row gap-2">
              <Button
                className="flex-1"
                variant="secondary"
                disabled={mutation.isPending}
                onPress={closeAction}
              >
                Go back
              </Button>
              <Button
                className="flex-1"
                variant={action === "reject" ? "danger" : "primary"}
                loading={mutation.isPending}
                onPress={submitAction}
              >
                Confirm
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </>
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
      <View className="flex-1 justify-center bg-overlay p-5">
        <View className="rounded-2xl border border-border bg-background p-5">
          <Text className="text-xl font-bold text-foreground">Cancel booking?</Text>
          <Text className="mb-4 mt-2 text-sm text-muted-foreground">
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
            <Text className="mb-3 text-sm text-destructive-soft-foreground">{validationError}</Text>
          ) : null}
          {error ? (
            <Text className="mb-3 text-sm text-destructive-soft-foreground">{error}</Text>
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
