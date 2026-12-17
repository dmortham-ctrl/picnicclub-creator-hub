import { redirect } from "next/navigation";

/** The "Baru Meledak" and "Momen Musiman" lists were replaced by the dashboard's rankings on the Riset page. */
export default function RekomendasiPage() {
  redirect("/superadmin/riset/produk");
}
