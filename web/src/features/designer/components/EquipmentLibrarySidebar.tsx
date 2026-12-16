"use client";

/**
 * [UI Component] Thanh thư viện thiết bị RAS
 * Mục đích: Hiển thị danh mục thiết bị phân nhóm (bể nuôi, xử lý nước, phụ trợ) để Designer bấm thêm nhanh vào bản vẽ.
 */


import { useState } from "react";
import Image from "next/image";
import {
  ChevronDown,
  Cylinder,
  Layers3,
  Plus,
  Waves,
} from "lucide-react";
import { EQUIPMENT_CATALOG } from "@/data/mockData";
import type {
  EquipmentCategory,
  EquipmentType,
  RasEquipment,
} from "@/types/ras";
import styles from "../DesignerWorkspace.module.css";

const categories = [
  { key: "tank", title: "Bể nuôi & bồn chứa", icon: Cylinder },
  { key: "treatment", title: "Lọc & xử lý nước", icon: Layers3 },
  { key: "utility", title: "Bơm & cấp oxy", icon: Waves },
] as const;

interface EquipmentLibrarySidebarProps {
  equipments: RasEquipment[];
  selectedEquipmentId: string | null;
  onAddEquipment: (type: EquipmentType) => void;
  onSelectEquipment: (id: string) => void;
}

export default function EquipmentLibrarySidebar({
  equipments,
  selectedEquipmentId,
  onAddEquipment,
  onSelectEquipment,
}: EquipmentLibrarySidebarProps) {
  const [showPlaced, setShowPlaced] = useState(false);
  const [expanded, setExpanded] = useState<Record<EquipmentCategory, boolean>>({
    tank: true,
    treatment: true,
    utility: true,
  });

  return (
    <aside className={styles.sidebar} aria-label="Thiết bị">
      <h2 className={styles.panelTitle}>Thiết bị</h2>
      <div className={styles.sections}>
        <button
          type="button"
          aria-pressed={!showPlaced}
          onClick={() => setShowPlaced(false)}
        >
          Thư viện <small>{EQUIPMENT_CATALOG.length}</small>
        </button>
        <button
          type="button"
          aria-pressed={showPlaced}
          onClick={() => setShowPlaced(true)}
        >
          Đã đặt <small>{equipments.length}</small>
        </button>
      </div>
      <div className={styles.list}>
        {showPlaced ? (
          equipments.length ? (
            equipments.map((eq, index) => (
              <button
                key={eq.id}
                type="button"
                className={styles.item}
                aria-pressed={eq.id === selectedEquipmentId}
                onClick={() => onSelectEquipment(eq.id)}
              >
                <span className={styles.itemIndex}>{index + 1}</span>
                <span>
                  <strong>{eq.name}</strong>
                  <small>
                    {eq.sku} · Z +{eq.elevation} m
                  </small>
                </span>
              </button>
            ))
          ) : (
            <p className="p-4 text-sm text-slate-600">
              Chưa có thiết bị trên bản vẽ.
            </p>
          )
        ) : (
          categories.map(({ key, title, icon: Icon }) => (
            <div key={key}>
              <button
                type="button"
                className={styles.category}
                aria-expanded={expanded[key]}
                onClick={() =>
                  setExpanded((prev) => ({ ...prev, [key]: !prev[key] }))
                }
              >
                <Icon size={15} />
                {title}
                <ChevronDown
                  size={14}
                  className={expanded[key] ? "ml-auto" : "ml-auto -rotate-90"}
                />
              </button>
              {expanded[key] &&
                EQUIPMENT_CATALOG.filter((item) => item.category === key).map(
                  (item) => (
                    <button
                      key={item.type}
                      type="button"
                      draggable
                      className={`${styles.item} group`}
                      title={item.description}
                      aria-label={`Thêm ${item.label} vào bản vẽ`}
                      onDragStart={(event) =>
                        event.dataTransfer.setData(
                          "application/ras-equipment",
                          item.type
                        )
                      }
                      onClick={() => onAddEquipment(item.type)}
                    >
                      {/* Tinted with the colour the item has on the 2D plan.
                          Pictures come from tools/equipment-thumbs. */}
                      <span
                        className="w-12 h-10 p-1 rounded-lg shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: `${item.accentColor}1F` }}
                      >
                        <Image
                          src={`/images/equipment/${item.type}.webp`}
                          alt=""
                          width={48}
                          height={40}
                          draggable={false}
                          className="w-full h-full object-contain group-hover:scale-110 motion-reduce:transform-none transition-transform"
                        />
                      </span>
                      <span className="min-w-0">
                        <strong className="line-clamp-2">{item.label}</strong>
                        <small>{item.defaultCapacity}</small>
                      </span>
                      <Plus size={13} className="ml-auto shrink-0 text-slate-500" aria-hidden />
                    </button>
                  )
                )}
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
