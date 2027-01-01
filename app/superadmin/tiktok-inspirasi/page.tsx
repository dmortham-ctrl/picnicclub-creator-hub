import { redirect } from "next/navigation";

// The test page became the "Inspirasi" tab of Riset Produk; old links still arrive there.
export default function TikTokInspirationPage() {
  redirect("/userpanel/riset/produk?tab=inspirasi");
}
