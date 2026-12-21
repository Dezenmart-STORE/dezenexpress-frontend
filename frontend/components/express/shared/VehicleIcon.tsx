import {
  MotorbikeIcon,
  BikeIcon,
  CarIcon,
  VanIcon,
  TruckIcon,
} from "@/components/Icons";

/** One icon per vehicle type the API accepts (bike | bicycle | car | van | truck). */
export default function VehicleIcon({
  type,
  size = 20,
  color,
  className,
}: {
  type?: string | null;
  size?: number;
  color?: string;
  className?: string;
}) {
  const key = (type ?? "").toLowerCase();
  const Icon =
    key === "bicycle"
      ? BikeIcon
      : key === "car"
        ? CarIcon
        : key === "van"
          ? VanIcon
          : key === "truck"
            ? TruckIcon
            : MotorbikeIcon; // bike, and the old "motorcycle" / "tricycle" values
  return <Icon size={size} color={color} className={className} />;
}
