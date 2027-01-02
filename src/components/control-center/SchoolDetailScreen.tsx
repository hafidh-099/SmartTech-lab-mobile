import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import type { AdminUserStatus, SubscriptionStatus } from "@/api/control-center";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useControlCenterSchool, useCreateDean, useDeactivateDean, useDeactivateSchool, useLockSchool, useResetDeanPassword, useUnlockSchool, useUpdateDean, useUpdateDeanStatus, useUpdateSchool, useUpdateSchoolSubscription } from "@/hooks/control-center";
import { apiErrorMessage } from "@/lib/api-errors";
import { formatTimestamp } from "@/lib/inventory-dates";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";
import {
  ControlCenterPage,
  FilterChips,
  OneTimePasswordModal,
  StatusBadge,
} from "./ControlCenterPage";

type Dialog = "school" | "subscription" | "dean" | "dean-edit" | null;
const subscriptionOptions: { value: SubscriptionStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "locked", label: "Locked" },
];

export function SchoolDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useControlCenterSchool(id);
  const updateSchool = useUpdateSchool();
  const updateSubscription = useUpdateSchoolSubscription();
  const createDean = useCreateDean();
  const updateDean = useUpdateDean();
  const updateDeanStatus = useUpdateDeanStatus();
  const deactivateDean = useDeactivateDean();
  const resetDeanPassword = useResetDeanPassword();
  const lockSchool = useLockSchool();
  const unlockSchool = useUnlockSchool();
  const deactivateSchool = useDeactivateSchool();
  const school = query.data;
  const [dialog, setDialog] = useState<Dialog>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [status, setStatus] = useState<SubscriptionStatus>("active");
  const [expiry, setExpiry] = useState("");
  const [deanName, setDeanName] = useState("");
  const [deanEmail, setDeanEmail] = useState("");
  const [deanPhone, setDeanPhone] = useState("");
  const [editDeanName, setEditDeanName] = useState("");
  const [editDeanEmail, setEditDeanEmail] = useState("");
  const [editDeanPhone, setEditDeanPhone] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);

  function openEditSchool() {
    if (!school) return;
    setName(school.name);
    setEmail(school.email);
    setPhone(school.phone ?? "");
    setRegion(school.region ?? "");
    setDistrict(school.district ?? "");
    setDialog("school");
  }

  function openEditSubscription() {
    if (!school) return;
    setStatus(school.subscriptionStatus);
    setExpiry(school.licenseExpiryDate?.slice(0, 10) ?? "");
    setDialog("subscription");
  }

  function saveSchool() {
    if (!school || name.trim().length < 2 || !email.trim()) {
      showToast("Enter a school name and email address.", "error");
      return;
    }
    updateSchool.mutate(
      {
        id: school.id,
        payload: {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          region: region.trim(),
          district: district.trim(),
        },
      },
      {
        onSuccess: () => {
          setDialog(null);
          showToast("School details updated.");
        },
      },
    );
  }

  function saveSubscription() {
    if (!school) return;
    if (expiry && !/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
      showToast("Enter the expiry date as YYYY-MM-DD.", "error");
      return;
    }
    updateSubscription.mutate(
      {
        id: school.id,
        payload: {
          subscription_status: status,
          ...(expiry ? { license_expiry_date: expiry } : {}),
        },
      },
      {
        onSuccess: () => {
          setDialog(null);
          showToast("Subscription updated.");
        },
      },
    );
  }

  function addDean() {
    if (!school || !deanName.trim() || !deanEmail.trim()) {
      showToast("A dean’s full name and email are required.", "error");
      return;
    }
    createDean.mutate(
      {
        schoolId: school.id,
        payload: {
          full_name: deanName.trim(),
          email: deanEmail.trim(),
          ...(deanPhone.trim() ? { phone: deanPhone.trim() } : {}),
        },
      },
      {
        onSuccess: () => {
          setDialog(null);
          setDeanName("");
          setDeanEmail("");
          setDeanPhone("");
          showToast("Dean added. Setup instructions will be sent by email.");
        },
      },
    );
  }

  function editDean() {
    if (!school?.dean || !editDeanName.trim() || !editDeanEmail.trim()) {
      showToast("A dean’s full name and email are required.", "error");
      return;
    }
    updateDean.mutate(
      {
        id: school.dean.id,
        payload: {
          full_name: editDeanName.trim(),
          email: editDeanEmail.trim(),
          phone: editDeanPhone.trim(),
        },
      },
      {
        onSuccess: () => {
          setDialog(null);
          showToast("Dean details updated.");
        },
      },
    );
  }

  function openEditDean() {
    if (!school?.dean) return;
    setEditDeanName(school.dean.fullName);
    setEditDeanEmail(school.dean.email);
    setEditDeanPhone(school.dean.phone ?? "");
    setDialog("dean-edit");
  }

  function confirmLock() {
    if (!school) return;
    const locked = school.subscriptionStatus === "locked";
    Alert.alert(
      locked ? "Unlock this school?" : "Lock this school?",
      locked
        ? `${school.name} will regain access.`
        : `${school.name} users will not be able to access the platform.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: locked ? "Unlock" : "Lock",
          style: locked ? "default" : "destructive",
          onPress: () => {
            const mutation = locked ? unlockSchool : lockSchool;
            mutation.mutate(school.id, {
              onSuccess: () => showToast(locked ? "School unlocked." : "School locked."),
            });
          },
        },
      ],
    );
  }

  function confirmDeactivateSchool() {
    if (!school) return;
    Alert.alert(
      "Deactivate school?",
      `This disables access for ${school.name}; its data is retained, and you can reactivate it later.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Deactivate",
          style: "destructive",
          onPress: () =>
            deactivateSchool.mutate(school.id, {
              onSuccess: () => {
                showToast("School deactivated.");
                router.back();
              },
            }),
        },
      ],
    );
  }

  function confirmReactivateSchool() {
    if (!school) return;
    Alert.alert(
      "Reactivate school?",
      `${school.name} will be marked active again.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reactivate",
          onPress: () =>
            updateSchool.mutate(
              { id: school.id, payload: { is_active: true } },
              { onSuccess: () => showToast("School reactivated.") },
            ),
        },
      ],
    );
  }

  function confirmDeanStatus(status: AdminUserStatus) {
    if (!school?.dean) return;
    const dean = school.dean;
    Alert.alert(
      status === "active" ? "Activate dean?" : "Deactivate dean?",
      status === "active"
        ? `${dean.fullName} will be able to access the school.`
        : `${dean.fullName} will lose access and the school subscription will be locked.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: status === "active" ? "Activate" : "Deactivate",
          style: status === "active" ? "default" : "destructive",
          onPress: () =>
            updateDeanStatus.mutate(
              { id: dean.id, status },
              { onSuccess: () => showToast(status === "active" ? "Dean activated." : "Dean deactivated; school access was locked.") },
            ),
        },
      ],
    );
  }

  function confirmDeleteDean() {
    if (!school?.dean) return;
    const dean = school.dean;
    Alert.alert(
      "Remove dean?",
      `Deactivate ${dean.fullName}? The school subscription will be locked.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () =>
            deactivateDean.mutate(dean.id, {
              onSuccess: () => showToast("Dean deactivated; school access was locked."),
            }),
        },
      ],
    );
  }

  function confirmResetPassword() {
    if (!school?.dean) return;
    Alert.alert(
      "Reset dean password?",
      `A new password will be generated and emailed to ${school.dean.email}.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset password",
          style: "destructive",
          onPress: () =>
            resetDeanPassword.mutate(school.dean!.id, {
              onSuccess: (result) => {
                if (result.temporaryPassword) setTemporaryPassword(result.temporaryPassword);
                else showToast("Password reset. A temporary password was emailed to the dean.");
              },
            }),
        },
      ],
    );
  }

  const mutationError = [
    updateSchool.error,
    updateSubscription.error,
    createDean.error,
    updateDean.error,
    updateDeanStatus.error,
    deactivateDean.error,
    resetDeanPassword.error,
    lockSchool.error,
    unlockSchool.error,
    deactivateSchool.error,
  ].find(Boolean);

  return (
    <ControlCenterPage
      title={school?.name ?? "School"}
      subtitle={school ? `${school.schoolCode} · ${school.region ?? "Region not set"}` : undefined}
      query={query}
      onBack={() => router.back()}
    >
      {school ? (
        <>
          {mutationError ? (
            <Card className="mb-3 border-destructive">
              <Text className="text-sm text-destructive-soft-foreground">{apiErrorMessage(mutationError, "The action could not be completed.")}</Text>
            </Card>
          ) : null}
          <Card className="mb-4">
            <View className="mb-3 flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-xs uppercase tracking-wide text-muted-foreground">School status</Text>
                <View className="mt-2 flex-row flex-wrap gap-2">
                  <StatusBadge status={school.isActive ? school.subscriptionStatus : "inactive"} />
                  {school.subscription ? <StatusBadge status={school.subscription.computedState} /> : null}
                </View>
              </View>
              <Pressable
                accessibilityLabel="Edit school details"
                onPress={openEditSchool}
                className="h-10 w-10 items-center justify-center rounded-full bg-surface-2"
              >
                <Ionicons name="pencil-outline" size={19} color={colors.text} />
              </Pressable>
            </View>
            {[
              ["Email", school.email],
              ["Phone", school.phone],
              ["Region", school.region],
              ["District", school.district],
              ["Created", formatTimestamp(school.createdAt)],
            ].map(([label, value]) => (
              <View key={label} className="border-t border-border py-3">
                <Text className="text-xs uppercase tracking-wide text-muted-foreground">{label}</Text>
                <Text className="mt-1 text-sm text-foreground">{value || "Not set"}</Text>
              </View>
            ))}
          </Card>

          <Card className="mb-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-foreground">Subscription</Text>
              <Pressable onPress={openEditSubscription} className="rounded-full bg-surface-2 px-3 py-2">
                <Text className="text-xs font-semibold text-link">Edit</Text>
              </Pressable>
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-sm text-muted-foreground">License expiry</Text>
              <Text className="text-sm font-medium text-foreground">
                {school.licenseExpiryDate ? new Date(school.licenseExpiryDate).toLocaleDateString() : "Not set"}
              </Text>
            </View>
            {school.subscription?.daysRemaining !== null && school.subscription?.daysRemaining !== undefined ? (
              <Text className="mt-2 text-xs text-muted-foreground">{school.subscription.daysRemaining} days remaining</Text>
            ) : null}
          </Card>

          <Card className="mb-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-foreground">School activity</Text>
              <Pressable onPress={() => router.push(`/(app)/(superadmin)/users?school_id=${school.id}` as never)}>
                <Text className="text-sm font-semibold text-link">View users</Text>
              </Pressable>
            </View>
            <View className="flex-row flex-wrap justify-between">
              {[
                ["Users", school.staffSummary.total],
                ["Deans", school.staffSummary.deans],
                ["Technicians", school.staffSummary.technicians],
                ["Teachers", school.staffSummary.teachers],
                ["Equipment", school.staffSummary.equipment],
                ["Bookings", school.staffSummary.bookings],
              ].map(([label, value]) => (
                <View key={label} className="mb-3 w-[48%] rounded-xl bg-background p-3">
                  <Text className="text-xl font-bold text-foreground">{value}</Text>
                  <Text className="mt-1 text-xs text-muted-foreground">{label}</Text>
                </View>
              ))}
            </View>
          </Card>

          <Card className="mb-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-foreground">Dean</Text>
              {!school.dean ? (
                <Pressable onPress={() => setDialog("dean")} className="rounded-full bg-primary px-3 py-2">
                  <Text className="text-xs font-semibold text-primary-foreground">Add dean</Text>
                </Pressable>
              ) : null}
            </View>
            {school.dean ? (
              <>
                <Text className="font-semibold text-foreground">{school.dean.fullName}</Text>
                <Text className="mt-1 text-sm text-muted-foreground">{school.dean.email}</Text>
                <View className="mt-3 flex-row flex-wrap gap-2">
                  <StatusBadge status={school.dean.status} />
                </View>
                <Pressable onPress={openEditDean} className="mt-3 self-start rounded-full bg-surface-2 px-3 py-2">
                  <Text className="text-xs font-semibold text-link">Edit dean details</Text>
                </Pressable>
                <View className="mt-4 flex-row flex-wrap gap-2">
                  <Button
                    className="flex-1"
                    variant={school.dean.status === "active" ? "danger" : "secondary"}
                    loading={updateDeanStatus.isPending}
                    onPress={() => confirmDeanStatus(school.dean?.status === "active" ? "inactive" : "active")}
                  >
                    {school.dean.status === "active" ? "Deactivate" : "Activate"}
                  </Button>
                  <Button className="flex-1" variant="secondary" loading={resetDeanPassword.isPending} onPress={confirmResetPassword}>
                    Reset password
                  </Button>
                  <Button className="w-full" variant="danger" loading={deactivateDean.isPending} onPress={confirmDeleteDean}>
                    Remove dean
                  </Button>
                </View>
              </>
            ) : (
              <Text className="text-sm text-muted-foreground">No dean is assigned to this school.</Text>
            )}
          </Card>

          <View className="mb-4 flex-row gap-2">
            <Button className="flex-1" variant={school.subscriptionStatus === "locked" ? "primary" : "secondary"} loading={lockSchool.isPending || unlockSchool.isPending} onPress={confirmLock}>
              {school.subscriptionStatus === "locked" ? "Unlock school" : "Lock school"}
            </Button>
            <Button
              className="flex-1"
              variant={school.isActive ? "danger" : "primary"}
              loading={deactivateSchool.isPending || updateSchool.isPending}
              onPress={school.isActive ? confirmDeactivateSchool : confirmReactivateSchool}
            >
              {school.isActive ? "Deactivate" : "Reactivate"}
            </Button>
          </View>

          <Card className="mb-3">
            <Text className="mb-2 text-lg font-bold text-foreground">Recent audit activity</Text>
            {school.recentAuditLogs.length ? (
              school.recentAuditLogs.slice(0, 5).map((log) => (
                <View key={log.id} className="border-b border-border py-3 last:border-b-0">
                  <Text className="font-semibold text-foreground">{log.action.replace(/_/g, " ")}</Text>
                  <Text className="mt-1 text-xs text-muted-foreground">{log.user?.fullName ?? "System"} · {formatTimestamp(log.createdAt)}</Text>
                </View>
              ))
            ) : (
              <Text className="py-2 text-sm text-muted-foreground">No recent school activity.</Text>
            )}
          </Card>

          <SchoolDialog
            dialog={dialog}
            name={name}
            email={email}
            phone={phone}
            region={region}
            district={district}
            status={status}
            expiry={expiry}
            deanName={deanName}
            deanEmail={deanEmail}
            deanPhone={deanPhone}
            editDeanName={editDeanName}
            editDeanEmail={editDeanEmail}
            editDeanPhone={editDeanPhone}
            saving={updateSchool.isPending || updateSubscription.isPending || createDean.isPending || updateDean.isPending}
            error={updateSchool.isError ? updateSchool.error : updateSubscription.isError ? updateSubscription.error : createDean.isError ? createDean.error : updateDean.isError ? updateDean.error : undefined}
            onClose={() => {
              setDialog(null);
              updateSchool.reset();
              updateSubscription.reset();
              createDean.reset();
              updateDean.reset();
            }}
            onName={setName}
            onEmail={setEmail}
            onPhone={setPhone}
            onRegion={setRegion}
            onDistrict={setDistrict}
            onStatus={setStatus}
            onExpiry={setExpiry}
            onDeanName={setDeanName}
            onDeanEmail={setDeanEmail}
            onDeanPhone={setDeanPhone}
            onEditDeanName={setEditDeanName}
            onEditDeanEmail={setEditDeanEmail}
            onEditDeanPhone={setEditDeanPhone}
            onSaveSchool={saveSchool}
            onSaveSubscription={saveSubscription}
            onCreateDean={addDean}
            onEditDean={editDean}
          />
          <OneTimePasswordModal key={temporaryPassword ?? "closed"} password={temporaryPassword} onClose={() => setTemporaryPassword(null)} />
        </>
      ) : null}
    </ControlCenterPage>
  );
}

