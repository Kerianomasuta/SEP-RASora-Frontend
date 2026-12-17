/**
 * [Domain Engine] Logic tính báo giá linh kiện & đặt phiên bản
 * Mục đích: Tạo bảng báo giá từ BOM bản vẽ theo giá kho hiện tại, kiểm tra giá hợp lệ và sinh mã phiên bản tiếp theo (v1, v2...).
 */

import type {
  ConsultationRequest,
  OrderRecord,
  ReleasedVersion,
  WarehouseItem,
} from "@/types/ras";

export interface QuoteLine {
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
  stockQty: number;
  shopName?: string;
  /** hidden: an admin took it off sale. */
  status: "available" | "out_of_stock" | "hidden" | "ordered";
  /** The active order that already contains this line. */
  orderId?: string;
  selected: boolean;
}

export interface OrderQuote {
  requestId: string;
  versionTag: string;
  lines: QuoteLine[];
  items: OrderRecord["items"];
  designBalanceDue: number;
  componentsTotal: number;
  totalAmount: number;
}

/**
 * The single source for what an order contains and costs: the checkout button
 * and the created order both use it. Unit prices come from the warehouse.
 */
export function buildOrderQuote({
  release,
  request,
  warehouse,
  orders,
  buyComponents = true,
  excludedSkus = {},
}: {
  release: ReleasedVersion;
  request?: ConsultationRequest;
  warehouse: WarehouseItem[];
  orders: OrderRecord[];
  buyComponents?: boolean;
  excludedSkus?: Record<string, boolean>;
}): OrderQuote {
  const requestOrders = orders.filter(
    (o) =>
      o.requestId === release.requestId && o.shippingStatus !== "cancelled"
  );
  const releaseOrders = requestOrders.filter(
    (o) => o.versionTag === release.versionTag
  );

  const needed = new Map<string, { name: string; qty: number }>();
  for (const eq of release.snapshotModel.equipments) {
    const line = needed.get(eq.sku);
    if (line) line.qty += 1;
    else needed.set(eq.sku, { name: eq.name, qty: 1 });
  }

  const lines = Array.from(needed, ([sku, { name, qty }]): QuoteLine => {
    const stock = warehouse.find((w) => w.sku === sku);
    const order = releaseOrders.find((o) => o.items.some((i) => i.sku === sku));
    const status = order
      ? "ordered"
      : stock?.hidden
        ? "hidden"
        : stock && stock.stockQty >= qty && isValidPrice(stock.unitPrice)
        ? "available"
        : "out_of_stock";
    return {
      sku,
      name: stock?.name ?? name,
      qty,
      unitPrice: stock?.unitPrice ?? 0,
      stockQty: stock?.stockQty ?? 0,
      shopName: stock?.shopName,
      status,
      orderId: order?.id,
      selected: buyComponents && status === "available" && !excludedSkus[sku],
    };
  });

  const items = lines
    .filter((l) => l.selected)
    .map(({ sku, name, qty, unitPrice }) => ({ sku, name, qty, unitPrice }));
  const componentsTotal = items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);

  const designFeePaid = requestOrders.reduce(
    (sum, o) => sum + o.designBalanceDue,
    0
  );
  const designBalanceDue = request
    ? Math.max(0, request.designFeeVnd - request.depositPaidVnd - designFeePaid)
    : 0;

  return {
    requestId: release.requestId,
    versionTag: release.versionTag,
    lines,
    items,
    designBalanceDue,
    componentsTotal,
    totalAmount: designBalanceDue + componentsTotal,
  };
}

export function isValidPrice(price: number): boolean {
  return Number.isInteger(price) && price > 0;
}

/** Next "A<n>" tag within one request. */
export function nextVersionTag(
  releases: ReleasedVersion[],
  requestId: string
): string {
  const latest = releases
    .filter((r) => r.requestId === requestId)
    .reduce((max, r) => Math.max(max, Number(r.versionTag.slice(1)) || 0), 0);
  return `A${latest + 1}`;
}
