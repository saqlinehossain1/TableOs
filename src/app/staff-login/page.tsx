import type { Metadata } from "next";
import { StaffPinLogin } from "@/components/staff-pin-login";
import { findDevice, readDeviceToken } from "@/lib/staff-device";

export const metadata: Metadata = {
  title: "Staff sign in",
};

export const dynamic = "force-dynamic";

export default async function StaffLoginPage() {
  const device = await findDevice(await readDeviceToken());
  return (
    <StaffPinLogin
      device={
        device && {
          restaurantName: device.restaurantName,
          staffName: device.staffName,
        }
      }
    />
  );
}
