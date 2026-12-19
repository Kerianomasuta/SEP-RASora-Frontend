"use client";

/**
 * [Custom Hook] Điều phối các thao tác bảo mật tài khoản (cập nhật hồ sơ, đổi mật khẩu, gửi/xác nhận đặt lại mật khẩu)
 * Mục đích: Gọi API update-user, change-password, send-forgot-password-mail và forgot-password; đồng bộ lại JWT sau khi sửa tên và hiển thị kết quả qua Pop-up toàn cục.
 */

import { useCallback, useState } from "react";
import { getApiErrorMessage } from "@/lib/api/client";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import {
  changeCurrentPassword,
  refreshAuthTokens,
  resetPasswordWithLink,
  updateCurrentUser,
} from "../api/auth.api";
import { sendForgotPasswordEmail } from "../api/mail.api";
import type {
  ChangePasswordRequestDto,
  ForgotPasswordRequestDto,
  UpdateUserRequestDto,
} from "../types";
import {
  isValidBackendPhone,
  isValidEmail,
  isValidUuidV4,
  normalizePhoneForBackend,
  validateNewPassword,
} from "../utils/authMapper";

export function useAccountSecurity() {
  const {
    syncSessionFromBackend,
    clearLocalSession,
    pushNotif,
    notifySuccess,
    notifyError,
  } = useWorkspace();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateProfile = useCallback(
    async (payload: UpdateUserRequestDto): Promise<boolean> => {
      const trimmedName = payload.full_name?.trim();
      const normalizedPhone = payload.phone
        ? normalizePhoneForBackend(payload.phone)
        : undefined;

      if (!trimmedName && !normalizedPhone) {
        notifyError("Vui lòng nhập họ tên hoặc số điện thoại cần cập nhật.");
        return false;
      }
      if (normalizedPhone && !isValidBackendPhone(normalizedPhone)) {
        notifyError(
          "Số điện thoại chỉ gồm chữ số (có thể bắt đầu bằng dấu +).",
        );
        return false;
      }

      setIsSubmitting(true);
      try {
        await updateCurrentUser({
          full_name: trimmedName,
          phone: normalizedPhone,
        });

        try {
          await refreshAuthTokens();
        } catch {
          // Không chặn hiển thị nếu refresh tạm thời lỗi
        }
        await syncSessionFromBackend({
          phone: normalizedPhone,
        });

        pushNotif("Nodemailer", "Đã cập nhật hồ sơ tài khoản thành công.");
        return true;
      } catch (err) {
        notifyError(getApiErrorMessage(err, "Cập nhật thông tin thất bại."));
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [syncSessionFromBackend, pushNotif, notifyError],
  );

  const changePassword = useCallback(
    async (payload: ChangePasswordRequestDto): Promise<boolean> => {
      if (!payload.currentPassword) {
        notifyError("Vui lòng nhập mật khẩu hiện tại.");
        return false;
      }
      const pwdErr = validateNewPassword(payload.newPassword);
      if (pwdErr) {
        notifyError(pwdErr);
        return false;
      }
      if (payload.newPassword === payload.currentPassword) {
        notifyError("Mật khẩu mới phải khác mật khẩu hiện tại.");
        return false;
      }

      setIsSubmitting(true);
      try {
        await changeCurrentPassword(payload);
        clearLocalSession();
        notifySuccess(
          "Đổi mật khẩu thành công! Vui lòng đăng nhập lại bằng mật khẩu mới.",
          5000,
        );
        return true;
      } catch (err) {
        notifyError(getApiErrorMessage(err, "Đổi mật khẩu thất bại."));
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [clearLocalSession, notifySuccess, notifyError],
  );

  const requestForgotPasswordMail = useCallback(
    async (email: string): Promise<boolean> => {
      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
        notifyError("Vui lòng nhập địa chỉ email hợp lệ để nhận liên kết đặt lại mật khẩu.");
        return false;
      }
      setIsSubmitting(true);
      try {
        const res = await sendForgotPasswordEmail({ email: trimmedEmail });
        const mins = Math.max(1, Math.round((res.expiresIn || 900) / 60));
        pushNotif(
          "Nodemailer",
          `Nếu tài khoản hợp lệ, liên kết đặt lại mật khẩu sẽ được gửi tới ${trimmedEmail} (hiệu lực ${mins} phút, dùng 1 lần).`,
        );
        return true;
      } catch (err) {
        notifyError(
          getApiErrorMessage(err, "Không thể gửi email đặt lại mật khẩu."),
        );
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [pushNotif, notifyError],
  );

  const submitForgotPassword = useCallback(
    async (payload: ForgotPasswordRequestDto): Promise<boolean> => {
      if (!isValidUuidV4(payload.uuid)) {
        notifyError(
          "Liên kết đặt lại mật khẩu không hợp lệ (thiếu hoặc sai UUID).",
        );
        return false;
      }
      const pwdErr = validateNewPassword(payload.newPassword);
      if (pwdErr) {
        notifyError(pwdErr);
        return false;
      }

      setIsSubmitting(true);
      try {
        await resetPasswordWithLink(payload);
        clearLocalSession();
        notifySuccess(
          "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.",
          5000,
        );
        return true;
      } catch (err) {
        notifyError(getApiErrorMessage(err, "Đặt lại mật khẩu thất bại."));
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [clearLocalSession, notifySuccess, notifyError],
  );

  return {
    isSubmitting,
    updateProfile,
    changePassword,
    requestForgotPasswordMail,
    submitForgotPassword,
  };
}
