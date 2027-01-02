import { useState } from "react";
import { Switch, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useCreateSchool } from "@/hooks/control-center";
import { apiErrorMessage } from "@/lib/api-errors";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";
import type { SubscriptionStatus } from "@/api/control-center";
import { ControlCenterPage, FilterChips } from "./ControlCenterPage";
import { router } from "expo-router";

const subscriptionOptions: { value: SubscriptionStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "locked", label: "Locked" },
];

export function CreateSchoolScreen() {
  const createSchool = useCreateSchool();
  const [name, setName] = useState("");
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<SubscriptionStatus>("active");
  const [expiry, setExpiry] = useState("");
  const [addDean, setAddDean] = useState(false);
  const [deanName, setDeanName] = useState("");
  const [deanEmail, setDeanEmail] = useState("");
  const [deanPhone, setDeanPhone] = useState("");

  function submit() {
    if (name.trim().length < 2 || !email.trim()) {
      showToast("Enter a school name and email address.", "error");
      return;
    }
    if (addDean && (!deanName.trim() || !deanEmail.trim())) {
      showToast("A dean’s full name and email are required.", "error");
      return;
    }
    if (expiry && !/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
      showToast("Enter the expiry date as YYYY-MM-DD.", "error");
      return;
    }
    createSchool.mutate(
      {
        name: name.trim(),
        email: email.trim(),
        ...(region.trim() ? { region: region.trim() } : {}),
        ...(district.trim() ? { district: district.trim() } : {}),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        subscription_status: status,
        ...(expiry ? { license_expiry_date: expiry } : {}),
        ...(addDean
          ? {
              dean_full_name: deanName.trim(),
              dean_email: deanEmail.trim(),
              ...(deanPhone.trim() ? { dean_phone: deanPhone.trim() } : {}),
            }
          : {}),
      },
      {
        onSuccess: (result) => {
          showToast(
            addDean
              ? "School created. Dean setup instructions will be sent by email."
              : "School created.",
          );
          if (result.school?.id) {
            router.replace(`/(app)/(superadmin)/school/${result.school.id}` as never);
          } else {
            router.back();
          }
        },
      },
    );
  }

  return (
    <ControlCenterPage title="Create school" subtitle="Add an organization to SmartTech Lab" onBack={() => router.back()} keyboard>
      <Card className="mb-4">
        <Text className="mb-3 text-lg font-bold text-foreground">School details</Text>
        <Input label="School name *" value={name} onChangeText={setName} autoCapitalize="words" maxLength={160} />
        <Input label="Email *" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" maxLength={160} />
        <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={30} />
        <Input label="Region" value={region} onChangeText={setRegion} maxLength={120} />
        <Input label="District" value={district} onChangeText={setDistrict} maxLength={120} />
      </Card>
      <Card className="mb-4">
        <Text className="mb-2 text-lg font-bold text-foreground">Subscription</Text>
        <Text className="mb-1 text-sm font-medium text-muted-foreground">Initial status</Text>
        <FilterChips options={subscriptionOptions} value={status} onChange={setStatus} />
        <Input
          label="License expiry (YYYY-MM-DD)"
          value={expiry}
          onChangeText={setExpiry}
          placeholder="2027-12-31"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
      </Card>
      <Card className="mb-4">
        <View className="mb-2 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="font-semibold text-foreground">Add a dean now</Text>
            <Text className="mt-1 text-xs text-muted-foreground">Optional. The dean starts pending, so the school stays locked until you activate the dean. Setup instructions are sent by email.</Text>
          </View>
          <Switch
            value={addDean}
            onValueChange={setAddDean}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.text}
          />
        </View>
        {addDean ? (
          <>
            <Input label="Dean full name *" value={deanName} onChangeText={setDeanName} autoCapitalize="words" maxLength={120} />
            <Input label="Dean email *" value={deanEmail} onChangeText={setDeanEmail} keyboardType="email-address" autoCapitalize="none" maxLength={160} />
            <Input label="Dean phone" value={deanPhone} onChangeText={setDeanPhone} keyboardType="phone-pad" maxLength={30} />
          </>
        ) : null}
      </Card>
      {createSchool.isError ? (
        <Text className="mb-3 text-sm text-destructive-soft-foreground">{apiErrorMessage(createSchool.error, "Could not create this school.")}</Text>
      ) : null}
      <Button loading={createSchool.isPending} onPress={submit}>Create school</Button>
    </ControlCenterPage>
  );
}
