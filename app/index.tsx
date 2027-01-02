import { Redirect } from "expo-router";
import { useAuthStore } from "@/store/auth.store";

export default function IndexRoute() {
  const user = useAuthStore((state) => state.user);
  if (user?.role === "technician") {
    return <Redirect href="/(app)/(technician)/dashboard" />;
  }
  if (user?.role === "teacher") {
    return <Redirect href="/(app)/(teacher)/dashboard" />;
  }
  if (user?.role === "dean") {
    return <Redirect href="/(app)/(dean)/dashboard" />;
  }
  if (user?.role === "super_admin") {
    return <Redirect href={"/(app)/(superadmin)/home" as never} />;
  }
  return <Redirect href="/(auth)/login" />;
}
