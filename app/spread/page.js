import SpreadMonitor from "../../components/SpreadMonitor";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata = {
  title: "Spread Monitor | ANT, SPCX, DXYZ, VCX",
  description: "Live look-through discounts for DXYZ and VCX at today's ANT and SPCX prices, the residual moves their holdings don't explain, and what the option markets charge for the same ANT exposure.",
  openGraph: {
    title: "Spread Monitor | ANT, SPCX, DXYZ, VCX",
    description: "Live look-through discounts for DXYZ and VCX, residual tape, and option-implied cost of ANT exposure.",
    type: "website",
  },
};

export default function SpreadPage() {
  return (
    <>
      <Header />
      <SpreadMonitor />
      <Footer />
    </>
  );
}
