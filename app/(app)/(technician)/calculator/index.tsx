import { useState } from "react";
import { Text } from "react-native";
import { LabMathCalculator } from "@/components/calculator/LabMathCalculator";
import { SolutionCalculator } from "@/components/calculator/SolutionCalculator";
import { Screen } from "@/components/ui/Screen";
import { Tabs, type TabOption } from "@/components/ui/Tabs";

type CalculatorTab = "solution" | "math";
const calculatorTabs: readonly TabOption<CalculatorTab>[] = [
  { value: "solution", label: "Solution" },
  { value: "math", label: "Lab Math" },
];

export default function TechnicianCalculator() {
  const [tab, setTab] = useState<CalculatorTab>("solution");

  return (
    <Screen scroll>
      <Text className="mb-1 text-2xl font-bold text-white">Calculator</Text>
      <Text className="mb-4 text-slate-400">Tools for precise lab preparation.</Text>
      <Tabs options={calculatorTabs} value={tab} onChange={setTab} />
      {tab === "solution" ? <SolutionCalculator /> : <LabMathCalculator />}
    </Screen>
  );
}
