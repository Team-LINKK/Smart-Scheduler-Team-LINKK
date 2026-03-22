import {
  Bell,
  FileText,
  HelpCircle,
  Home,
  Lock,
  Mail,
  Settings,
  Shield,
  User,
} from "lucide-react";

import { ExpandableTabs } from "@/components/ui/expandable-tabs";
import { Button } from "@/components/ui/neon-button";

function DefaultDemo() {
  const tabs = [
    { title: "Dashboard", icon: Home },
    { title: "Notifications", icon: Bell },
    { type: "separator" as const },
    { title: "Settings", icon: Settings },
    { title: "Support", icon: HelpCircle },
    { title: "Security", icon: Shield },
  ];

  return (
    <div className="flex flex-col gap-4">
      <ExpandableTabs tabs={tabs} />
    </div>
  );
}

function CustomColorDemo() {
  const tabs = [
    { title: "Profile", icon: User },
    { title: "Messages", icon: Mail },
    { type: "separator" as const },
    { title: "Documents", icon: FileText },
    { title: "Privacy", icon: Lock },
  ];

  return (
    <div className="flex flex-col gap-4">
      <ExpandableTabs
        tabs={tabs}
        activeColor="text-blue-500"
        className="border-blue-200 dark:border-blue-800"
      />
    </div>
  );
}

function NeonButtonDefault() {
  return (
    <div className="flex flex-col gap-3">
      <Button>Button</Button>
      <NeonWithNoNeon />
      <NeonSolid />
    </div>
  );
}

function NeonWithNoNeon() {
  return (
    <div className="flex flex-col gap-2">
      <Button neon={false}>normal button</Button>
    </div>
  );
}

function NeonSolid() {
  return (
    <div className="flex flex-col gap-2">
      <Button variant="solid">solid</Button>
    </div>
  );
}

export { CustomColorDemo, DefaultDemo, NeonButtonDefault, NeonSolid, NeonWithNoNeon };
