import biryani from "@/assets/biryani.jpg";
import grill from "@/assets/grill.jpg";
import karahi from "@/assets/karahi.jpg";
export const money = (n: number) => `Rs ${Number(n).toLocaleString("en-PK")}`;
export function foodImage(name: string) {
  if (/biryani|rice/i.test(name)) return biryani;
  if (/tikka|kabab|boti|fish/i.test(name)) return grill;
  if (/karahi|nihari|daal|paneer/i.test(name)) return karahi;
  return undefined;
}
export function pageHead(title: string, description: string) {
  return {
    meta: [
      {
        title: title === "RestaurantOS" ? "RestaurantOS — Royal Dining" : `${title} — RestaurantOS`,
      },
      { name: "description", content: description },
      {
        property: "og:title",
        content:
          title === "RestaurantOS" ? "RestaurantOS — Royal Dining" : `${title} — RestaurantOS`,
      },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
