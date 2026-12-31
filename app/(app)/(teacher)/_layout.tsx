import { RoleTabs } from "@/components/navigation/RoleTabs";

export default function TeacherLayout() {
  return (
    <RoleTabs
      role="teacher"
      tabs={[
        { name: "dashboard", title: "Dashboard", icon: "grid-outline" },
        { name: "chemicals", title: "Chemicals", icon: "flask-outline" },
        { name: "equipment", title: "Equipment", icon: "construct-outline" },
        { name: "bookings", title: "My Bookings", icon: "calendar-outline" },
        { name: "profile", title: "Profile", icon: "person-outline" },
      ]}
    />
  );
}
