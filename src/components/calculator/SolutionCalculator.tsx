import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Tabs, type TabOption } from "@/components/ui/Tabs";
import {
  calculateSolution,
  solutionModes,
  type SolutionMode,
  type SolutionResult,
  type SolutionValues,
} from "@/lib/calculator/solution";

const HISTORY_KEY = "smarttech.calculator.solution-history";
const INPUTS_KEY = "smarttech.calculator.solution-inputs";

interface HistoryItem {
  id: string;
  mode: SolutionMode;
  values: SolutionValues;
  summary: string;
  createdAt: string;
}

const historySchema = z.array(
  z.object({
    id: z.string(),
    mode: z.enum(solutionModes),
    values: z.record(z.string(), z.string()),
    summary: z.string(),
    createdAt: z.string(),
  }),
);

const modeOptions: readonly TabOption<SolutionMode>[] = [
  { value: "solid", label: "Prepare from solid" },
  { value: "dilution", label: "Dilution" },
  { value: "molarity", label: "Molarity from mass" },
  { value: "percent", label: "Percent concentration" },
];

const compounds = [
  { name: "NaCl", mr: "58.44" },
  { name: "HCl", mr: "36.46" },
  { name: "NaOH", mr: "40.00" },
  { name: "H2SO4", mr: "98.08" },
  { name: "KMnO₄", mr: "158.03" },
  { name: "CuSO₄", mr: "159.61" },
  { name: "HNO3", mr: "63.01" },
  { name: "CH3COOH", mr: "60.05" },
  { name: "Na2CO3", mr: "105.99" },
  { name: "KCl", mr: "74.55" },
  { name: "CaCO3", mr: "100.09" },
  { name: "Glucose", mr: "180.16" },
];

const emptyValues: SolutionValues = {
  molarity: "",
  volume: "",
  volumeUnit: "mL",
  molarMass: "",
  c1: "",
  v1: "",
  c2: "",
  v2: "",
  mass: "",
  soluteMass: "",
};

const fieldLabels: Record<string, string> = {
  molarity: "Target molarity (M)",
  volume: "Volume",
  molarMass: "Molar mass Mr (g/mol)",
  c1: "C1 (M)",
  v1: "V1",
  c2: "C2 (M)",
  v2: "V2",
  mass: "Mass (g)",
  soluteMass: "Solute mass (g)",
};

function fieldsForMode(mode: SolutionMode): string[] {
  if (mode === "solid") return ["molarity", "volume", "molarMass"];
  if (mode === "dilution") return ["c1", "v1", "c2", "v2"];
  if (mode === "molarity") return ["mass", "volume", "molarMass"];
  return ["soluteMass", "volume"];
}

