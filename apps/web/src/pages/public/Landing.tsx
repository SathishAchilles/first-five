import { useEffect } from "react";
import { Calculator, Capabilities, Explore, FinalCta } from "./landing/Closing";
import { Decide, FindOut } from "./landing/Evidence";
import { Hero } from "./landing/Hero";
import { Journeys, OneSystem, Problem, Scattered } from "./landing/Story";
import { TestIt, Variations } from "./landing/Transform";

/** Public landing page: why shoppers leave, how First Five finds out, and how a change gets made and tested, on the sample VELORA store. */
export function LandingPage() {
  useEffect(() => {
    document.title = "First Five: find out why shoppers don't buy";
  }, []);
  return (
    <>
      <Hero />
      <Problem />
      <Journeys />
      <Scattered />
      <OneSystem />
      <FindOut />
      <Decide />
      <Variations />
      <TestIt />
      <Calculator />
      <Capabilities />
      <Explore />
      <FinalCta />
    </>
  );
}
