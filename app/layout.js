import "./globals.css";
import "leaflet/dist/leaflet.css";

export const metadata = {
  title: "Philly Nest List",
  description:
    "A private, collaborative shortlist of Philadelphia-area apartments and houses.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
