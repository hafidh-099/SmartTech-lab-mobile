import { Redirect } from "expo-router";

export default function SuperAdminScreen() {
  return <Redirect href={"/(app)/(superadmin)/home" as never} />;
}
