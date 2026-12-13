import 'package:flutter/material.dart';
import 'auth_models.dart';

enum EquipmentCategory { tank, treatment, utility }

enum EquipmentType {
  roundTank,
  rectTank,
  nurseryTank,
  settlingBasin,
  drumFilter,
  biofilter,
  pumpSump,
  waterPump,
  aerator,
  degassingTower,
  uvSterilizer,
  oxygenCone;

  String get webTypeKey => switch (this) {
        EquipmentType.roundTank => 'round_tank',
        EquipmentType.rectTank => 'rect_tank',
        EquipmentType.nurseryTank => 'nursery_tank',
        EquipmentType.settlingBasin => 'settling_basin',
        EquipmentType.drumFilter => 'drum_filter',
        EquipmentType.biofilter => 'biofilter',
        EquipmentType.pumpSump => 'pump_sump',
        EquipmentType.waterPump => 'water_pump',
        EquipmentType.aerator => 'aerator',
        EquipmentType.degassingTower => 'degassing_tower',
        EquipmentType.uvSterilizer => 'uv_sterilizer',
        EquipmentType.oxygenCone => 'oxygen_cone',
      };
}

enum EquipmentShape { cylinder, box, coneCylinder, drum, tower, pump }

enum PipeType {
  gravity,
  pressure,
  air,
  drain;

  String get webTypeKey => switch (this) {
        PipeType.gravity => 'gravity',
        PipeType.pressure => 'pressure',
        PipeType.air => 'air',
        PipeType.drain => 'drain',
      };
}

class RasEquipment {
  const RasEquipment({
    required this.id,
    required this.code,
    required this.type,
    required this.category,
    required this.shape,
    required this.name,
    required this.shortLabel,
    required this.sku,
    required this.x,
    required this.y,
    required this.width,
    required this.length,
    required this.height,
    required this.waterLevel,
    required this.elevation,
    this.rotation = 0,
    required this.powerW,
    required this.unitPrice,
    required this.specs,
    required this.flowInfo,
    required this.accentColor,
    this.flowCapacityM3h,
    this.mediaVolumeM3,
    this.oxygenSupplyKgDay,
  });

  final String id;
  final String code;
  final EquipmentType type;
  final EquipmentCategory category;
  final EquipmentShape shape;
  final String name;
  final String shortLabel;
  final String sku;

  /// Position on floor plan in meters (0..floorWidthM, 0..floorLengthM).
  final double x;
  final double y;
  final double width;
  final double length;
  final double height;
  final double waterLevel;
  final double elevation;
  final double rotation;
  final int powerW;
  final int unitPrice;
  final String specs;
  final String flowInfo;
  final Color accentColor;
  final double? flowCapacityM3h;
  final double? mediaVolumeM3;
  final double? oxygenSupplyKgDay;

  Map<String, dynamic> toWebJson() => {
        'id': id,
        'type': type.webTypeKey,
        'name': name,
        'sku': sku,
        'x': x,
        'y': y,
        'width': width,
        'length': length,
        'height': height,
        'waterLevel': waterLevel,
        'elevation': elevation,
        'rotation': rotation,
        'powerW': powerW,
        'unitPrice': unitPrice,
        if (flowCapacityM3h != null) 'flowCapacityM3h': flowCapacityM3h,
        if (mediaVolumeM3 != null) 'mediaVolumeM3': mediaVolumeM3,
        if (oxygenSupplyKgDay != null) 'oxygenSupplyKgDay': oxygenSupplyKgDay,
      };
}

class RasPipe {
  const RasPipe({
    required this.id,
    required this.fromId,
    required this.toId,
    required this.type,
    required this.diameterMm,
    this.extraLengthM = 1.0,
    this.hasValve = false,
    this.valveOpen = true,
  });

  final String id;
  final String fromId;
  final String toId;
  final PipeType type;
  final int diameterMm;
  final double extraLengthM;
  final bool hasValve;
  final bool valveOpen;

