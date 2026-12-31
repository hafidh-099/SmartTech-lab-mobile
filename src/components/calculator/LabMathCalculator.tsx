import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Tabs, type TabOption } from "@/components/ui/Tabs";
import { evaluateExpression } from "@/lib/calculator/math";

const buttons = [
  ["C", "⌫", "(", ")"],
  ["7", "8", "9", "÷"],
  ["4", "5", "6", "×"],
  ["1", "2", "3", "−"],
  ["0", ".", "%", "+"],
  ["√", "x²", "xʸ", "π"],
  ["ANS", "=", ""],
];

type UnitCategory = "Mass" | "Volume" | "Temperature" | "Amount";
const unitCategories: readonly TabOption<UnitCategory>[] = [
  { value: "Mass", label: "Mass" },
  { value: "Volume", label: "Volume" },
  { value: "Temperature", label: "Temp" },
  { value: "Amount", label: "Amount" },
];

const unitNames: Record<UnitCategory, [string, string]> = {
  Mass: ["g", "kg"],
  Volume: ["mL", "L"],
  Temperature: ["°C", "K"],
  Amount: ["mol", "mmol"],
};

function convert(value: number, category: UnitCategory, reverse: boolean) {
  if (category === "Mass" || category === "Volume") {
    return reverse ? value * 1000 : value / 1000;
  }
  if (category === "Amount") {
    return reverse ? value / 1000 : value * 1000;
  }
  return reverse ? value - 273.15 : value + 273.15;
}

function pretty(value: number) {
  return Number(value.toPrecision(8)).toString();
}

export function LabMathCalculator() {
  const [expression, setExpression] = useState("");
  const [answer, setAnswer] = useState(0);
  const [previous, setPrevious] = useState("");
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [category, setCategory] = useState<UnitCategory>("Mass");
  const [unitValue, setUnitValue] = useState("");
  const [reverse, setReverse] = useState(false);

  function press(key: string) {
    setError("");
    if (key === "C") {
      setExpression("");
      setPrevious("");
      setResult(null);
      return;
    }
    if (key === "⌫") {
      setExpression((current) => current.slice(0, -1));
      setResult(null);
      return;
    }
    if (key === "=") {
      try {
        const calculated = evaluateExpression(expression, answer);
        setPrevious(expression);
        setResult(calculated);
        setAnswer(calculated);
        setExpression(String(calculated));
      } catch (evaluationError) {
        setError(
          evaluationError instanceof Error
            ? evaluationError.message
            : "Could not evaluate expression",
        );
        setResult(null);
      }
      return;
    }
    const additions: Record<string, string> = {
      "÷": "/",
      "×": "*",
      "−": "-",
      "√": "sqrt(",
      "x²": "^2",
      "xʸ": "^",
      π: "pi",
      ANS: "ans",
    };
    setExpression((current) => `${current}${additions[key] ?? key}`);
    setResult(null);
  }

  const parsedValue = Number(unitValue);
  const converted =
    unitValue.trim() && Number.isFinite(parsedValue)
      ? pretty(convert(parsedValue, category, reverse))
      : "";
  const fromUnit = unitNames[category][reverse ? 1 : 0];
  const toUnit = unitNames[category][reverse ? 0 : 1];

  return (
    <View>
      <Text className="mb-1 text-lg font-bold text-white">Lab Math</Text>
      <Text className="mb-4 text-sm text-slate-400">
        Scientific expressions, units, and laboratory constants.
      </Text>

      <Card className="mb-4">
        {previous ? (
          <Text className="mb-1 text-right text-sm text-slate-500">
            {previous} =
          </Text>
        ) : null}
        <Text className="mb-3 min-h-10 text-right text-2xl font-semibold text-white">
          {expression || "0"}
        </Text>
        {result !== null ? (
          <Text className="mb-2 text-right text-xl font-bold text-blue-300">
            = {pretty(result)}
          </Text>
        ) : null}
        {error ? <Text className="mb-3 text-right text-sm text-red-400">{error}</Text> : null}
        <View className="gap-2">
          {buttons.map((row, rowIndex) => (
            <View className="flex-row gap-2" key={`row-${rowIndex}`}>
              {row.filter(Boolean).map((key) => (
                <Pressable
                  accessibilityRole="button"
                  key={key}
                  onPress={() => press(key)}
                  className={`min-h-12 flex-1 items-center justify-center rounded-xl ${key === "=" ? "bg-blue-600" : key === "C" ? "bg-red-900" : "bg-slate-700"}`}
                >
                  <Text className="text-lg font-semibold text-white">{key}</Text>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      </Card>

      <Card className="mb-4">
        <Text className="mb-3 text-base font-semibold text-white">Unit converter</Text>
        <Tabs
          options={unitCategories}
          value={category}
          onChange={(next) => {
            setCategory(next);
            setReverse(false);
          }}
        />
        <Input
          label={`Value (${fromUnit})`}
          value={unitValue}
          onChangeText={setUnitValue}
          keyboardType="decimal-pad"
          placeholder="Enter a value"
        />
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-slate-400">
            {converted ? `${converted} ${toUnit}` : `Result in ${toUnit}`}
          </Text>
          <Button
            variant="secondary"
            onPress={() => setReverse((current) => !current)}
          >
            Reverse
          </Button>
        </View>
      </Card>

      <Card className="mb-5">
        <Text className="mb-3 text-base font-semibold text-white">
          Laboratory constants
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {[
            ["Avogadro", "6.022 × 10²³ mol⁻¹"],
            ["R", "8.314 J/mol·K"],
            ["STP", "22.4 L/mol"],
          ].map(([label, constant]) => (
            <Pressable
              accessibilityRole="text"
              key={label}
              disabled
              className="rounded-full border border-slate-600 bg-slate-900 px-3 py-2"
            >
              <Text className="text-xs font-medium text-slate-200">
                {label}: {constant}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>
    </View>
  );
}
