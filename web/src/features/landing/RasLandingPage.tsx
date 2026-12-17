/**
 * [UI Component] Trang Landing tổng hợp RASora
 * Mục đích: Lắp ghép tuần tự các section của trang giới thiệu (Navbar, Hero, Vấn đề, Giải pháp 3D, Vòng tuần hoàn, Chi phí và Footer).
 */

import React from "react";
import LandingNavbar from "./components/LandingNavbar";
import HeroVideoSection from "./components/HeroVideoSection";
import TraditionalLimitationsSection from "./components/TraditionalLimitationsSection";
import RasOverviewSection from "./components/RasOverviewSection";
import RasLoopExplorer from "./components/RasLoopExplorer";
import CostCriteriaSection from "./components/CostCriteriaSection";
import PlatformBridgeFooter from "./components/PlatformBridgeFooter";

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
