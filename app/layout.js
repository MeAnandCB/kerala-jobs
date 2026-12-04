import "./globals.css";
import "./sheets/sheets.css";
import "./home.css";
export const metadata = { title: "Kerala Placement Hub", description: "Job openings for Luminar Technolab courses" };
export default function Layout({ children }) {
  return (<html lang="en"><body>{children}</body></html>);
}
