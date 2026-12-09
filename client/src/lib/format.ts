const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

// The API stores money in paise: 49900 → "₹499.00"
export function formatPrice(paise: number): string {
  return inr.format(paise / 100);
}