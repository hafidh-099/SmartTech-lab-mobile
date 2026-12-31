import { useLocalSearchParams } from "expo-router";
import { ChemicalFormScreen } from "@/components/inventory/ChemicalFormScreen";

export default function EditChemical() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ChemicalFormScreen id={id} />;
}
