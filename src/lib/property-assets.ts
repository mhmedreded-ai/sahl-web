import apartmentImg from "@/assets/prop-apartment.jpg";
import officeImg from "@/assets/prop-office.jpg";
import shopImg from "@/assets/prop-shop.jpg";
import villaImg from "@/assets/prop-villa.jpg";

export const TYPE_LABEL: Record<string, string> = {
  apartment: "شقة",
  villa: "فيلا",
  shop: "محل",
  office: "مكتب",
};

const FALLBACK_IMAGES: Record<string, string> = {
  apartment: apartmentImg,
  villa: villaImg,
  shop: shopImg,
  office: officeImg,
};

export function getFallbackImage(type?: string): string {
  if (!type) return apartmentImg;
  return FALLBACK_IMAGES[type] ?? apartmentImg;
}
