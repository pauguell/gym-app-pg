import {
  Dumbbell,
  HeartPulse,
  Activity,
  Footprints,
  MoveHorizontal,
  Hand,
  CircleDot,
  Shapes,
  BicepsFlexed,
  Bike,
  PersonStanding,
  Waves,
  Timer,
  Flame,
  Zap,
  Target,
  Mountain,
  Trophy,
  Heart,
  Weight,
  ArrowUpFromLine,
  StretchHorizontal,
  Brain,
  Hourglass,
  Rows3,
  Medal,
  type LucideIcon,
} from "lucide-react";
import { useCategories } from "@/hooks/useCategories";

export const ICON_OPTIONS: Record<string, LucideIcon> = {
  dumbbell: Dumbbell,
  biceps: BicepsFlexed,
  weight: Weight,
  heartPulse: HeartPulse,
  heart: Heart,
  activity: Activity,
  footprints: Footprints,
  moveHorizontal: MoveHorizontal,
  hand: Hand,
  circleDot: CircleDot,
  shapes: Shapes,
  bike: Bike,
  person: PersonStanding,
  waves: Waves,
  timer: Timer,
  hourglass: Hourglass,
  flame: Flame,
  zap: Zap,
  target: Target,
  mountain: Mountain,
  trophy: Trophy,
  medal: Medal,
  jump: ArrowUpFromLine,
  stretch: StretchHorizontal,
  rows: Rows3,
  brain: Brain,
};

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

/** Returns a function mapping a category name to its icon (custom > default by name > dumbbell). */
export function useCategoryIcon() {
  const { categories } = useCategories();
  return (name: string): LucideIcon => {
    const custom = categories.find((c) => c.name === name)?.icon;
    if (custom && ICON_OPTIONS[custom]) return ICON_OPTIONS[custom];
    return CATEGORY_ICONS[name] ?? Dumbbell;
  };
}
