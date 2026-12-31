import { useQuery } from "@tanstack/react-query";
import { Text, View } from "react-native";
import { api } from "@/api/axios";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { Button } from "@/components/ui/Button";
import { z } from "zod";

const chemicalSchema = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  chemicalName: z.string().optional(),
  formula: z.string().nullable().optional(),
  currentQuantity: z.union([z.number(), z.string()]).optional(),
  quantity: z.union([z.number(), z.string()]).optional(),
  unit: z.string().optional(),
});

type Chemical = z.infer<typeof chemicalSchema>;

function getItems(data: unknown): Chemical[] {
  let rawItems: unknown[] | undefined;
  if (Array.isArray(data)) {
    rawItems = data;
  } else if (typeof data === "object" && data !== null) {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record.items)) rawItems = record.items;
    else if (Array.isArray(record.data)) rawItems = record.data;
  }
  if (!rawItems) throw new Error("Unexpected response from chemicals API");

  return rawItems.map((item) => {
    const parsed = chemicalSchema.safeParse(item);
    if (!parsed.success) {
      throw new Error("Chemicals API returned an invalid item");
    }
    return parsed.data;
  });
}

export function ChemicalsListScreen({
  teacherView = false,
}: {
  teacherView?: boolean;
}) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["chemicals", teacherView ? "teacher" : "inventory"],
    queryFn: async () => {
      const path = teacherView ? "/teacher/dashboard/chemicals" : "/chemicals";
      const response = await api.get<unknown>(path);
      return getItems(response.data);
    },
  });
  const items = data ?? [];

  return (
    <Screen scroll>
      <Text className="mb-1 text-2xl font-bold text-white">Chemicals</Text>
      <Text className="mb-5 text-slate-400">
        {teacherView ? "Read-only school inventory" : "School chemical stock"}
      </Text>
      {isLoading ? (
        <Text className="text-slate-400">Loading chemicals…</Text>
      ) : error ? (
        <Card>
          <Text className="mb-3 text-red-300">
            {error instanceof Error ? error.message : "Could not load chemicals"}
          </Text>
          <Button variant="secondary" onPress={() => void refetch()}>
            Try again
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <Text className="text-slate-300">No chemical records found.</Text>
        </Card>
      ) : (
        items.map((chemical, index) => (
          <Card className="mb-3" key={chemical.id ?? `${chemical.name}-${index}`}>
            <Text className="font-semibold text-white">
              {chemical.name ?? chemical.chemicalName ?? "Chemical"}
            </Text>
            {chemical.formula ? (
              <Text className="mt-1 text-slate-400">{chemical.formula}</Text>
            ) : null}
            {(chemical.currentQuantity ?? chemical.quantity) !== undefined ? (
              <Text className="mt-2 text-sm text-blue-300">
                {chemical.currentQuantity ?? chemical.quantity} {chemical.unit ?? ""}
              </Text>
            ) : null}
          </Card>
        ))
      )}
      {!isLoading && !error ? (
        <View className="mt-2">
          <Text className="text-xs text-slate-500">
            Data loaded from the authenticated school inventory API.
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}
