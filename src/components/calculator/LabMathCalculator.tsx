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
          <Text className="mb-1 text-right text-sm text-muted-foreground">
            {previous} =
          </Text>
        ) : null}
        <Text className="mb-3 min-h-10 text-right text-2xl font-semibold text-foreground">
          {expression || "0"}
        </Text>
        {result !== null ? (
          <Text className="mb-2 text-right text-xl font-bold text-link">
            = {pretty(result)}
          </Text>
        ) : null}
        {error ? (
          <Text className="mb-3 text-right text-sm text-destructive-soft-foreground">{error}</Text>
        ) : null}
        <View className="gap-2">
          {buttons.map((row, rowIndex) => (
            <View className="flex-row gap-2" key={`row-${rowIndex}`}>
              {row.filter(Boolean).map((key) => (
                <Pressable
                  accessibilityRole="button"
                  key={key}
                  onPress={() => press(key)}
                  className={`min-h-12 flex-1 items-center justify-center rounded-xl ${key === "=" ? "bg-primary" : key === "C" ? "bg-destructive-soft" : "bg-surface-2"}`}
                >
                  <Text className={`text-lg font-semibold ${key === "=" ? "text-primary-foreground" : "text-foreground"}`}>{key}</Text>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      </Card>

      <Card className="mb-4">
        <Text className="mb-3 text-base font-semibold text-foreground">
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
              className="rounded-full border border-border bg-background px-3 py-2"
            >
              <Text className="text-xs font-medium text-foreground">
                {label}: {constant}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <View className="mb-3 mt-2 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-foreground">Recent calculations</Text>
        {history.length ? (
          <Pressable onPress={() => void clearHistory()}>
            <Text className="font-semibold text-destructive-soft-foreground">Clear</Text>
          </Pressable>
        ) : null}
      </View>
      {historyError ? (
        <Text className="mb-3 text-sm text-warning-soft-foreground">{historyError}</Text>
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
            <Text className="font-mono text-foreground">
              {item.expression} = {pretty(item.result)}
            </Text>
            <Text className="mt-1 text-xs text-muted-foreground">
              {new Date(item.createdAt).toLocaleString()}
            </Text>
          </Card>
        </Pressable>
      ))}
    </View>
  );
}
