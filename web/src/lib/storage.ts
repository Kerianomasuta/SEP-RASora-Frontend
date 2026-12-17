/**
 * [Domain Engine] Tiện ích lưu trữ trạng thái demo trên localStorage
 * Mục đích: Đọc, ghi và xóa trạng thái phiên làm việc cục bộ theo khóa phiên bản (rasora:state:v1; tăng version khi đổi cấu trúc dữ liệu) để không mất dữ liệu khi tải lại trang.
 */

const KEY = "rasora:state:v1";

export function loadState<T>(): Partial<T> | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Partial<T>) : null;
  } catch {
    return null;
  }
}

export function saveState<T>(state: T): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    // Full or blocked storage: the app keeps working, only without saving.
    return false;
  }
}

export function clearState() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
