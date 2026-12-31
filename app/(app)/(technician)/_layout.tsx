import { RoleTabs } from "@/components/navigation/RoleTabs";

export default function TechnicianLayout() {
  return (
    <RoleTabs
      role="technician"
      hiddenRoutes={["chemicals", "equipment", "bookings"]}
      tabs={[
        { name: "dashboard", title: "Home", icon: "home-outline" },
        { name: "inventory", title: "Inventory", icon: "archive-outline" },
        { name: "calculator", title: "Calculator", icon: "calculator-outline" },
        { name: "breakages", title: "Breakages", icon: "warning-outline" },
        { name: "profile", title: "Profile", icon: "person-outline" },
      ]}
    />
  );
}
