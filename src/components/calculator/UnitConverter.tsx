import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Tabs, type TabOption } from "@/components/ui/Tabs";
import { colors } from "@/theme/colors";

type Category = "Mass" | "Volume" | "Temperature" | "Amount";
type Unit = "g" | "kg" | "mg" | "mL" | "L" | "µL" | "°C" | "K" | "°F" | "mol" | "mmol";

const categories: readonly TabOption<Category>[] = [
  { value: "Mass", label: "Mass" },
  { value: "Volume", label: "Volume" },
  { value: "Temperature", label: "Temp" },
  { value: "Amount", label: "Amount" },
];

const unitsByCategory: Record<Category, Unit[]> = {
  Mass: ["g", "kg", "mg"],
  Volume: ["mL", "L", "µL"],
  Temperature: ["°C", "K", "°F"],
  Amount: ["mol", "mmol"],
};

const factors: Partial<Record<Unit, number>> = {
  g: 1,
  kg: 1000,
  mg: 0.001,
  mL: 1,
  L: 1000,
  µL: 0.001,
  mol: 1,
  mmol: 0.001,
};
const HISTORY_KEY = "smarttech.calculator.unit-history";

interface ConversionHistory {
  key: string;
  conversion: string;
  createdAt: string;
}

function toBase(value: number, unit: Unit): number {
  if (unit === "K") return value - 273.15;
  if (unit === "°F") return ((value - 32) * 5) / 9;
  return value * (factors[unit] ?? 1);
}

function fromBase(value: number, unit: Unit): number {
  if (unit === "K") return value + 273.15;
  if (unit === "°F") return (value * 9) / 5 + 32;
  return value / (factors[unit] ?? 1);
}

function format(value: number): string {
  return Number(value.toPrecision(8)).toString();
}

export function UnitConverter() {
  const [category, setCategory] = useState<Category>("Mass");
  const [value, setValue] = useState("");
  const [from, setFrom] = useState<Unit>("g");
  const [to, setTo] = useState<Unit>("kg");
  const [history, setHistory] = useState<ConversionHistory[]>([]);
  const [historyError, setHistoryError] = useState("");
  const categoryUnits = unitsByCategory[category];
  const numericValue = Number(value);
  const converted =
    value.trim() && Number.isFinite(numericValue)
      ? format(fromBase(toBase(numericValue, from), to))
      : "";

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(HISTORY_KEY)
      .then((stored) => {
        if (!stored || !active) return;
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setHistory(
            parsed.filter(
              (item): item is ConversionHistory =>
                typeof item === "object" &&
                item !== null &&
                "key" in item &&
                typeof item.key === "string" &&
                "conversion" in item &&
                typeof item.conversion === "string" &&
                "createdAt" in item &&
                typeof item.createdAt === "string",
            ),
          );
        }
      })
      .catch(() => {
        if (active) setHistoryError("Could not load conversion history.");
      });
    return () => {
      active = false;
    };
  }, []);

  function changeCategory(next: Category) {
    const units = unitsByCategory[next];
    setCategory(next);
    setFrom(units[0]);
    setTo(units[1] ?? units[0]);
  }

  function cycleFrom() {
    const index = categoryUnits.indexOf(from);
    setFrom(categoryUnits[(index + 1) % categoryUnits.length]);
  }

  function cycleTo() {
    const index = categoryUnits.indexOf(to);
    setTo(categoryUnits[(index + 1) % categoryUnits.length]);
  }

  function swapUnits() {
    setFrom(to);
    setTo(from);
  }

  async function saveConversion() {
    if (!converted) return;
    const item = {
      key: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      conversion: `${value} ${from} = ${converted} ${to}`,
      createdAt: new Date().toISOString(),
    };
    const next = [item, ...history].slice(0, 20);
    try {
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      setHistory(next);
      setHistoryError("");
    } catch {
      setHistoryError("Could not save this conversion.");
    }
  }

  async function clearHistory() {
    try {
      await AsyncStorage.removeItem(HISTORY_KEY);
      setHistory([]);
      setHistoryError("");
    } catch {
      setHistoryError("Could not clear conversion history.");
    }
  }

  return (
    <View>
      <Card>
        <Tabs
          options={categories}
          value={category}
          onChange={changeCategory}
        />
        <Input
          label={`Value (${from})`}
          value={value}
          onChangeText={setValue}
          keyboardType="decimal-pad"
          placeholder="Enter a value"
        />
        <View className="mb-4 flex-row items-center justify-between">
          <Pressable
            accessibilityRole="button"
            onPress={cycleFrom}
            className="min-h-12 flex-1 items-center justify-center rounded-xl bg-surface-2"
          >
            <Text className="font-semibold text-foreground">{from}</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Swap conversion units"
            onPress={swapUnits}
            className="mx-3 h-11 w-11 items-center justify-center rounded-full bg-primary"
          >
            <Ionicons name="swap-horizontal" size={23} color={colors.primaryForeground} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={cycleTo}
            className="min-h-12 flex-1 items-center justify-center rounded-xl bg-surface-2"
          >
            <Text className="font-semibold text-foreground">{to}</Text>
          </Pressable>
        </View>
        <View className="rounded-xl bg-background p-4">
          <Text className="text-xs font-semibold uppercase text-muted-foreground">
            Converted value
          </Text>
          <Text className="mt-2 text-2xl font-bold text-link">
            {converted ? `${converted} ${to}` : `— ${to}`}
          </Text>
        </View>
        {converted ? (
          <Button
            variant="secondary"
            className="mt-3"
            onPress={() => void saveConversion()}
          >
            Save conversion
          </Button>
        ) : null}
      </Card>
      <View className="mb-3 mt-5 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-foreground">Recent conversions</Text>
        {history.length ? (
          <Pressable onPress={() => void clearHistory()}>
            <Text className="font-semibold text-destructive-soft-foreground">Clear</Text>
          </Pressable>
        ) : null}
      </View>
      {historyError ? (
        <Text className="mb-3 text-sm text-warning-soft-foreground">{historyError}</Text>
      ) : null}
      {history.map((item) => (
        <Card className="mb-2" key={item.key}>
          <Text className="font-mono text-foreground">{item.conversion}</Text>
          <Text className="mt-1 text-xs text-muted-foreground">
            {new Date(item.createdAt).toLocaleString()}
          </Text>
        </Card>
      ))}
    </View>
  );
}
