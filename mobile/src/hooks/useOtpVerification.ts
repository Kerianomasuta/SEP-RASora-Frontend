/**
 * [Custom Hook] Quản lý luồng gửi và xác thực mã OTP email cho RASora Mobile
 * Mục đích: Điều phối trạng thái gửi/xác thực OTP, bộ đếm ngược gửi lại (60s), thời hạn mã OTP (5 phút), thời hạn phiên đã xác thực (15 phút) và thông báo lỗi tiếng Việt.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { isValidOtpCode } from "@shared";
import { ApiError, getApiErrorMessage } from "../services/api";
import {
  accountSecurityService,
  DEFAULT_OTP_EXPIRES_IN_SECONDS,
  DEFAULT_OTP_VERIFIED_EXPIRES_IN_SECONDS,
} from "../services/accountSecurityService";

export const OTP_RESEND_COOLDOWN_SECONDS = 60;

export interface UseOtpVerificationResult {
  isSending: boolean;
  isVerifying: boolean;
  isLoading: boolean;
  otpSent: boolean;
  isVerified: boolean;
  resendCooldown: number;
  otpExpiresIn: number;
  verifiedExpiresIn: number;
  error: string | null;
  sendOtp: () => Promise<boolean>;
  verifyOtp: (otp: string) => Promise<boolean>;
  clearError: () => void;
  consumeVerification: () => void;
  resetOtpState: () => void;
}

function extractRetryWaitSeconds(error: unknown): number | null {
  const rawMessage =
    error instanceof ApiError
      ? error.messages.join(" ")
      : error instanceof Error
        ? error.message
        : "";
  const match = rawMessage.match(/wait\s+(\d+)\s+seconds/i);
  if (match) {
    const parsed = Number.parseInt(match[1], 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  if (error instanceof ApiError && error.status === 429) {
    return OTP_RESEND_COOLDOWN_SECONDS;
  }
  return null;
}

export function useOtpVerification(): UseOtpVerificationResult {
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpExpiresIn, setOtpExpiresIn] = useState(0);
  const [verifiedExpiresIn, setVerifiedExpiresIn] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const isSendingRef = useRef(false);
  const isVerifyingRef = useRef(false);
  const resendCooldownRef = useRef(0);

  resendCooldownRef.current = resendCooldown;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const hasResendCooldown = resendCooldown > 0;
  useEffect(() => {
    if (!hasResendCooldown) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [hasResendCooldown]);

  const shouldTickOtpExpiry = otpSent && !isVerified && otpExpiresIn > 0;
  useEffect(() => {
    if (!shouldTickOtpExpiry) return;
    const timer = setInterval(() => {
      setOtpExpiresIn((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [shouldTickOtpExpiry]);

  const shouldTickVerifiedExpiry = isVerified && verifiedExpiresIn > 0;
  useEffect(() => {
    if (!shouldTickVerifiedExpiry) return;
    const timer = setInterval(() => {
      setVerifiedExpiresIn((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [shouldTickVerifiedExpiry]);

  useEffect(() => {
    if (isVerified && verifiedExpiresIn === 0) {
      setIsVerified(false);
    }
  }, [isVerified, verifiedExpiresIn]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const consumeVerification = useCallback(() => {
    setIsVerified(false);
    setVerifiedExpiresIn(0);
    setOtpSent(false);
    setOtpExpiresIn(0);
    setError(null);
  }, []);

  const resetOtpState = useCallback(() => {
    setError(null);
    setOtpSent(false);
    setOtpExpiresIn(0);
    setIsVerified(false);
    setVerifiedExpiresIn(0);
  }, []);

  const sendOtp = useCallback(async (): Promise<boolean> => {
    if (isSendingRef.current) {
      return false;
    }
    const activeCooldown = resendCooldownRef.current;
    if (activeCooldown > 0) {
      setError(`Vui lòng đợi ${activeCooldown} giây trước khi gửi lại mã OTP.`);
      return false;
    }

    isSendingRef.current = true;
    setIsSending(true);
    setError(null);

    try {
      const res = await accountSecurityService.sendVerificationOtp();
      if (!isMountedRef.current) return false;

      const expiresIn =
        res.expiresIn > 0 ? res.expiresIn : DEFAULT_OTP_EXPIRES_IN_SECONDS;
      setOtpSent(true);
      setOtpExpiresIn(expiresIn);
      setIsVerified(false);
      setVerifiedExpiresIn(0);
      resendCooldownRef.current = OTP_RESEND_COOLDOWN_SECONDS;
      setResendCooldown(OTP_RESEND_COOLDOWN_SECONDS);
      setError(null);
      return true;
    } catch (err) {
      if (!isMountedRef.current) return false;

      const message = getApiErrorMessage(
        err,
        "Không thể gửi mã OTP. Vui lòng thử lại.",
      );
      const waitSeconds = extractRetryWaitSeconds(err);
      if (waitSeconds !== null) {
        resendCooldownRef.current = waitSeconds;
        setResendCooldown(waitSeconds);
      }
      setError(message);
      return false;
    } finally {
      isSendingRef.current = false;
      if (isMountedRef.current) {
        setIsSending(false);
      }
    }
  }, []);

  const verifyOtp = useCallback(async (otp: string): Promise<boolean> => {
    if (isVerifyingRef.current) {
      return false;
    }
    if (!isValidOtpCode(otp)) {
      setError("Mã OTP phải gồm đúng 6 chữ số.");
      return false;
    }

    isVerifyingRef.current = true;
    setIsVerifying(true);
    setError(null);

    try {
      const res = await accountSecurityService.verifyEmailOtp({
        otp: otp.trim(),
      });
      if (!isMountedRef.current) return false;

      if (!res.verified) {
        setError("Mã OTP không đúng hoặc đã hết hạn.");
        return false;
      }

      const verifiedTtl =
        res.expiresIn > 0
          ? res.expiresIn
          : DEFAULT_OTP_VERIFIED_EXPIRES_IN_SECONDS;
      setIsVerified(true);
      setVerifiedExpiresIn(verifiedTtl);
      setOtpExpiresIn(0);
      setError(null);
      return true;
    } catch (err) {
      if (!isMountedRef.current) return false;

      setError(
        getApiErrorMessage(err, "Xác thực mã OTP thất bại. Vui lòng thử lại."),
      );
      return false;
    } finally {
      isVerifyingRef.current = false;
      if (isMountedRef.current) {
        setIsVerifying(false);
      }
    }
  }, []);

  return {
    isSending,
    isVerifying,
    isLoading: isSending || isVerifying,
    otpSent,
    isVerified,
    resendCooldown,
    otpExpiresIn,
    verifiedExpiresIn,
    error,
    sendOtp,
    verifyOtp,
    clearError,
    consumeVerification,
    resetOtpState,
  };
}
