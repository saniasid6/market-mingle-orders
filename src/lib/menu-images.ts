import beefSeekhKabab from "@/assets/menu/beef-seekh-kabab.jpg";
import chickenBiryani from "@/assets/menu/chicken-biryani.jpg";
import chickenCornSoup from "@/assets/menu/chicken-corn-soup.jpg";
import chickenKarahi from "@/assets/menu/chicken-karahi.jpg";
import chickenTikka from "@/assets/menu/chicken-tikka.jpg";
import crispyFishBites from "@/assets/menu/crispy-fish-bites.jpg";
import daalMakhani from "@/assets/menu/daal-makhani.jpg";
import dahiBhallay from "@/assets/menu/dahi-bhallay.jpg";
import doodhPattiChai from "@/assets/menu/doodh-patti-chai.jpg";
import garlicNaan from "@/assets/menu/garlic-naan.jpg";
import gulabJamun from "@/assets/menu/gulab-jamun.jpg";
import kheer from "@/assets/menu/kheer.jpg";
import malaiBoti from "@/assets/menu/malai-boti.jpg";
import mineralWater from "@/assets/menu/mineral-water.jpg";
import mintMargarita from "@/assets/menu/mint-margarita.jpg";
import muttonNihari from "@/assets/menu/mutton-nihari.jpg";
import palakPaneer from "@/assets/menu/palak-paneer.jpg";
import roghniNaan from "@/assets/menu/roghni-naan.jpg";

/**
 * One verified photo per dish, matched on the exact dish name (portion notes
 * such as "(Half)" or "(2 pcs)" are ignored). Dishes not listed here get a
 * clearly labelled placeholder instead of a look-alike photo.
 */
const DISH_PHOTOS: Record<string, string> = {
  "chicken corn soup": chickenCornSoup,
  "crispy fish bites": crispyFishBites,
  "dahi bhallay": dahiBhallay,
  "chicken karahi": chickenKarahi,
  "daal makhani": daalMakhani,
  "mutton nihari": muttonNihari,
  "palak paneer": palakPaneer,
  "beef seekh kabab": beefSeekhKabab,
  "chicken tikka": chickenTikka,
  "malai boti": malaiBoti,
  "chicken biryani": chickenBiryani,
  "garlic naan": garlicNaan,
  "roghni naan": roghniNaan,
  "gulab jamun": gulabJamun,
  kheer: kheer,
  "doodh patti chai": doodhPattiChai,
  "mineral water": mineralWater,
  "mint margarita": mintMargarita,
};

export function dishKey(name: string) {
  return name
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function dishPhoto(name: string): string | undefined {
  return DISH_PHOTOS[dishKey(name)];
}

export const photographedDishes = Object.keys(DISH_PHOTOS);
