import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Card } from "@/components/ui/Card";
import { evaluateExpression } from "@/lib/calculator/math";

const HISTORY_KEY = "smarttech.calculator.math-history";
const buttons = [
  ["C", "⌫", "(", ")"],
  ["7", "8", "9", "÷"],
  ["4", "5", "6", "×"],
  ["1", "2", "3", "−"],
  ["0", ".", "%", "+"],
  ["√", "x²", "xʸ", "π"],
  ["ANS", "=", ""],
];

interface MathHistoryItem {
  expression: string;
  result: number;
  createdAt: string;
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
  const [history, setHistory] = useState<MathHistoryItem[]>([]);
  const [historyError, setHistoryError] = useState("");

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(HISTORY_KEY)
      .then((stored) => {
        if (stored && active) {
          const parsed: unknown = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setHistory(
              parsed.filter(
                (item): item is MathHistoryItem =>
                  typeof item === "object" &&
                  item !== null &&
                  "expression" in item &&
                  typeof item.expression === "string" &&
                  "result" in item &&
                  typeof item.result === "number" &&
                  "createdAt" in item &&
                  typeof item.createdAt === "string",
              ),
            );
          }
        }
      })
      .catch(() => {
        if (active) setHistoryError("Could not load math history.");
      });
    return () => {
      active = false;
    };
  }, []);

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
        const nextHistory = [
          {
            expression,
            result: calculated,
            createdAt: new Date().toISOString(),
          },
          ...history,
        ].slice(0, 20);
        setHistory(nextHistory);
        AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory)).catch(
          () => setHistoryError("Could not save this calculation."),
        );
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
      "π": "pi",
      ANS: "ans",
    };
    setExpression((current) => `${current}${additions[key] ?? key}`);
    setResult(null);
  }

  async function clearHistory() {
    try {
      await AsyncStorage.removeItem(HISTORY_KEY);
      setHistory([]);
      setHistoryError("");
    } catch {
      setHistoryError("Could not clear math history.");
    }
  }

  return (
    <View>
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
        {error ? (
          <Text className="mb-3 text-right text-sm text-red-400">{error}</Text>
        ) : null}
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
        <Text className="mb-3 text-base font-semibold text-white">
          Laboratory constants
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {[
            ["Avogadro", "6.022 × 10²³ mol⁻¹"],
            ["R", "8.314 J/mol·K"],
            ["STP", "22.4 L/mol"],
          ].map(([label, constant]) => (
            <View
              key={label}
              className="rounded-full border border-slate-600 bg-slate-900 px-3 py-2"
            >
              <Text className="text-xs font-medium text-slate-200">
                {label}: {constant}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <View className="mb-3 mt-2 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-white">Recent calculations</Text>
        {history.length ? (
          <Pressable onPress={() => void clearHistory()}>
            <Text className="font-semibold text-red-300">Clear</Text>
          </Pressable>
        ) : null}
      </View>
      {historyError ? (
        <Text className="mb-3 text-sm text-amber-300">{historyError}</Text>
      ) : null}
      {history.map((item, index) => (
        <Pressable
          key={`${item.createdAt}-${index}`}
          onPress={() => {
            setPrevious(item.expression);
            setExpression(String(item.result));
            setResult(item.result);
            setAnswer(item.result);
          }}
        >
          <Card className="mb-2">
            <Text className="font-mono text-slate-200">
              {item.expression} = {pretty(item.result)}
            </Text>
            <Text className="mt-1 text-xs text-slate-500">
              {new Date(item.createdAt).toLocaleString()}
            </Text>
          </Card>
        </Pressable>
      ))}
    </View>
  );
}