  Map<String, dynamic> toWebJson() => {
        'id': id,
        'fromId': fromId,
        'toId': toId,
        'type': type.webTypeKey,
        'diameterMm': diameterMm,
        'extraLengthM': extraLengthM,
        'hasValve': hasValve,
        'valveOpen': valveOpen,
      };
}

class FishLoadConfig {
  const FishLoadConfig({
    required this.species,
    required this.targetBiomassKg,
    required this.stockingDensityKgM3,
    required this.feedRatePct,
    this.electricityPriceVnd = 2450,
    this.operatingHoursPerDay = 24,
  });

  final String species;
  final double targetBiomassKg;
  final double stockingDensityKgM3;
  final double feedRatePct;
  final int electricityPriceVnd;
  final int operatingHoursPerDay;

  Map<String, dynamic> toWebJson() => {
        'species': species,
        'targetBiomassKg': targetBiomassKg,
        'stockingDensityKgM3': stockingDensityKgM3,
        'feedRatePct': feedRatePct,
        'electricityPriceVnd': electricityPriceVnd,
        'operatingHoursPerDay': operatingHoursPerDay,
      };
}

class RasModel {
  const RasModel({
    required this.id,
    required this.name,
    this.ownerName = 'Nguyễn Trung Kiên',
    this.status = 'verified',
    this.updatedAt = '12/11/2026 19:50',
    required this.floorWidthM,
    required this.floorLengthM,
    required this.equipments,
    required this.pipes,
    required this.fishLoad,
  });

  final String id;
  final String name;
  final String ownerName;
  final String status;
  final String updatedAt;
  final double floorWidthM;
  final double floorLengthM;
  final List<RasEquipment> equipments;
  final List<RasPipe> pipes;
  final FishLoadConfig fishLoad;

  Map<String, dynamic> toWebJson() => {
        'id': id,
        'name': name,
        'ownerName': ownerName,
        'status': status,
        'updatedAt': updatedAt,
        'floorWidthM': floorWidthM,
        'floorLengthM': floorLengthM,
        'equipments': equipments.map((e) => e.toWebJson()).toList(),
        'pipes': pipes.map((p) => p.toWebJson()).toList(),
        'fishLoad': fishLoad.toWebJson(),
      };
}

class ZoneSummary {
  const ZoneSummary({
    required this.id,
    required this.shortTitle,
    required this.shortSub,
    required this.fullName,
    required this.flowRate,
    required this.capacity,
    required this.equipments,
  });

  final String id;
  final String shortTitle;
  final String shortSub;
  final String fullName;
  final String flowRate;
  final String capacity;
  final List<String> equipments;
}

class AiStressScenario {
  const AiStressScenario({
    required this.scenario,
    required this.statusLabel,
    required this.recoveryTime,
    required this.actionTaken,
  });

  final String scenario;
  final String statusLabel;
  final String recoveryTime;
  final String actionTaken;
}

class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.senderRole,
    required this.senderName,
    required this.text,
    required this.createdAt,
  });

  final String id;
  final UserRole senderRole;
  final String senderName;
  final String text;
  final String createdAt;
}

enum ReleaseStatus { pendingReview, revisionRequested, accepted }

class CustomerFeedbackEntry {
  const CustomerFeedbackEntry({
    required this.id,
    required this.category,
    required this.message,
    required this.createdAt,
  });

  final String id;
  final String category;
  final String message;
  final String createdAt;
}

class ReleasedVersion {
  const ReleasedVersion({
    required this.id,
    required this.requestId,
    required this.versionTag,
    required this.releasedAt,
    required this.designerName,
    required this.aiScore,
    required this.problemSolvedSummary,
    required this.qualitySummary,
    required this.status,
    required this.policyAccepted,
    required this.estimatedCapexVnd,
    required this.savedCapexVnd,
    required this.monthlyOpexVnd,
    required this.powerEfficiencyNote,
    required this.zones,
    required this.simulations,
    required this.feedbackLog,
    required this.snapshotModel,
  });

