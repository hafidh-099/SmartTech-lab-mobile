import { Redirect } from "expo-router";

export default function TechnicianEquipment() {
  return <Redirect href={"/(app)/inventory/equipment" as never} />;
}
