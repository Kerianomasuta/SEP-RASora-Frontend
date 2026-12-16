"use client";

/**
 * [UI Component] Không gian làm việc theo route riêng cho Designer (/designer)
 * Mục đích: Bọc toàn bộ khu vực thiết kế RAS (KPI bar, 5 tab thiết kế/mô hình/cấu hình/mô phỏng/AI QA, QueueModal và AutoFixDialog) trong RoleLayoutShell.
 */

import React from "react";
import RoleLayoutShell from "@/components/workspace/RoleLayoutShell";
import AutoFixDialog from "./components/AutoFixDialog";
import QueueModal from "./components/QueueModal";
import DesignerKpiBar from "./components/DesignerKpiBar";
import DesignWorkspaceTab from "./tabs/DesignWorkspaceTab";
import MyModelsTab from "./tabs/MyModelsTab";
import FarmConfigTab from "./tabs/FarmConfigTab";
import SimulationTab from "./tabs/SimulationTab";
import AiVersionsTab from "./tabs/AiVersionsTab";
import { useDesignerModelEditor } from "./hooks/useDesignerModelEditor";

export default function DesignerWorkspace() {
  const editor = useDesignerModelEditor();

  return (
    <RoleLayoutShell
      requiredRole="designer"
      onOpenQueue={() => editor.setShowQueueModal(true)}
    >
      {editor.autoFixProposal && (
        <AutoFixDialog
          proposal={editor.autoFixProposal}
          onApply={editor.handleApplyAutoFix}
          onClose={() => editor.setAutoFixProposal(null)}
        />
      )}

      {editor.showQueueModal && (
        <QueueModal
          requests={editor.requests}
          myClaimedCount={editor.myClaimedCount}
          onClose={() => editor.setShowQueueModal(false)}
          onClaimRequest={editor.handleClaimRequestFromQueue}
          onLockSpec={editor.handleLockSpec}
          onSendChat={editor.handleSendChat}
        />
      )}

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-[var(--surface-canvas)]">
        <DesignerKpiBar
          activeModel={editor.activeModel}
          metrics={editor.metrics}
          blockingCount={editor.blockingCount}
          findingsCount={editor.findings.length}
          modelsCount={editor.models.length}
          releasesCount={editor.releases.length}
          activeTab={editor.activeTab}
          onSelectTab={editor.selectDesignerTab}
        />

        {editor.activeTab === "design" && (
          <DesignWorkspaceTab
            activeModel={editor.activeModel}
            selectedEquipment={editor.selectedEquipment}
            selectedEqId={editor.selectedEqId}
            metrics={editor.metrics}
            findings={editor.findings}
            blockingCount={editor.blockingCount}
            canRelease={editor.canRelease}
            nextReleaseTag={editor.nextReleaseTag}
            onSelectEq={editor.setSelectedEqId}
            onAddEquipment={editor.handleAddEquipment}
            onMoveEquipment={editor.handleMoveEquipment}
            onUpdateEquipmentField={editor.handleUpdateEquipmentField}
            onDuplicateEquipment={editor.handleDuplicateEquipment}
            onDeleteEquipment={editor.handleDeleteEquipment}
            onAddPipe={editor.handleAddPipe}
            onDeletePipe={editor.handleDeletePipe}
            onAutoFixBlocking={editor.handleAutoFixBlockingIssues}
            onReleaseVersion={editor.handleReleaseVersion}
            unjustifiedWarnings={editor.unjustifiedWarnings}
            canUndo={editor.canUndo}
            canRedo={editor.canRedo}
            onUndo={editor.handleUndo}
            onRedo={editor.handleRedo}
          />
        )}

        {editor.activeTab === "my_models" && (
          <MyModelsTab
            models={editor.models}
            activeModelId={editor.activeModel.id}
            onCreateModel={editor.handleCreateNewModel}
            onOpenModel={editor.handleOpenModel}
            onDuplicateModel={editor.handleDuplicateModel}
            onExportModelJson={editor.handleExportModelJson}
          />
        )}

        {editor.activeTab === "config" && (
          <FarmConfigTab
            activeModel={editor.activeModel}
            metrics={editor.metrics}
            onUpdateModel={editor.updateActiveModel}
            onBackToDesign={() => editor.selectDesignerTab("design")}
          />
        )}

        {editor.activeTab === "simulation" && (
          <SimulationTab activeModel={editor.activeModel} />
        )}

        {editor.activeTab === "versions" && (
          <AiVersionsTab
            findings={editor.findings}
            blockingCount={editor.blockingCount}
            releases={editor.releases}
            canRelease={editor.canRelease}
            nextReleaseTag={editor.nextReleaseTag}
            warningNotes={editor.warningNotes}
            unjustifiedWarnings={editor.unjustifiedWarnings}
            onUpdateWarningNote={editor.handleUpdateWarningNote}
            onAutoFixBlocking={editor.handleAutoFixBlockingIssues}
            onReleaseVersion={editor.handleReleaseVersion}
          />
        )}
      </div>
    </RoleLayoutShell>
  );
}
