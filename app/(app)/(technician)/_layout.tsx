import { RoleTabs } from "@/components/navigation/RoleTabs";

export default function TechnicianLayout() {
  return (
    <RoleTabs
      role="technician"
      tabs={[
        { name: "dashboard", title: "Dashboard", icon: "grid-outline" },
        { name: "chemicals", title: "Chemicals", icon: "flask-outline" },
        { name: "equipment", title: "Equipment", icon: "construct-outline" },
        { name: "calculator", title: "Calculator", icon: "calculator-outline" },
        { name: "breakages", title: "Breakages", icon: "warning-outline" },
        { name: "profile", title: "Profile", icon: "person-outline" },
      ]}
    />
  );
}
