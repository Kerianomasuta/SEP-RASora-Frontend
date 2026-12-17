/**
 * [Barrel Export] Public API của feature Auth & Mail
 * Mục đích: Export các màn hình (LoginView, GoogleCallbackView, ResetPasswordView, AccountSecurityModalHost), API services, hooks và types công khai.
 */

export { default as LoginView } from "./LoginView";
export { default as AuthScreen } from "./AuthScreen";
export {
  AccountSecurityModal,
  AccountSecurityModalHost,
} from "./components/AccountSecurityModal";
export { default as GoogleCallbackView } from "./components/GoogleCallbackView";
export { default as ResetPasswordView } from "./components/ResetPasswordView";
export * from "./api/auth.api";
export * from "./api/mail.api";
export * from "./types";
