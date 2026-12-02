import type { BuiltinProduct, Category } from "../types";

export const DEFAULT_CATEGORIES: Omit<Category, "_id" | "hidden" | "isSystem">[] = [
  { kind: "product", name: "餐饮", icon: "🍜", color: "#C3A9B4", sort: 1 },
  { kind: "product", name: "交通", icon: "🚇", color: "#D8BE92", sort: 2 },
  { kind: "product", name: "购物", icon: "🛍️", color: "#C4B3D6", sort: 3 },
  { kind: "product", name: "娱乐", icon: "🎮", color: "#A6C1A1", sort: 4 },
  { kind: "product", name: "居住", icon: "🏠", color: "#A3B6CF", sort: 5 },
  { kind: "product", name: "医疗", icon: "💊", color: "#C4B3D6", sort: 6 },
  { kind: "product", name: "教育", icon: "📚", color: "#9FBDBB", sort: 7 },
  { kind: "product", name: "其他", icon: "📦", color: "#ADA69E", sort: 8 },
  { kind: "date", name: "工作日", icon: "💼", color: "#A3B6CF", sort: 1 },
  { kind: "date", name: "周末", icon: "🌴", color: "#A6C1A1", sort: 2 },
  { kind: "date", name: "节日", icon: "🎉", color: "#C3A9B4", sort: 3 },
  { kind: "date", name: "旅行", icon: "✈️", color: "#C4B3D6", sort: 4 },
];

export const BUILTIN_PRODUCTS: BuiltinProduct[] = [
  { name: "美式咖啡", emoji: "☕", categoryName: "餐饮", price: 2200, color: "#C3A9B4" },
  { name: "拿铁", emoji: "🥛", categoryName: "餐饮", price: 2800, color: "#D8BE92" },
  { name: "面包", emoji: "🥐", categoryName: "餐饮", price: 1200, color: "#D8BE92" },
  { name: "地铁票", emoji: "🚇", categoryName: "交通", price: 500, color: "#A3B6CF" },
  { name: "出租车", emoji: "🚕", categoryName: "交通", price: 3200, color: "#D8BE92" },
  { name: "公交卡", emoji: "🚌", categoryName: "交通", price: 200, color: "#A6C1A1" },
  { name: "口红", emoji: "💄", categoryName: "购物", price: 19900, color: "#C4B3D6" },
  { name: "帆布包", emoji: "👜", categoryName: "购物", price: 8900, color: "#C4B3D6" },
  { name: "耳机", emoji: "🎧", categoryName: "购物", price: 39900, color: "#A9B8D2" },
  { name: "电影票", emoji: "🎬", categoryName: "娱乐", price: 4500, color: "#A6C1A1" },
  { name: "游戏皮肤", emoji: "🎮", categoryName: "娱乐", price: 6800, color: "#C4B3D6" },
  { name: "演唱会票", emoji: "🎤", categoryName: "娱乐", price: 38000, color: "#C4B3D6" },
  { name: "洗衣液", emoji: "🧴", categoryName: "居住", price: 3990, color: "#A3B6CF" },
  { name: "绿植", emoji: "🪴", categoryName: "居住", price: 2500, color: "#A6C1A1" },
  { name: "感冒药", emoji: "💊", categoryName: "医疗", price: 1800, color: "#C4B3D6" },
  { name: "教材", emoji: "📚", categoryName: "教育", price: 4990, color: "#9FBDBB" },
  { name: "奶茶", emoji: "🧋", categoryName: "餐饮", price: 1500, color: "#D8BE92" },
  { name: "纸巾", emoji: "🧻", categoryName: "其他", price: 990, color: "#ADA69E" },
];
