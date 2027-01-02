import { useEffect, useMemo, useState } from "react";
import * as Clipboard from "expo-clipboard";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import type {
  Invitation,
  InvitationRole,
  InvitationStatus,
} from "@/api/invitations";
import { FilterChips } from "@/components/inventory/InventoryComponents";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { apiErrorMessage, showApiErrorToast } from "@/lib/api-errors";
import { formatTimestamp } from "@/lib/inventory-dates";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import {
  useCreateInvitation,
  useDeleteInvitation,
  useInvitations,
  useRevokeInvitation,
} from "@/hooks/invitations";
import { useAuthStore } from "@/store/auth.store";
import { rolePath } from "@/navigation/role-routes";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";

type RoleFilter = InvitationRole | "all";
type StatusFilter = InvitationStatus | "all";

const roleOptions: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "All roles" },
  { value: "technician", label: "Technician" },
  { value: "teacher", label: "Teacher" },
];

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "revoked", label: "Revoked" },
  { value: "expired", label: "Expired" },
];

export function InvitationsScreen() {
  const role = useAuthStore((state) => state.user?.role);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [createdInvitation, setCreatedInvitation] = useState<Invitation | null>(
    null,
  );
  const debouncedSearch = useDebouncedValue(search.trim());

  const query = useInvitations(
    {
      page,
      limit: 100,
      ...(status === "all" ? {} : { status }),
    },
    role === "dean",
  );
  const createMutation = useCreateInvitation();
  const revokeMutation = useRevokeInvitation();
  const deleteMutation = useDeleteInvitation();

  useEffect(() => {
    if (role && role !== "dean") {
      router.replace(rolePath(role, "dashboard") as never);
    }
  }, [role]);

  useEffect(() => {
    if (query.isError)
      showApiErrorToast(query.error, "Could not load invitations.");
  }, [query.error, query.isError]);

  useEffect(() => {
    if (createMutation.isError) {
      showApiErrorToast(createMutation.error, "Could not create invitation.");
    }
  }, [createMutation.error, createMutation.isError]);

  useEffect(() => {
    if (revokeMutation.isError) {
      showApiErrorToast(revokeMutation.error, "Could not revoke invitation.");
    }
  }, [revokeMutation.error, revokeMutation.isError]);

  useEffect(() => {
    if (deleteMutation.isError) {
      showApiErrorToast(deleteMutation.error, "Could not delete invitation.");
    }
  }, [deleteMutation.error, deleteMutation.isError]);

  const invitations = useMemo(() => {
    const term = debouncedSearch.toLowerCase();
    return (query.data?.data ?? []).filter(
      (invitation) =>
        (roleFilter === "all" || invitation.role === roleFilter) &&
        (!term || invitation.code.toLowerCase().includes(term)),
    );
  }, [debouncedSearch, query.data?.data, roleFilter]);

  if (role !== "dean") {
    return (
      <Screen>
        <Card>
          <Text className="font-semibold text-foreground">
            Invitations are for Deans.
          </Text>
        </Card>
      </Screen>
    );
  }

  function copyCode(code: string) {
    void Clipboard.setStringAsync(code).then(
      () => showToast("Invitation code copied."),
      () => showToast("Could not copy the invitation code.", "error"),
    );
  }

  function createInvitation(
    roleValue: InvitationRole,
    expiresInDays: number,
    maxUses: number,
  ) {
    createMutation.mutate(
      { role: roleValue, expiresInDays, maxUses },
      {
        onSuccess: (invitation) => {
          setCreatedInvitation(invitation);
          setCreateOpen(false);
          setPage(1);
          showToast("Invitation created.");
        },
      },
    );
  }

  function confirmRevoke(invitation: Invitation) {
    Alert.alert(
      "Revoke invitation?",
      `The code ${invitation.code} will no longer be usable.`,
      [
        { text: "Keep invitation", style: "cancel" },
        {
          text: "Revoke",
          style: "destructive",
          onPress: () =>
            revokeMutation.mutate(invitation.id, {
              onSuccess: () => showToast("Invitation revoked."),
            }),
        },
      ],
    );
  }

  function confirmDelete(invitation: Invitation) {
    Alert.alert(
      "Delete invitation?",
      "This will remove the invitation from the list.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            deleteMutation.mutate(invitation.id, {
              onSuccess: () => showToast("Invitation deleted."),
            }),
        },
      ],
    );
  }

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
          <Text className="text-2xl font-bold text-foreground">Invitations</Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            Share a code to invite school staff.
          </Text>
        </View>
        <Button className="px-3" onPress={() => setCreateOpen(true)}>
          + New
        </Button>
      </View>

      {createdInvitation ? (
        <Card className="mb-4 border border-success">
          <Text className="text-sm font-medium text-success-soft-foreground">
            Invitation created
          </Text>
          <Text
            selectable
            className="my-3 font-mono text-2xl font-bold tracking-widest text-foreground"
          >
            {createdInvitation.code}
          </Text>
          <View className="flex-row items-center justify-between">
            <Text className="flex-1 text-sm capitalize text-muted-foreground">
              {createdInvitation.role} · expires{" "}
              {formatTimestamp(createdInvitation.expiresAt)}
            </Text>
            <Button
              className="ml-3 px-3"
              onPress={() => copyCode(createdInvitation.code)}
            >
              Copy
            </Button>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCreatedInvitation(null)}
            className="mt-3 self-start"
          >
            <Text className="text-xs text-muted-foreground">Dismiss</Text>
          </Pressable>
        </Card>
      ) : null}

      <Input
        label="Search code"
        value={search}
        onChangeText={(value) => {
          setSearch(value);
          setPage(1);
        }}
        placeholder="Invitation code"
        autoCapitalize="characters"
      />
      <Text className="mb-1 text-sm font-medium text-muted-foreground">Role</Text>
      <FilterChips
        accessibilityLabel="Invitation role filters"
        options={roleOptions}
        selected={roleFilter}
        onChange={(value) => {
          setRoleFilter(value);
          setPage(1);
        }}
      />
      <Text className="mb-1 text-sm font-medium text-muted-foreground">Status</Text>
      <FilterChips
        accessibilityLabel="Invitation status filters"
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
            Could not load invitations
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
      ) : invitations.length === 0 ? (
        <Card>
          <Text className="font-semibold text-foreground">No invitations yet</Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            {debouncedSearch
              ? "No invitation codes match your search."
              : "Create a code for a teacher or technician."}
          </Text>
          <Button className="mt-4" onPress={() => setCreateOpen(true)}>
            Create invitation
          </Button>
        </Card>
      ) : (
        invitations.map((invitation) => (
          <InvitationCard
            key={invitation.id}
            invitation={invitation}
            onCopy={() => copyCode(invitation.code)}
            onRevoke={() => confirmRevoke(invitation)}
            onDelete={() => confirmDelete(invitation)}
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

      <CreateInvitationModal
        visible={createOpen}
        pending={createMutation.isPending}
        error={
          createMutation.isError
            ? apiErrorMessage(
                createMutation.error,
                "Could not create invitation.",
              )
            : undefined
        }
        onClose={() => {
          setCreateOpen(false);
          createMutation.reset();
        }}
        onSubmit={createInvitation}
      />
    </Screen>
  );
}

function InvitationCard({
  invitation,
  onCopy,
  onRevoke,
  onDelete,
}: {
  invitation: Invitation;
  onCopy: () => void;
  onRevoke: () => void;
  onDelete: () => void;
}) {
  const expiresAt = new Date(invitation.expiresAt);
  const remainingMs = expiresAt.getTime() - Date.now();
  const expired = invitation.status === "expired" || remainingMs < 0;
  const expiresDay = new Date(expiresAt);
  const today = new Date();
  expiresDay.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const calendarDaysUntilExpiry = Math.ceil(
    (expiresDay.getTime() - today.getTime()) / (24 * 60 * 60 * 1000),
  );
  const expiresSoon = !expired && calendarDaysUntilExpiry <= 3;

  return (
    <Card className="mb-3">
      <View className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
        <Badge label={invitation.role} tone="blue" />
        <Badge
          label={invitation.status}
          tone={
            invitation.status === "active"
              ? "green"
              : invitation.status === "revoked"
                ? "red"
                : "gray"
          }
        />
      </View>
      <Text
        selectable
        className="mb-3 font-mono text-2xl font-bold tracking-widest text-foreground"
      >
        {invitation.code}
      </Text>
      <InfoLine
        label="Created by"
        value={invitation.createdBy?.fullName ?? "Unknown"}
      />
      <InfoLine label="Expires" value={formatTimestamp(invitation.expiresAt)} />
      <InfoLine
        label="Uses"
        value={`${invitation.usedCount} / ${invitation.maxUses}`}
      />
      {expired ? (
        <Badge label="Expired" tone="gray" />
      ) : expiresSoon ? (
        <Badge label="Expires soon" tone="amber" />
      ) : null}
      <View className="mt-4 flex-row flex-wrap gap-2">
        <Button className="flex-1" variant="secondary" onPress={onCopy}>
          Copy code
        </Button>
        {invitation.status === "active" ? (
          <Button className="flex-1" variant="danger" onPress={onRevoke}>
            Revoke
          </Button>
        ) : null}
        <Button className="flex-1" variant="ghost" onPress={onDelete}>
          Delete
        </Button>
      </View>
    </Card>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <View className="mb-2 flex-row justify-between gap-3">
      <Text className="text-sm text-muted-foreground">{label}</Text>
      <Text className="flex-1 text-right text-sm text-foreground">{value}</Text>
    </View>
  );
}

function CreateInvitationModal({
  visible,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (
    role: InvitationRole,
    expiresInDays: number,
    maxUses: number,
  ) => void;
}) {
  const [role, setRole] = useState<InvitationRole>("technician");
  const [expiry, setExpiry] = useState<"1" | "7" | "30">("7");
  const [maxUses, setMaxUses] = useState("1");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (!visible) {
      setRole("technician");
      setExpiry("7");
      setMaxUses("1");
      setValidationError("");
    }
  }, [visible]);

  function close() {
    setRole("technician");
    setExpiry("7");
    setMaxUses("1");
    setValidationError("");
    onClose();
  }

  function submit() {
    const uses = Number(maxUses);
    if (!Number.isInteger(uses) || uses < 1 || uses > 10) {
      setValidationError("Max uses must be a whole number from 1 to 10.");
      return;
    }
    setValidationError("");
    onSubmit(role, Number(expiry), uses);
  }

  return (
    <Modal
      transparent
      animationType="slide"
      visible={visible}
      onRequestClose={close}
    >
      <View className="flex-1 justify-end bg-overlay">
        <View className="max-h-[90%] rounded-t-3xl border border-border bg-background p-5">
          <ScrollView keyboardShouldPersistTaps="handled">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-foreground">
                New invitation
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={close}
                disabled={pending}
              >
                <Text className="px-2 py-1 text-link">Close</Text>
              </Pressable>
            </View>
            <Text className="mb-1 text-sm font-medium text-muted-foreground">
              Role
            </Text>
            <FilterChips
              accessibilityLabel="New invitation role"
              options={[
                { value: "technician", label: "Technician" },
                { value: "teacher", label: "Teacher" },
              ]}
              selected={role}
              onChange={setRole}
            />
            <Text className="mb-1 text-sm font-medium text-muted-foreground">
              Expires in
            </Text>
            <FilterChips
              accessibilityLabel="Invitation expiry"
              options={[
                { value: "1", label: "1 day" },
                { value: "7", label: "7 days" },
                { value: "30", label: "30 days" },
              ]}
              selected={expiry}
              onChange={setExpiry}
            />
            <Input
              label="Maximum uses (1–10)"
              value={maxUses}
              onChangeText={setMaxUses}
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text className="mb-4 text-xs text-muted-foreground">
              The invitation endpoint accepts a duration in days; custom dates
              and notes are not supported.
            </Text>
            {validationError ? (
              <Text className="mb-3 text-sm text-destructive-soft-foreground">
                {validationError}
              </Text>
            ) : null}
            {error ? (
              <Text className="mb-3 text-sm text-destructive-soft-foreground">{error}</Text>
            ) : null}
            <Button onPress={submit} loading={pending}>
              Create invitation
            </Button>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
