export interface User {
  id: number;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number; // paise
  stock: number;
  imageUrl: string | null;
  categoryId: number;
  category: Category;
}

export interface ProductList {
  items: Product[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CartItem{
  productId:number;
  name: string;
  imageUrl: string | null;
  price:number;
  quantity:number;
  lineTotal:number; // paise, computed by the server
  inStock:boolean;  // false if stock fell below this quantity
}

export interface Cart{
  items: CartItem[];
  itemCount:number;
  subtotal:number; // paise
}