const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

// The API stores money in paise: 49900 → "₹499.00"
export function formatPrice(paise: number): string {
  return inr.format(paise / 100);
}

// Soft tints for items without an image, picked by id so each keeps its color
const tints = ["#E7E1D3", "#D9E4DD", "#E8D9D2", "#DCDFE8"];
export const tintFor = (id: number) => tints[id % tints.length];