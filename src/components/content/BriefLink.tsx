import Link from "next/link";
import type { ReactNode } from "react";

// R-841: replaces BookingLink. The public Microsoft Bookings page is gone per
// Ben's no-anonymous-booking decision; every surface that used to offer a
// booking now sends the visitor to the structured brief form instead.
export function BriefLink({
  className = "button-primary",
  children = "Send a project brief",
  onClick,
}: {
  className?: string;
  children?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link href="/contact/#brief" className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
