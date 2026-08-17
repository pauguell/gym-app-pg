import {
  Dumbbell,
  HeartPulse,
  Activity,
  Footprints,
  MoveHorizontal,
  Hand,
  CircleDot,
  Shapes,
  type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Pit: HeartPulse,
  Esquena: MoveHorizontal,
  Cames: Footprints,
  Espatlles: Shapes,
  Braços: Hand,
  Core: CircleDot,
  Cardio: Activity,
  "Cames / Espatlles": Dumbbell,
  Altres: Dumbbell,
};