export function SolutionCalculator() {
  const [mode, setMode] = useState<SolutionMode>("solid");
  const [valuesByMode, setValuesByMode] = useState<
    Record<SolutionMode, SolutionValues>
  >({
    solid: { ...emptyValues },
    dilution: { ...emptyValues },
    molarity: { ...emptyValues },
    percent: { ...emptyValues },
  });
  const [result, setResult] = useState<SolutionResult | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [storageError, setStorageError] = useState("");
  const [loaded, setLoaded] = useState(false);

  const values = valuesByMode[mode];
  const fields = useMemo(() => fieldsForMode(mode), [mode]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [storedInputs, storedHistory] = await Promise.all([
          AsyncStorage.getItem(INPUTS_KEY),
          AsyncStorage.getItem(HISTORY_KEY),
        ]);
        if (!active) return;
        if (storedInputs) {
          const parsed: unknown = JSON.parse(storedInputs);
          if (typeof parsed === "object" && parsed !== null) {
            setValuesByMode((current) => ({ ...current, ...parsed }));
          }
        }
        if (storedHistory) {
          const parsedHistory = historySchema.parse(JSON.parse(storedHistory));
          setHistory(parsedHistory);
        }
      } catch {
        if (active) setStorageError("Could not load saved calculator data.");
      } finally {
        if (active) setLoaded(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(INPUTS_KEY, JSON.stringify(valuesByMode)).catch(() => {
      setStorageError("Could not save your last calculator inputs.");
    });
  }, [loaded, valuesByMode]);

  function updateValue(key: string, value: string) {
    setValuesByMode((current) => ({
      ...current,
      [mode]: { ...current[mode], [key]: value },
    }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
    setFormError("");
    setResult(null);
  }

  function calculate() {
    const errors: Record<string, string> = {};
    const missing = fields.filter((field) => !values[field]?.trim());
    if (mode === "dilution" && missing.length === 1) {
      // Exactly one blank dilution value is the value being solved.
    } else {
      for (const field of missing) errors[field] = "Enter a positive number";
    }
    for (const field of fields.filter((item) => values[item]?.trim())) {
      const number = Number(values[field]);
      if (!Number.isFinite(number) || number <= 0) {
        errors[field] = "Enter a positive number";
      }
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setFormError(
        mode === "dilution" && missing.length !== 1
          ? "Leave exactly one dilution value blank to solve it."
          : "Check the highlighted values.",
      );
      setResult(null);
      return;
    }
    try {
      setResult(calculateSolution(mode, values));
      setFormError("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Calculation failed");
      setResult(null);
    }
  }

  async function saveResult() {
    if (!result) return;
    const item: HistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      mode,
      values: { ...values },
      summary: result.summary,
      createdAt: new Date().toISOString(),
    };
    const next = [item, ...history].slice(0, 20);
    try {
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      setHistory(next);
      setStorageError("");
    } catch {
      setStorageError("Could not save this result to calculator history.");
    }
  }

  async function clearHistory() {
    try {
      await AsyncStorage.removeItem(HISTORY_KEY);
      setHistory([]);
      setStorageError("");
    } catch {
      setStorageError("Could not clear calculator history.");
    }
  }

  function reopen(item: HistoryItem) {
    setMode(item.mode);
    setValuesByMode((current) => ({ ...current, [item.mode]: item.values }));
    try {
      setResult(calculateSolution(item.mode, item.values));
      setFormError("");
      setFieldErrors({});
    } catch {
      setResult(null);
      setFormError("Saved inputs are no longer valid. Update them and calculate again.");
    }
  }

  const selectedCompound = compounds.find(
    (compound) => compound.mr === values.molarMass,
  );

  return (
    <View>
      <Text className="mb-1 text-lg font-bold text-white">Solution Calculator</Text>
      <Text className="mb-4 text-sm text-slate-400">
        Calculate common laboratory solution preparations.
      </Text>
      <Tabs options={modeOptions} value={mode} onChange={(next) => {
        setMode(next);
        setResult(null);
        setFormError("");
        setFieldErrors({});
      }} />

      {mode === "solid" ? (
        <Card className="mb-4">
          <Text className="mb-3 font-semibold text-slate-200">Common compound</Text>
          <View className="flex-row flex-wrap gap-2">
            {compounds.map((compound) => (
              <Pressable
                key={compound.name}
                onPress={() => updateValue("molarMass", compound.mr)}
                className={`rounded-full border px-3 py-2 ${selectedCompound?.name === compound.name ? "border-blue-400 bg-blue-900" : "border-slate-600 bg-slate-900"}`}
              >
                <Text className="text-sm text-slate-100">{compound.name}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}

      <Card className="mb-4">
        {fields.map((field) => (
          <Input
            key={field}
            label={
              field === "volume"
                ? `${fieldLabels[field]} (${values.volumeUnit})`
                : field === "v1" || field === "v2"
                  ? `${fieldLabels[field]} (${values.volumeUnit})`
                  : fieldLabels[field] ?? field
            }
            value={values[field] ?? ""}
            onChangeText={(text) => updateValue(field, text)}
            keyboardType="decimal-pad"
            placeholder="0"
            error={fieldErrors[field]}
          />
        ))}
        {fields.includes("volume") || fields.includes("v1") ? (
          <View className="mb-4 flex-row gap-2">
            {(["mL", "L"] as const).map((unit) => (
              <Pressable
                key={unit}
                onPress={() => updateValue("volumeUnit", unit)}
                className={`rounded-lg px-4 py-2 ${values.volumeUnit === unit ? "bg-blue-600" : "bg-slate-700"}`}
              >
                <Text className="font-semibold text-white">{unit}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {formError ? (
          <Text className="mb-3 text-sm text-red-400">{formError}</Text>
        ) : null}
        <Button onPress={calculate}>Calculate</Button>
      </Card>

      {result ? (
        <Card className="mb-4 border-blue-800">
          <Text className="text-sm font-semibold uppercase tracking-wide text-blue-300">
            Result
          </Text>
          <Text className="my-2 text-3xl font-bold text-white">
            {Number(result.value.toPrecision(6)).toString()} {result.unit}
          </Text>
          <View className="mb-4 rounded-lg bg-slate-950 p-3">
            <Text className="mb-1 text-xs font-semibold uppercase text-slate-400">
              Working
            </Text>
            <Text className="font-mono text-sm text-slate-200">
              {result.formula}
              {"\n"}= {result.substitution}
              {"\n"}= {result.summary}
            </Text>
          </View>
          <Button variant="secondary" onPress={() => void saveResult()}>
            Save to history
          </Button>
        </Card>
      ) : null}

      {storageError ? (
        <Text className="mb-3 text-sm text-amber-300">{storageError}</Text>
      ) : null}
      <View className="mb-3 mt-2 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-white">History</Text>
        {history.length ? (
          <Pressable onPress={() => void clearHistory()}>
            <Text className="font-semibold text-red-300">Clear</Text>
          </Pressable>
        ) : null}
      </View>
      {history.length === 0 ? (
        <Text className="mb-6 text-sm text-slate-500">
          Saved calculations will appear here.
        </Text>
      ) : (
        history.map((item) => (
          <Pressable key={item.id} onPress={() => reopen(item)}>
            <Card className="mb-2">
              <Text className="font-semibold text-slate-100">{item.summary}</Text>
              <Text className="mt-1 text-xs text-slate-500">
                {new Date(item.createdAt).toLocaleString()} · {item.mode}
              </Text>
            </Card>
          </Pressable>
        ))
      )}
    </View>
  );
}
