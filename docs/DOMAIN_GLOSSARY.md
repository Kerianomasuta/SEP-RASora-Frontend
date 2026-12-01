# Từ điển Nghiệp vụ RAS & Mô hình Thực thể (Chuẩn bị Mock Data)

## 1. Thuật ngữ chuyên ngành RAS
- **RAS (Recirculating Aquaculture System):** Hệ thống nuôi trồng thủy sản tuần hoàn, tái sử dụng nước qua các công đoạn lọc cơ học, lọc sinh học, khử khí và bổ sung oxy.
- **TAN-N (Total Ammonia Nitrogen):** Tổng lượng đạm amoniac sinh ra từ chất thải cá và thức ăn dư; cần được xử lý qua **Biofilter** để tránh gây độc.
- **DO (Dissolved Oxygen):** Oxy hòa tan trong nước (mg/L); thông số sống còn cho cá và vi sinh hiếu khí.
- **Drum Filter:** Thiết bị lọc trống quay giúp tách phân cá và chất rắn lơ lửng (TSS) trước khi nước vào lọc vi sinh.
- **Biofilter (Lọc vi sinh):** Bể chứa giá thể vi sinh chuyển hóa TAN-N (amoniac -> nitrit -> nitrat).
- **Degassing Tower (Tháp khử khí):** Loại bỏ $CO_2$ hòa tan dư thừa và ổn định pH nước.
- **Head Loss (Tổn thất cột áp):** Độ sụt áp qua đường ống, co, van, chênh lệch cao độ; quyết định lưu lượng thực tế của bơm và tuyến tự chảy.

## 2. Các Thực thể chính (Entities) cho Mock Data
- `User`: `id`, `name`, `email`, `role` (`customer` | `designer` | `admin`), `avatar`, `status`
- `ConsultationRequest`: `id`, `customerId`, `designerId`, `fishSpecies`, `scaleKg`, `areaDimensions`, `budget`, `notes`, `aiSummary`, `status` (`intake` | `assigned` | `in_design` | `reviewing` | `accepted` | `revision_requested`)
- `RasModel`: `id`, `ownerUid`, `requestId` (nullable), `name`, `status` (`draft` | `verified` | `released`), `equipments[]`, `pipes[]`, `fishLoadConfig`, `updatedAt`
- `Equipment`: `id`, `type` (9 nhóm), `name`, `dimensions`, `elevation`, `powerW`, `capacity`, `unitPrice`, `sku`
- `SimulationRun`: `id`, `modelId`, `scenario` (`normal` | `pump_off` | `air_off` | `power_outage` | `drum_stop` | `bio_drop`), `timeSeries[]`, `alerts[]`
- `AiVerification`: `id`, `modelId`, `snapshotHash`, `findings[]` (`code`, `severity`: `blocking` | `warning` | `suggestion` | `unable_to_verify`, `targetId`, `evidence`, `aiExplanation`, `suggestionText`, `designerJustification`), `canRelease`
- `ReleasedVersion`: `id`, `modelId`, `versionTag` (`A1`, `A2`...), `problemSolvedSummary`, `qualitySummary`, `policyAccepted`, `customerFeedback[]`
- `WarehouseItem`: `sku`, `equipmentType`, `name`, `stockQty`, `minThreshold`, `unitPrice`, `restockAlertSent`
- `Order`: `id`, `customerId`, `versionId`, `items[]`, `totalAmount`, `deliveryMethod` (`pickup` | `shipping`), `paymentStatus`, `shippingStatus`, `shipperTrackingCode`

