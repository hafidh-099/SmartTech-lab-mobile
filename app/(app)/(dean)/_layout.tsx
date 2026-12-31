import { RoleTabs } from "@/components/navigation/RoleTabs";

export default function DeanLayout() {
  return (
    <RoleTabs
      role="dean"
      hiddenRoutes={["chemicals", "equipment", "bookings", "invitations"]}
      tabs={[
        { name: "dashboard", title: "Home", icon: "home-outline" },
        { name: "inventory", title: "Inventory", icon: "archive-outline" },
        { name: "staff", title: "Staff", icon: "people-outline" },
        { name: "breakages", title: "Breakages", icon: "warning-outline" },
        { name: "profile", title: "Profile", icon: "person-outline" },
      ]}
    />
  );
}
