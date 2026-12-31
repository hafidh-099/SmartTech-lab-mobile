import { Redirect } from "expo-router";

export default function TechnicianChemicals() {
  return <Redirect href={"/(app)/inventory/chemicals" as never} />;
}
