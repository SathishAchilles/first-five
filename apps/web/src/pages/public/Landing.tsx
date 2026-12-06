import { useEffect } from "react";
import { RevenueCalculator, FinalCta } from "./landing/CalculatorAndCta";
import { BehaviourAndFeedback, ContinuousLoop, ExperimentDesign, Prioritise, RecurringProblems, Results } from "./landing/ProductSections";
import { Hero, Journey, MeetFirstFive, Problem } from "./landing/StorySections";

/** Public landing page: the story from a leaving shopper to a measured improvement, on the fictional Skin & Co. store. */
export function LandingPage() {
  useEffect(() => {
    document.title = "First Five: AI-powered conversion optimisation for ecommerce";
  }, []);
  return (
    <>
      <Hero />
      <Problem />
      <MeetFirstFive />
      <Journey />
      <BehaviourAndFeedback />
      <RecurringProblems />
      <Prioritise />
      <ExperimentDesign />
      <Results />
      <ContinuousLoop />
      <RevenueCalculator />
      <FinalCta />
    </>
  );
}