function SchoolDialog({
  dialog,
  name,
  email,
  phone,
  region,
  district,
  status,
  expiry,
  deanName,
  deanEmail,
  deanPhone,
  editDeanName,
  editDeanEmail,
  editDeanPhone,
  saving,
  error,
  onClose,
  onName,
  onEmail,
  onPhone,
  onRegion,
  onDistrict,
  onStatus,
  onExpiry,
  onDeanName,
  onDeanEmail,
  onDeanPhone,
  onEditDeanName,
  onEditDeanEmail,
  onEditDeanPhone,
  onSaveSchool,
  onSaveSubscription,
  onCreateDean,
  onEditDean,
}: {
  dialog: Dialog;
  name: string;
  email: string;
  phone: string;
  region: string;
  district: string;
  status: SubscriptionStatus;
  expiry: string;
  deanName: string;
  deanEmail: string;
  deanPhone: string;
  editDeanName: string;
  editDeanEmail: string;
  editDeanPhone: string;
  saving: boolean;
  error?: unknown;
  onClose: () => void;
  onName: (value: string) => void;
  onEmail: (value: string) => void;
  onPhone: (value: string) => void;
  onRegion: (value: string) => void;
  onDistrict: (value: string) => void;
  onStatus: (value: SubscriptionStatus) => void;
  onExpiry: (value: string) => void;
  onDeanName: (value: string) => void;
  onDeanEmail: (value: string) => void;
  onDeanPhone: (value: string) => void;
  onEditDeanName: (value: string) => void;
  onEditDeanEmail: (value: string) => void;
  onEditDeanPhone: (value: string) => void;
  onSaveSchool: () => void;
  onSaveSubscription: () => void;
  onCreateDean: () => void;
  onEditDean: () => void;
}) {
  const title = dialog === "school" ? "Edit school" : dialog === "subscription" ? "Edit subscription" : dialog === "dean-edit" ? "Edit dean" : "Add dean";
  return (
    <Modal visible={dialog !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-overlay">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View className="max-h-[90%] rounded-t-3xl border border-border bg-background p-5">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-foreground">{title}</Text>
              <Pressable accessibilityRole="button" onPress={onClose}>
                <Text className="px-2 py-1 text-link">Close</Text>
              </Pressable>
            </View>
            {dialog === "school" ? (
              <>
                <Input label="School name" value={name} onChangeText={onName} />
                <Input label="Email" value={email} onChangeText={onEmail} keyboardType="email-address" autoCapitalize="none" />
                <Input label="Phone" value={phone} onChangeText={onPhone} keyboardType="phone-pad" />
                <Input label="Region" value={region} onChangeText={onRegion} />
                <Input label="District" value={district} onChangeText={onDistrict} />
              </>
            ) : null}
            {dialog === "subscription" ? (
              <>
                <Text className="mb-1 text-sm font-medium text-muted-foreground">Status</Text>
                <FilterChips options={subscriptionOptions} value={status} onChange={onStatus} />
                <Input label="License expiry (YYYY-MM-DD)" value={expiry} onChangeText={onExpiry} placeholder="2027-12-31" maxLength={10} />
                <Text className="mb-3 text-xs leading-5 text-muted-foreground">
                  The API cannot clear an existing expiry date. Leave this blank to keep the current date.
                </Text>
              </>
            ) : null}
            {dialog === "dean" ? (
              <>
                <Text className="mb-3 text-sm text-muted-foreground">A temporary password will be created and emailed.</Text>
                <Input label="Full name" value={deanName} onChangeText={onDeanName} autoCapitalize="words" />
                <Input label="Email" value={deanEmail} onChangeText={onDeanEmail} keyboardType="email-address" autoCapitalize="none" />
                <Input label="Phone" value={deanPhone} onChangeText={onDeanPhone} keyboardType="phone-pad" />
              </>
            ) : null}
            {dialog === "dean-edit" ? (
              <>
                <Input label="Full name" value={editDeanName} onChangeText={onEditDeanName} autoCapitalize="words" />
                <Input label="Email" value={editDeanEmail} onChangeText={onEditDeanEmail} keyboardType="email-address" autoCapitalize="none" />
                <Input label="Phone" value={editDeanPhone} onChangeText={onEditDeanPhone} keyboardType="phone-pad" />
              </>
            ) : null}
            {error ? (
              <Text className="mb-3 text-sm text-destructive-soft-foreground">{apiErrorMessage(error, "The action could not be completed.")}</Text>
            ) : null}
            <Button
              loading={saving}
              onPress={dialog === "school" ? onSaveSchool : dialog === "subscription" ? onSaveSubscription : dialog === "dean-edit" ? onEditDean : onCreateDean}
            >
              {dialog === "dean" ? "Add dean" : "Save changes"}
            </Button>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
