import { CalculatorPage } from "@/components/calculator/CalculatorPage";
import { UnitConverter } from "@/components/calculator/UnitConverter";

export default function UnitConversionScreen() {
  return (
    <CalculatorPage title="Unit Conversion">
      <UnitConverter />
    </CalculatorPage>
  );
}