  final String id;
  final String requestId;
  final String versionTag;
  final String releasedAt;
  final String designerName;
  final double aiScore;
  final String problemSolvedSummary;
  final String qualitySummary;
  final ReleaseStatus status;
  final bool policyAccepted;
  final int estimatedCapexVnd;
  final int savedCapexVnd;
  final int monthlyOpexVnd;
  final String powerEfficiencyNote;
  final List<ZoneSummary> zones;
  final List<AiStressScenario> simulations;
  final List<CustomerFeedbackEntry> feedbackLog;
  final RasModel snapshotModel;

  ReleasedVersion copyWith({
    ReleaseStatus? status,
    bool? policyAccepted,
    List<CustomerFeedbackEntry>? feedbackLog,
  }) {
    return ReleasedVersion(
      id: id,
      requestId: requestId,
      versionTag: versionTag,
      releasedAt: releasedAt,
      designerName: designerName,
      aiScore: aiScore,
      problemSolvedSummary: problemSolvedSummary,
      qualitySummary: qualitySummary,
      status: status ?? this.status,
      policyAccepted: policyAccepted ?? this.policyAccepted,
      estimatedCapexVnd: estimatedCapexVnd,
      savedCapexVnd: savedCapexVnd,
      monthlyOpexVnd: monthlyOpexVnd,
      powerEfficiencyNote: powerEfficiencyNote,
      zones: zones,
      simulations: simulations,
      feedbackLog: feedbackLog ?? this.feedbackLog,
      snapshotModel: snapshotModel,
    );
  }
}

class ConsultationRequest {
  const ConsultationRequest({
    required this.id,
    required this.customerName,
    required this.fishSpecies,
    required this.scaleKg,
    required this.areaDimensions,
    required this.budgetVnd,
    required this.waterSource,
    required this.salinityPpt,
    required this.specialConditions,
    required this.depositPaidVnd,
    required this.designFeeVnd,
    required this.no2EstimateKgDay,
    required this.no3EstimateKgDay,
    required this.aiTechnicalBrief,
    required this.statusLabel,
    required this.claimedByDesigner,
    required this.createdAt,
  });

  final String id;
  final String customerName;
  final String fishSpecies;
  final double scaleKg;
  final String areaDimensions;
  final int budgetVnd;
  final String waterSource;
  final int salinityPpt;
  final String specialConditions;
  final int depositPaidVnd;
  final int designFeeVnd;
  final double no2EstimateKgDay;
  final double no3EstimateKgDay;
  final String aiTechnicalBrief;
  final String statusLabel;
  final String claimedByDesigner;
  final String createdAt;
}

class OrderItem {
  const OrderItem({
    required this.sku,
    required this.name,
    required this.qty,
    required this.unitPrice,
  });

  final String sku;
  final String name;
  final int qty;
  final int unitPrice;
}

class OrderRecord {
  const OrderRecord({
    required this.id,
    required this.requestId,
    required this.versionTag,
    required this.items,
    required this.designBalanceDue,
    required this.componentsTotal,
    required this.totalAmount,
    required this.nearestWarehouse,
    required this.deliveryMethodLabel,
    required this.address,
    required this.paymentStatusLabel,
    required this.shippingStatusLabel,
    required this.trackingCode,
    required this.createdAt,
  });

  final String id;
  final String requestId;
  final String versionTag;
  final List<OrderItem> items;
  final int designBalanceDue;
  final int componentsTotal;
  final int totalAmount;
  final String nearestWarehouse;
  final String deliveryMethodLabel;
  final String address;
  final String paymentStatusLabel;
  final String shippingStatusLabel;
  final String trackingCode;
  final String createdAt;
}

class AppNotification {
  const AppNotification({
    required this.id,
    required this.channel,
    required this.title,
    required this.time,
    this.unread = true,
  });

  final String id;
  final String channel;
  final String title;
  final String time;
  final bool unread;
}
