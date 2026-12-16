"use client";

/**
 * [Custom Hook] Quản lý luồng gửi & xác thực mã OTP 6 chữ số qua Email
 * Mục đích: Gọi POST /api/v1/mail/send-otp (đếm ngược cooldown 60 giây) và POST /api/v1/mail/verify-otp, đẩy toàn bộ phản hồi thành công/lỗi lên Pop-up toàn cục.
 */

import { useCallback, useEffect, useState } from "react";
import { ApiError, getApiErrorMessage } from "@/lib/api/client";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { sendVerificationOtp, verifyEmailOtp } from "../api/mail.api";
import { isValidOtpCode } from "../utils/authMapper";

const RESEND_COOLDOWN_SECONDS = 60;

export function useOtpVerification() {
  const { notifySuccess, notifyError, notifyWarning } = useWorkspace();
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verifiedRemainingSeconds, setVerifiedRemainingSeconds] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [resendCooldown]);

  useEffect(() => {
    if (verifiedRemainingSeconds <= 0) {
      setIsVerified(false);
      return;
    }
    const id = setInterval(() => {
      setVerifiedRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsVerified(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [verifiedRemainingSeconds]);

  const sendOtp = useCallback(async (): Promise<boolean> => {
    if (resendCooldown > 0) return false;
    setIsSending(true);
    try {
      const res = await sendVerificationOtp();
      setOtpSent(true);
      setIsVerified(false);
      setVerifiedRemainingSeconds(0);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      const mins = Math.max(1, Math.round((res.expiresIn || 300) / 60));
      notifySuccess(
        `Đã gửi mã OTP 6 số tới email của bạn (hiệu lực ${mins} phút).`,
      );
      return true;
    } catch (err) {
      const msg = getApiErrorMessage(err, "Không thể gửi mã OTP.");
      if (err instanceof ApiError && err.status === 429) {
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
        notifyWarning(msg);
      } else {
        notifyError(msg);
      }
      return false;
    } finally {
      setIsSending(false);
    }
  }, [resendCooldown, notifySuccess, notifyError, notifyWarning]);

  const verifyOtp = useCallback(
    async (otp: string): Promise<boolean> => {
      if (!isValidOtpCode(otp)) {
        notifyError("Mã OTP phải gồm đúng 6 chữ số.");
        return false;
      }
      setIsVerifying(true);
      try {
        const res = await verifyEmailOtp({ otp });
        if (!res.verified) {
          notifyError("Mã OTP không hợp lệ hoặc đã hết hạn.");
          return false;
        }
        const ttl = res.expiresIn > 0 ? res.expiresIn : 900;
        setIsVerified(true);
        setVerifiedRemainingSeconds(ttl);
        notifySuccess(
          `Xác thực OTP thành công (hiệu lực ${Math.round(ttl / 60)} phút cho 1 thao tác).`,
        );
        return true;
      } catch (err) {
        notifyError(getApiErrorMessage(err, "Xác thực mã OTP thất bại."));
        return false;
      } finally {
        setIsVerifying(false);
      }
    },
    [notifySuccess, notifyError],
  );

  const consumeVerification = useCallback(() => {
    setIsVerified(false);
    setVerifiedRemainingSeconds(0);
    setOtpSent(false);
  }, []);

  return {
    isSending,
    isVerifying,
    otpSent,
    isVerified,
    resendCooldown,
    verifiedRemainingSeconds,
    sendOtp,
    verifyOtp,
    consumeVerification,
  };
}
