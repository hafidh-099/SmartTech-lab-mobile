import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { School } from "@/api/control-center";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useControlCenterSchools } from "@/hooks/control-center";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { apiErrorMessage } from "@/lib/api-errors";
import { colors } from "@/theme/colors";
import { Button } from "@/components/ui/Button";
import { ControlCenterPage, FilterChips, StatusBadge } from "./ControlCenterPage";

type SchoolStatusFilter = "all" | "active" | "expired" | "locked";
const statusOptions: { value: SchoolStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "locked", label: "Locked" },
];

function SchoolCard({ school }: { school: School }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/(app)/(superadmin)/school/${school.id}` as never)}
    >
      <Card className="mb-3">
        <View className="flex-row items-start">
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-surface-2">
            <Ionicons name="business-outline" size={22} color={colors.primaryLight} />
          </View>
          <View className="flex-1">
            <Text className="text-base font-semibold text-foreground">{school.name}</Text>
            <Text className="mt-1 text-xs text-muted-foreground">{school.schoolCode} · {school.region || "Region not set"}</Text>
            <View className="mt-3 flex-row flex-wrap gap-2">
              <StatusBadge status={school.isActive ? school.subscriptionStatus : "inactive"} />
              {school.dean ? (
                <View className="rounded-full bg-surface-2 px-3 py-1">
                  <Text className="text-xs text-muted-foreground">{school.dean.fullName}</Text>
                </View>
              ) : null}
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </View>
        <View className="mt-4 flex-row justify-between border-t border-border pt-3">
          <Text className="text-xs text-muted-foreground">{school.counts?.users ?? 0} users</Text>
          <Text className="text-xs text-muted-foreground">{school.counts?.equipment ?? 0} equipment</Text>
          <Text className="text-xs text-muted-foreground">{school.counts?.bookings ?? 0} bookings</Text>
        </View>
      </Card>
    </Pressable>
  );
}

export function SchoolsScreen() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<SchoolStatusFilter>("all");
  const term = useDebouncedValue(search.trim());
  const query = useControlCenterSchools({
    page,
    limit: 20,
    ...(term ? { search: term } : {}),
    ...(status === "all" ? {} : { subscription_status: status }),
  });
  const schools = query.data?.data ?? [];
  const meta = query.data?.meta;

  return (
    <ControlCenterPage
      title="Schools"
      subtitle="Manage organizations and school access"
      query={query}
      rightAction={
        <Pressable
          accessibilityLabel="Create school"
          onPress={() => router.push("/(app)/(superadmin)/school/create" as never)}
          className="h-10 w-10 items-center justify-center rounded-full bg-primary"
        >
          <Ionicons name="add" size={24} color={colors.primaryForeground} />
        </Pressable>
      }
    >
      <Input
        label="Search schools"
        value={search}
        onChangeText={(value) => {
          setSearch(value);
          setPage(1);
        }}
        placeholder="School name, code, or email"
        autoCapitalize="none"
        returnKeyType="search"
      />
      <Text className="mb-1 text-sm font-medium text-muted-foreground">Subscription status</Text>
      <FilterChips
        options={statusOptions}
        value={status}
        onChange={(value) => {
          setStatus(value);
          setPage(1);
        }}
      />
      {schools.length ? (
        schools.map((school) => <SchoolCard key={school.id} school={school} />)
      ) : (
        <Card>
          <Text className="font-semibold text-foreground">No schools found</Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            {term ? "Try a different search." : "Create a school to get started."}
          </Text>
          {!term ? (
            <Button className="mt-4" onPress={() => router.push("/(app)/(superadmin)/school/create" as never)}>
              Create school
            </Button>
          ) : null}
        </Card>
      )}
      {meta && meta.totalPages > 1 ? (
        <View className="my-2 flex-row items-center justify-between">
          <Button variant="secondary" disabled={page <= 1} onPress={() => setPage((value) => value - 1)}>
            Previous
          </Button>
          <Text className="text-sm text-muted-foreground">Page {meta.page} of {meta.totalPages}</Text>
          <Button variant="secondary" disabled={page >= meta.totalPages} onPress={() => setPage((value) => value + 1)}>
            Next
          </Button>
        </View>
      ) : null}
      {query.isError && query.data ? (
        <Text className="mb-3 text-xs text-warning-soft-foreground">
          {apiErrorMessage(query.error, "Could not refresh schools.")}
        </Text>
      ) : null}
    </ControlCenterPage>
  );
}
