import { Redirect } from "expo-router";

export default function TeacherChemicals() {
  return <Redirect href={"/(app)/inventory/chemicals" as never} />;
}
