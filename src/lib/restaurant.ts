export const money = (n: number) => `Rs ${Number(n).toLocaleString("en-PK")}`;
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
