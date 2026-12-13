import React from "react";
import LandingNavbar from "./LandingNavbar";
import HeroVideoSection from "./HeroVideoSection";
import TraditionalLimitationsSection from "./TraditionalLimitationsSection";
import RasOverviewSection from "./RasOverviewSection";
import RasLoopExplorer from "./RasLoopExplorer";
import CostCriteriaSection from "./CostCriteriaSection";
import PlatformBridgeFooter from "./PlatformBridgeFooter";

export default function RasLandingPage() {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-aqua-50 text-aqua-950">
      <LandingNavbar />
      <main>
        <HeroVideoSection />
        <TraditionalLimitationsSection />
        <RasOverviewSection />
        <RasLoopExplorer />
        <CostCriteriaSection />
      </main>
      <PlatformBridgeFooter />
    </div>
  );
}
