import { Redirect } from "expo-router";

export default function DeanChemicals() {
  return <Redirect href={"/(app)/inventory/chemicals" as never} />;
}
