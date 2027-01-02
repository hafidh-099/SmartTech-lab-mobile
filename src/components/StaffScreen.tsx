import { useEffect, useMemo, useState } from "react";
import * as Clipboard from "expo-clipboard";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { FilterChips } from "@/components/inventory/InventoryComponents";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import type {
  Invitation,
  StaffMember,
  StaffRole,
  StaffStatus,
} from "@/api/staff";
import { apiErrorMessage, showApiErrorToast } from "@/lib/api-errors";
import { formatTimestamp } from "@/lib/inventory-dates";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import {
  useCreateStaffInvitation,
  useStaff,
  useUpdateStaffRole,
  useUpdateStaffStatus,
} from "@/hooks/staff";
import { useAuthStore } from "@/store/auth.store";
import { rolePath } from "@/navigation/role-routes";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";

type RoleFilter = StaffRole | "all";
type StatusFilter = StaffStatus | "all";

const roleOptions: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "dean", label: "Dean" },
  { value: "technician", label: "Technician" },
  { value: "teacher", label: "Teacher" },
];

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "inactive", label: "Inactive" },
];

export function StaffScreen() {
  const currentRole = useAuthStore((state) => state.user?.role);
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteRole, setInviteRole] = useState<"technician" | "teacher">(
    "technician",
  );
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [roleTarget, setRoleTarget] = useState<StaffMember | null>(null);
  const [selectedRole, setSelectedRole] = useState<"technician" | "teacher">(
    "technician",
  );
  const debouncedSearch = useDebouncedValue(search.trim());

  const query = useStaff(
    {
      page,
      limit: 100,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(roleFilter === "all" ? {} : { role: roleFilter }),
      ...(status === "all" ? {} : { status }),
    },
    currentRole === "dean",
  );
  const statusMutation = useUpdateStaffStatus();
  const roleMutation = useUpdateStaffRole();
  const inviteMutation = useCreateStaffInvitation();

  useEffect(() => {
    if (currentRole && currentRole !== "dean") {
      router.replace(rolePath(currentRole, "dashboard") as never);
    }
  }, [currentRole]);

  useEffect(() => {
    if (query.isError) showApiErrorToast(query.error, "Could not load staff.");
  }, [query.error, query.isError]);

  useEffect(() => {
    if (statusMutation.isError) {
      showApiErrorToast(statusMutation.error, "Could not update staff status.");
    }
  }, [statusMutation.error, statusMutation.isError]);

  useEffect(() => {
    if (inviteMutation.isError) {
      showApiErrorToast(inviteMutation.error, "Could not create invitation.");
    }
  }, [inviteMutation.error, inviteMutation.isError]);

  useEffect(() => {
    if (roleMutation.isError) {
      showApiErrorToast(roleMutation.error, "Could not update staff role.");
    }
  }, [roleMutation.error, roleMutation.isError]);

  const staff = useMemo(() => {
    const term = debouncedSearch.toLowerCase();
    return (query.data?.data ?? [])
      .filter((member) => member.role !== "super_admin")
      .filter(
        (member) =>
          !term ||
          member.fullName.toLowerCase().includes(term) ||
          member.email.toLowerCase().includes(term),
      );
  }, [debouncedSearch, query.data?.data]);

  if (currentRole !== "dean") {
    return (
      <Screen>
        <Card>
          <Text className="font-semibold text-foreground">
            Staff management is for Deans.
          </Text>
        </Card>
      </Screen>
    );
  }

  function changeRole(value: RoleFilter) {
    setPage(1);
    setRoleFilter(value);
  }

  function changeStatus(value: StatusFilter) {
    setPage(1);
    setStatus(value);
  }

  function updateMemberStatus(
    member: StaffMember,
    nextStatus: "active" | "inactive",
  ) {
    if (
      member.id === currentUserId ||
      member.role === "dean" ||
      member.role === "super_admin"
    ) {
      return;
    }
    statusMutation.mutate(
      { userId: member.id, status: nextStatus },
      {
        onSuccess: () => {
          showToast(
            nextStatus === "active"
              ? "Staff member activated."
              : "Staff member deactivated.",
          );
        },
      },
    );
  }

  function requestDeactivate(member: StaffMember) {
    Alert.alert(
      "Deactivate staff member?",
      `This will deactivate ${member.fullName} and revoke their active sessions.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Deactivate",
          style: "destructive",
          onPress: () => updateMemberStatus(member, "inactive"),
        },
      ],
    );
  }

  function openRoleChange(member: StaffMember) {
    if (
      member.id === currentUserId ||
      member.role === "dean" ||
      member.role === "super_admin"
    ) {
      return;
    }
    setSelectedRole(member.role === "teacher" ? "teacher" : "technician");
    setRoleTarget(member);
  }

  function changeStaffRole() {
    if (!roleTarget) return;
    roleMutation.mutate(
      { userId: roleTarget.id, role: selectedRole },
      {
        onSuccess: () => {
          setRoleTarget(null);
          showToast("Staff role updated.");
        },
      },
    );
  }

  async function copyInvitationCode(code: string) {
    try {
      await Clipboard.setStringAsync(code);
      showToast("Invitation code copied.");
    } catch {
      showToast("Could not copy the invitation code.", "error");
    }
  }

  function createInvitation() {
    const days = Number(expiresInDays);
    if (!Number.isInteger(days) || days < 1 || days > 30) {
      showToast("Expiry must be a whole number from 1 to 30 days.", "error");
      return;
    }
    inviteMutation.mutate(
      { role: inviteRole, expiresInDays: days },
      {
        onSuccess: (created) => {
          setInvitation(created);
          showToast("Invitation created.");
        },
      },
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
          <Text className="text-2xl font-bold text-foreground">Staff</Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            Manage members of your school.
          </Text>
        </View>
        <View className="flex-row gap-2">
          <Button
            variant="secondary"
            className="px-3"
            onPress={() => router.push("/(app)/(dean)/invitations" as never)}
          >
            Codes
          </Button>
          <Button onPress={() => setInviteOpen(true)} className="px-3">
            Invite
          </Button>
        </View>
      </View>

      <Input
        label="Search staff"
        value={search}
        onChangeText={(value) => {
          setSearch(value);
          setPage(1);
        }}
        placeholder="Name or email"
        autoCapitalize="none"
        returnKeyType="search"
      />
      <Text className="mb-1 text-sm font-medium text-muted-foreground">Role</Text>
      <FilterChips
        accessibilityLabel="Staff role filters"
        options={roleOptions}
        selected={roleFilter}
        onChange={changeRole}
      />
      <Text className="mb-1 text-sm font-medium text-muted-foreground">Status</Text>
      <FilterChips
        accessibilityLabel="Staff status filters"
        options={statusOptions}
        selected={status}
        onChange={changeStatus}
      />

      {query.isLoading ? (
        <ActivityIndicator className="mt-8" color={colors.primaryLight} />
      ) : query.isError && !query.data ? (
        <Card>
          <Text className="font-semibold text-destructive-soft-foreground">
            Could not load staff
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
      ) : staff.length === 0 ? (
        <Card>
          <Text className="font-semibold text-foreground">No staff found</Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            {debouncedSearch
              ? "Try another name or email."
              : "Invite a staff member to get started."}
          </Text>
        </Card>
      ) : (
        staff.map((member) => (
          <StaffCard
            key={member.id}
            member={member}
            currentUserId={currentUserId}
            pending={statusMutation.isPending}
            onActivate={() => updateMemberStatus(member, "active")}
            onDeactivate={() => requestDeactivate(member)}
            onChangeRole={() => openRoleChange(member)}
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

      <InvitationModal
        visible={inviteOpen}
        role={inviteRole}
        expiresInDays={expiresInDays}
        invitation={invitation}
        pending={inviteMutation.isPending}
        error={
          inviteMutation.isError
            ? apiErrorMessage(
                inviteMutation.error,
                "Could not create invitation.",
              )
            : undefined
        }
        onRoleChange={setInviteRole}
        onDaysChange={setExpiresInDays}
        onCreate={createInvitation}
        onCopy={() => invitation && void copyInvitationCode(invitation.code)}
        onClose={() => {
          setInviteOpen(false);
          setInvitation(null);
          inviteMutation.reset();
        }}
      />
      <RoleChangeModal
        member={roleTarget}
        role={selectedRole}
        pending={roleMutation.isPending}
        error={
          roleMutation.isError
            ? apiErrorMessage(
                roleMutation.error,
                "Could not update staff role.",
              )
            : undefined
        }
        onRoleChange={setSelectedRole}
        onClose={() => {
          setRoleTarget(null);
          roleMutation.reset();
        }}
        onSubmit={changeStaffRole}
      />
    </Screen>
  );
}

function StaffCard({
  member,
  currentUserId,
  pending,
  onActivate,
  onDeactivate,
  onChangeRole,
}: {
  member: StaffMember;
  currentUserId?: string;
  pending: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
  onChangeRole: () => void;
}) {
  const isProtected =
    member.id === currentUserId ||
    member.role === "dean" ||
    member.role === "super_admin";
  const initials = member.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <Card className="mb-3">
      <View className="flex-row items-start">
        <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-primary-soft">
          <Text className="font-bold text-link">{initials || "?"}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">
            {member.fullName}
          </Text>
          <Text className="mt-1 text-sm text-muted-foreground">{member.email}</Text>
          <View className="mt-3 flex-row flex-wrap gap-2">
            <Badge label={member.role.replace("_", " ")} tone="blue" />
            <Badge
              label={member.status}
              tone={
                member.status === "active"
                  ? "green"
                  : member.status === "pending"
                    ? "amber"
                    : "gray"
              }
            />
          </View>
          <Text className="mt-3 text-xs text-muted-foreground">
            Last login:{" "}
            {member.lastLoginAt ? formatTimestamp(member.lastLoginAt) : "Never"}
          </Text>
        </View>
      </View>
      {!isProtected ? (
        <View className="mt-4 flex-row gap-2">
          <Button className="flex-1" variant="secondary" onPress={onChangeRole}>
            Change role
          </Button>
          <Button
            className="flex-1"
            variant={member.status === "active" ? "danger" : "secondary"}
            loading={pending}
            onPress={member.status === "active" ? onDeactivate : onActivate}
          >
            {member.status === "active" ? "Deactivate" : "Activate"}
          </Button>
        </View>
      ) : null}
    </Card>
  );
}

function RoleChangeModal({
  member,
  role,
  pending,
  error,
  onRoleChange,
  onClose,
  onSubmit,
}: {
  member: StaffMember | null;
  role: "technician" | "teacher";
  pending: boolean;
  error?: string;
  onRoleChange: (role: "technician" | "teacher") => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <Modal
      transparent
      animationType="slide"
      visible={member !== null}
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-overlay">
        <View className="rounded-t-3xl border border-border bg-background p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="flex-1 pr-3 text-xl font-bold text-foreground">
              Change role
            </Text>
            <Pressable onPress={onClose} accessibilityRole="button">
              <Text className="px-2 py-1 text-link">Close</Text>
            </Pressable>
          </View>
          {member ? (
            <Text className="mb-3 text-sm text-muted-foreground">
              {member.fullName}
            </Text>
          ) : null}
          <FilterChips
            accessibilityLabel="Staff member role"
            options={[
              { value: "technician", label: "Technician" },
              { value: "teacher", label: "Teacher" },
            ]}
            selected={role}
            onChange={onRoleChange}
          />
          {error ? (
            <Text className="mb-3 text-sm text-destructive-soft-foreground">{error}</Text>
          ) : null}
          <Button onPress={onSubmit} loading={pending}>
            Update role
          </Button>
        </View>
      </View>
    </Modal>
  );
}

function InvitationModal({
  visible,
  role,
  expiresInDays,
  invitation,
  pending,
  error,
  onRoleChange,
  onDaysChange,
  onCreate,
  onCopy,
  onClose,
}: {
  visible: boolean;
  role: "technician" | "teacher";
  expiresInDays: string;
  invitation: Invitation | null;
  pending: boolean;
  error?: string;
  onRoleChange: (role: "technician" | "teacher") => void;
  onDaysChange: (value: string) => void;
  onCreate: () => void;
  onCopy: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      transparent
      animationType="slide"
      visible={visible}
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-overlay">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View className="max-h-[90%] rounded-t-3xl border border-border bg-background p-5">
            <ScrollView keyboardShouldPersistTaps="handled">
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="text-xl font-bold text-foreground">
                  Invite staff
                </Text>
                <Pressable onPress={onClose} accessibilityRole="button">
                  <Text className="px-2 py-1 text-link">Close</Text>
                </Pressable>
              </View>
              {!invitation ? (
                <>
                  <Text className="mb-2 text-sm font-medium text-muted-foreground">
                    Role
                  </Text>
                  <FilterChips
                    accessibilityLabel="Invitation role"
                    options={[
                      { value: "technician", label: "Technician" },
                      { value: "teacher", label: "Teacher" },
                    ]}
                    selected={role}
                    onChange={onRoleChange}
                  />
                  <Input
                    label="Expires in days (1–30)"
                    value={expiresInDays}
                    onChangeText={onDaysChange}
                    keyboardType="number-pad"
                    maxLength={2}
                  />
                  <Text className="mb-4 text-xs text-muted-foreground">
                    The invitation can be used once. Share the generated code
                    with the staff member.
                  </Text>
                  {error ? (
                    <Text className="mb-3 text-sm text-destructive-soft-foreground">{error}</Text>
                  ) : null}
                  <Button onPress={onCreate} loading={pending}>
                    Create invitation
                  </Button>
                </>
              ) : (
                <Card>
                  <Text className="text-sm text-muted-foreground">
                    Invitation code
                  </Text>
                  <Text
                    selectable
                    className="my-3 text-2xl font-bold tracking-widest text-foreground"
                  >
                    {invitation.code}
                  </Text>
                  <Text className="mb-4 text-sm text-muted-foreground">
                    Expires {formatTimestamp(invitation.expiresAt)} · one use
                  </Text>
                  <Button className="mb-3" onPress={onCopy}>
                    Copy code
                  </Button>
                  <Button variant="secondary" onPress={onClose}>
                    Done
                  </Button>
                </Card>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
