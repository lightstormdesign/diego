import { Navbar } from "@/components/site/Navbar";
import { DiegoWorld } from "@/components/site/DiegoWorld";

// Home is the portal, the flight, and Diego's world with his story told
// inside it (DiegoWorld.jsx), the same shape as Burnell's and Soleil's Home:
// no footer, the story's closing chapter is the way on.
export default function Home() {
  return (
    <div data-testid="home-page" className="relative bg-[var(--sm-black)]">
      <Navbar />
      <DiegoWorld />
    </div>
  );
}
