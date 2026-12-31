import { RoleTabs } from "@/components/navigation/RoleTabs";

export default function DeanLayout() {
  return (
    <RoleTabs
      role="dean"
      tabs={[
        { name: "dashboard", title: "Dashboard", icon: "grid-outline" },
        { name: "staff", title: "Staff", icon: "people-outline" },
        { name: "inventory", title: "Inventory", icon: "archive-outline" },
        { name: "breakages", title: "Breakages", icon: "warning-outline" },
        { name: "profile", title: "Profile", icon: "person-outline" },
      ]}
    />
  );
}
