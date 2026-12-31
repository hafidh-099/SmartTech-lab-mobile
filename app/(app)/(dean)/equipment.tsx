import { Redirect } from "expo-router";

export default function DeanEquipment() {
  return <Redirect href={"/(app)/inventory/equipment" as never} />;
}
