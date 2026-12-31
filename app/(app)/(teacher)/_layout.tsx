import { RoleTabs } from "@/components/navigation/RoleTabs";

export default function TeacherLayout() {
  return (
    <RoleTabs
      role="teacher"
      hiddenRoutes={["chemicals", "equipment", "breakages"]}
      tabs={[
        { name: "dashboard", title: "Home", icon: "home-outline" },
        { name: "inventory", title: "Inventory", icon: "archive-outline" },
        { name: "bookings", title: "My Bookings", icon: "calendar-outline" },
        { name: "profile", title: "Profile", icon: "person-outline" },
      ]}
    />
  );
}
