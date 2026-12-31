import { mark } from "@/mark";
import type { ReactNode } from "react";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "@fontsource/caveat/latin-600.css";
import "@/style.css";
import "@/masthead.css";
import "@/gallery.css";
import "@/footer.css";

export const metadata = {
  icons: { icon: mark },
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
