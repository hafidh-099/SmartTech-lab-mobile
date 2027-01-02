import { Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import type { AdminUserStatus, ManagedRoleFilter, ManagedUser } from "@/api/control-center";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  useControlCenterDeans,
  useControlCenterSchool,
  useControlCenterSchools,
  useControlCenterUsers,
  useResetDeanPassword,
  useResetUserPassword,
  useUpdateDeanStatus,
  useUpdateUserStatus,
} from "@/hooks/control-center";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { apiErrorMessage } from "@/lib/api-errors";
import { showToast } from "@/store/toast.store";
import { useAuthStore } from "@/store/auth.store";
import { ControlCenterPage, FilterChips, OneTimePasswordModal, StatusBadge } from "./ControlCenterPage";

type PeopleKind = "deans" | "users";
type StatusFilter = "all" | AdminUserStatus;
type RoleFilter = "all" | ManagedRoleFilter;
const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "inactive", label: "Inactive" },
];
const roleOptions: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "All roles" },
  { value: "dean", label: "Deans" },
  { value: "technician", label: "Technicians" },
  { value: "teacher", label: "Teachers" },
  { value: "super_admin", label: "Super admins" },
];

function PersonCard({
  person,
  kind,
  pending,
  onStatus,
  onResetPassword,
}: {
  person: ManagedUser;
  kind: PeopleKind;
  pending: boolean;
  onStatus: (person: ManagedUser, status: AdminUserStatus) => void;
  onResetPassword: (person: ManagedUser) => void;
}) {
  const protectedAccount = person.role === "super_admin";
  return (
    <Card className="mb-3">
      <View className="flex-row items-start">
        <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-primary-soft">
          <Text className="font-bold text-link">
            {person.fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?"}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="font-semibold text-foreground">{person.fullName}</Text>
          <Text className="mt-1 text-sm text-muted-foreground">{person.email}</Text>
          {person.school ? (
            <Pressable onPress={() => router.push(`/(app)/(superadmin)/school/${person.school?.id}` as never)}>
              <Text className="mt-1 text-xs text-link">{person.school.name}</Text>
            </Pressable>
          ) : null}
          <View className="mt-3 flex-row flex-wrap gap-2">
            <StatusBadge status={person.role} />
            <StatusBadge status={person.status} />
          </View>
          <Text className="mt-3 text-xs text-muted-foreground">
            Last login: {person.lastLoginAt ? new Date(person.lastLoginAt).toLocaleString() : "Never"}
          </Text>
        </View>
      </View>
      {!protectedAccount ? (
        <View className="mt-4 flex-row gap-2">
          <Button
            className="flex-1"
            variant={person.status === "active" ? "danger" : "secondary"}
            loading={pending}
            onPress={() => onStatus(person, person.status === "active" ? "inactive" : "active")}
          >
            {person.status === "active" ? "Deactivate" : "Activate"}
          </Button>
          <Button className="flex-1" variant="secondary" loading={pending} onPress={() => onResetPassword(person)}>
            Reset password
          </Button>
        </View>
      ) : (
        <Text className="mt-3 text-xs text-muted-foreground">Super administrator accounts are protected.</Text>
      )}
      {kind === "deans" && person.status === "inactive" ? (
        <Text className="mt-2 text-xs text-warning-soft-foreground">This dean’s school subscription may be locked.</Text>
      ) : null}
    </Card>
  );
}

export function PeopleScreen({ kind }: { kind: PeopleKind }) {
  const params = useLocalSearchParams<{ school_id?: string }>();
  const currentUser = useAuthStore((state) => state.user);
  const initialSchoolId = typeof params.school_id === "string" ? params.school_id : "all";
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [role, setRole] = useState<RoleFilter>("all");
  const [schoolId, setSchoolId] = useState(initialSchoolId);
  const [schoolPickerOpen, setSchoolPickerOpen] = useState(false);
  const [schoolSearch, setSchoolSearch] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const searchTerm = useDebouncedValue(search.trim());
  const schoolSearchTerm = useDebouncedValue(schoolSearch.trim());
  const schoolOptionsQuery = useControlCenterSchools({
    page: 1,
    limit: 20,
    ...(schoolSearchTerm ? { search: schoolSearchTerm } : {}),
  });
  const selectedSchoolQuery = useControlCenterSchool(schoolId === "all" ? "" : schoolId);
  const queryParams = {
    page,
    limit: 20,
    ...(searchTerm ? { search: searchTerm } : {}),
    ...(status === "all" ? {} : { status }),
    ...(schoolId !== "all" ? { school_id: schoolId } : {}),
    ...(kind === "users" && role !== "all" ? { role } : {}),
  };
  const deansQuery = useControlCenterDeans(queryParams, kind === "deans");
  const usersQuery = useControlCenterUsers(queryParams, kind === "users");
  const query = kind === "deans" ? deansQuery : usersQuery;
  const updateDeanStatus = useUpdateDeanStatus();
  const updateUserStatus = useUpdateUserStatus();
  const resetDeanPassword = useResetDeanPassword();
  const resetUserPassword = useResetUserPassword();
  const people = query.data?.data ?? [];
  const meta = query.data?.meta;
  const selectedSchool = schoolOptionsQuery.data?.data.find((school) => school.id === schoolId);
  const selectedSchoolName = selectedSchool?.name ?? selectedSchoolQuery.data?.name;
  const statusPending = updateDeanStatus.isPending || updateUserStatus.isPending;
  const resetPending = resetDeanPassword.isPending || resetUserPassword.isPending;
  const mutationError =
    updateDeanStatus.error ??
    updateUserStatus.error ??
    resetDeanPassword.error ??
    resetUserPassword.error;

  useEffect(() => {
    setSchoolId(typeof params.school_id === "string" ? params.school_id : "all");
    setPage(1);
  }, [params.school_id]);

  function changeStatus(person: ManagedUser, nextStatus: AdminUserStatus) {
    if (person.id === currentUser?.id || person.role === "super_admin") return;
    Alert.alert(
      nextStatus === "active" ? "Activate account?" : "Deactivate account?",
      nextStatus === "active"
        ? `${person.fullName} will be able to sign in.`
        : `${person.fullName} will lose access. A dean’s school subscription will be locked.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: nextStatus === "active" ? "Activate" : "Deactivate",
          style: nextStatus === "active" ? "default" : "destructive",
          onPress: () => {
            const mutation = kind === "deans" ? updateDeanStatus : updateUserStatus;
            mutation.mutate(
              { id: person.id, status: nextStatus },
              { onSuccess: () => showToast(nextStatus === "active" ? "Account activated." : "Account deactivated.") },
            );
          },
        },
      ],
    );
  }

  function resetPassword(person: ManagedUser) {
    Alert.alert(
      "Reset password?",
      `A new password will be generated and emailed to ${person.email}.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset password",
          style: "destructive",
          onPress: () => {
            const mutation = kind === "deans" ? resetDeanPassword : resetUserPassword;
            mutation.mutate(person.id, {
              onSuccess: (result) => {
                if (result.temporaryPassword) setTemporaryPassword(result.temporaryPassword);
                else showToast("Password reset. A temporary password was emailed.");
              },
            });
          },
        },
      ],
    );
  }

  return (
    <ControlCenterPage
      title={kind === "deans" ? "Deans" : "Users"}
      subtitle={schoolId !== "all" ? "People assigned to this school" : "Manage cross-school accounts"}
      query={query}
    >
      <Input
        label={`Search ${kind}`}
        value={search}
        onChangeText={(value) => { setSearch(value); setPage(1); }}
        placeholder="Name or email"
        autoCapitalize="none"
        returnKeyType="search"
      />
      {kind === "users" ? (
        <>
          <Text className="mb-1 text-sm font-medium text-muted-foreground">Role</Text>
          <FilterChips options={roleOptions} value={role} onChange={(value) => { setRole(value); setPage(1); }} />
        </>
      ) : null}
      <Text className="mb-1 text-sm font-medium text-muted-foreground">School</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose a school filter"
        onPress={() => setSchoolPickerOpen(true)}
        className="mb-3 min-h-11 flex-row items-center justify-between rounded-xl border border-border bg-surface px-3"
      >
        <Text className="text-sm text-foreground">{schoolId === "all" ? "All schools" : selectedSchoolName ?? "Selected school"}</Text>
        <Text className="text-xs text-link">Change</Text>
      </Pressable>
      <Text className="mb-1 text-sm font-medium text-muted-foreground">Status</Text>
      <FilterChips options={statusOptions} value={status} onChange={(value) => { setStatus(value); setPage(1); }} />
      {mutationError ? (
        <Card className="mb-3 border-destructive">
          <Text className="text-sm text-destructive-soft-foreground">{apiErrorMessage(mutationError, "The account action could not be completed.")}</Text>
        </Card>
      ) : null}
      {people.length ? (
        people.map((person) => (
          <PersonCard
            key={person.id}
            person={person}
            kind={kind}
            pending={statusPending || resetPending}
            onStatus={changeStatus}
            onResetPassword={resetPassword}
          />
        ))
      ) : (
        <Card>
          <Text className="font-semibold text-foreground">No {kind} found</Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            {searchTerm ? "Try a different search." : "There are no accounts matching these filters."}
          </Text>
        </Card>
      )}
      {meta && meta.totalPages > 1 ? (
        <View className="my-2 flex-row items-center justify-between">
          <Button variant="secondary" disabled={page <= 1} onPress={() => setPage((value) => value - 1)}>Previous</Button>
          <Text className="text-sm text-muted-foreground">Page {meta.page} of {meta.totalPages}</Text>
          <Button variant="secondary" disabled={page >= meta.totalPages} onPress={() => setPage((value) => value + 1)}>Next</Button>
        </View>
      ) : null}
      <Modal
        visible={schoolPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSchoolPickerOpen(false)}
      >
        <View className="flex-1 justify-center bg-overlay px-4 py-8">
          <Card className="max-h-[80%]">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-foreground">Filter by school</Text>
              <Pressable accessibilityLabel="Close school picker" onPress={() => setSchoolPickerOpen(false)}><Text className="px-2 py-1 text-link">Close</Text></Pressable>
            </View>
            <Input label="Search schools" value={schoolSearch} onChangeText={setSchoolSearch} placeholder="School name, code, or email" autoCapitalize="none" />
            <ScrollView className="max-h-96">
              <Pressable
                onPress={() => { setSchoolId("all"); setPage(1); setSchoolPickerOpen(false); }}
                className="border-b border-border py-3"
              >
                <Text className="font-semibold text-foreground">All schools</Text>
              </Pressable>
              {schoolOptionsQuery.data?.data.map((school) => (
                <Pressable
                  key={school.id}
                  onPress={() => { setSchoolId(school.id); setPage(1); setSchoolPickerOpen(false); }}
                  className="border-b border-border py-3"
                >
                  <Text className="font-semibold text-foreground">{school.name}</Text>
                  <Text className="mt-1 text-xs text-muted-foreground">{school.schoolCode} · {school.region ?? "Region not set"}</Text>
                </Pressable>
              ))}
              {schoolOptionsQuery.isError ? <Text className="py-3 text-sm text-destructive-soft-foreground">Could not load schools.</Text> : null}
              {schoolOptionsQuery.isFetching ? <Text className="py-3 text-sm text-muted-foreground">Loading schools…</Text> : null}
            </ScrollView>
          </Card>
        </View>
      </Modal>
      <OneTimePasswordModal key={temporaryPassword ?? "closed"} password={temporaryPassword} onClose={() => setTemporaryPassword(null)} />
    </ControlCenterPage>
  );
}
