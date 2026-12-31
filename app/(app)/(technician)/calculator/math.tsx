import { CalculatorPage } from "@/components/calculator/CalculatorPage";
import { LabMathCalculator } from "@/components/calculator/LabMathCalculator";

export default function MathCalculatorScreen() {
  return (
    <CalculatorPage title="Math Calculator">
      <LabMathCalculator />
    </CalculatorPage>
  );
}
