import { useLocalSearchParams } from "expo-router";
import { EquipmentFormScreen } from "@/components/inventory/EquipmentFormScreen";

export default function EditEquipment() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EquipmentFormScreen id={id} />;
}
