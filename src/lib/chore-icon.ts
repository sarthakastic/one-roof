import {
  Bath,
  BedDouble,
  BrushCleaning,
  ClipboardCheck,
  CookingPot,
  Droplets,
  Milk,
  PawPrint,
  ReceiptIndianRupee,
  ShoppingBag,
  Sprout,
  Trash2,
  Utensils,
  WashingMachine,
  Wrench,
  type LucideIcon,
} from "lucide-react";

// The first match wins, so narrower words come before broader ones: "clean the bathroom" is a bath.
const ICONS: [RegExp, LucideIcon][] = [
  [/\b(bins?|trash|garbage|rubbish|waste|dustbin|kach(ra|da)|koo?da)\b/, Trash2],
  [/\b(dish(es)?|utensils?|bartan|vessels?)\b/, Utensils],
  [/\b(bath(room)?s?|toilets?|washrooms?|shower)\b/, Bath],
  [/\b(laundry|clothes|kapd[ea]|washing machine|ironing)\b/, WashingMachine],
  [/\b(plants?|garden|paudh[ea]|balcony)\b/, Sprout],
  [/\b(milk|doodh)\b/, Milk],
  [/\b(grocer(y|ies)|shopping|sabzi|vegetables?|ration|buy)\b/, ShoppingBag],
  [/\b(cook(ing)?|kitchen|dinner|lunch|breakfast|khana|stove|gas)\b/, CookingPot],
  [/\b(water|paani|pani|filter)\b/, Droplets],
  [/\b(rent|bills?|electricity|wifi|internet|recharge)\b/, ReceiptIndianRupee],
  [/\b(dogs?|cats?|pets?|walk)\b/, PawPrint],
  [/\b(beds?|bedsheets?|sheets?|chadd?ar)\b/, BedDouble],
  [/\b(fix|repair|plumber|electrician|service)\b/, Wrench],
  [/\b(clean(ing)?|sweep(ing)?|mop(ping)?|jhaa?d(u|oo)|po[nc]cha|dust(ing)?|vacuum|safai|hall|floors?)\b/, BrushCleaning],
];

/** A picture for a chore, guessed from its title in English or Hinglish. */
export function choreIcon(title: string): LucideIcon {
  const words = title.toLowerCase();
  return ICONS.find(([pattern]) => pattern.test(words))?.[1] ?? ClipboardCheck;
}
