import React, { useState, useEffect } from "react";
import { User, AppLanguage } from "../types";
import { t } from "../data/translations";
import {
  BootstrapStatus,
  fetchBootstrapStatus,
  loginWithPassword,
  registerAccount,
} from "../lib/authClient";

interface AuthViewProps {
  onLoginSuccess: (user: User) => void;
  language: AppLanguage;
  onToggleLanguage?: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  onLoginSuccess,
  language,
  onToggleLanguage,
}) => {
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [bootstrap, setBootstrap] = useState<BootstrapStatus | null>(null);

  // Login form state
  const [loginEmail, setLoginEmail] = useState(() => {
    try {
      return localStorage.getItem("maestro_remember_email") || "";
    } catch {
      return "";
    }
  });
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Registration form state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regConfirmEmail, setRegConfirmEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regBootstrapSecret, setRegBootstrapSecret] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regCert, setRegCert] = useState("");
  const [regDomain, setRegDomain] = useState("Legal");
  const [regError, setRegError] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    fetchBootstrapStatus()
      .then((status) => {
        setBootstrap(status);
        if (!status.hasAdmin) {
          setActiveTab("register");
        }
      })
      .catch(() => {
        // Ignore status check failures cleanly
      });
  }, []);

  const isClaimingInitialAdmin = Boolean(bootstrap && !bootstrap.hasAdmin);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    if (!loginEmail.trim()) {
      setLoginError(
        language === "es"
          ? "Por favor ingrese su correo electrónico"
          : "Please enter your email address"
      );
      return;
    }

    if (!loginPassword) {
      setLoginError(
        language === "es"
          ? "Por favor ingrese su contraseña"
          : "Please enter your password"
      );
      return;
    }

    setIsLoggingIn(true);
    try {
      const { user } = await loginWithPassword(loginEmail.trim(), loginPassword);
      if (rememberMe) {
        localStorage.setItem("maestro_remember_email", loginEmail.trim());
      } else {
        localStorage.removeItem("maestro_remember_email");
      }
      onLoginSuccess(user);
    } catch (err: any) {
      setLoginError(
        err?.message ||
          (language === "es"
            ? "Correo electrónico o contraseña incorrectos."
            : "Invalid email or password.")
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError("");

    if (!regName.trim() || !regEmail.trim()) {
      setRegError(
        language === "es"
          ? "Por favor complete todos los campos obligatorios."
          : "Please fill in all required fields."
      );
      return;
    }

    if (regEmail.trim().toLowerCase() !== regConfirmEmail.trim().toLowerCase()) {
      setRegError(
        language === "es"
          ? "Los correos electrónicos no coinciden."
          : "Email addresses do not match."
      );
      return;
    }

    if (isClaimingInitialAdmin && !regBootstrapSecret.trim()) {
      setRegError(
        language === "es"
          ? "Se requiere la clave de configuración inicial proporcionada por el administrador del servidor."
          : "The server administrator's bootstrap secret is required for initial setup."
      );
      return;
    }

    const minPwdLen = isClaimingInitialAdmin ? 8 : 6;
    if (!regPassword || regPassword.length < minPwdLen) {
      setRegError(
        language === "es"
          ? `La contraseña debe tener al menos ${minPwdLen} caracteres.`
          : `Password must be at least ${minPwdLen} characters.`
      );
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError(
        language === "es"
          ? "Las contraseñas no coinciden."
          : "Passwords do not match."
      );
      return;
    }

    setIsRegistering(true);
    try {
      const { user } = await registerAccount({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        bootstrapSecret: isClaimingInitialAdmin ? regBootstrapSecret : undefined,
        certTitle: regCert.trim() || undefined,
        primaryDomain: regDomain,
      });

      if (rememberMe) {
        localStorage.setItem("maestro_remember_email", user.email);
      }
      setRegBootstrapSecret("");
      setIsSuccess(true);
      setTimeout(() => {
        onLoginSuccess(user);
      }, 350);
    } catch (err: any) {
      setRegError(
        err?.message ||
          (language === "es"
            ? "No se pudo crear la cuenta. Intente nuevamente."
            : "Unable to create account. Please try again.")
      );
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="w-full max-w-xl bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
      {/* Top Hero Banner */}
      <div className="bg-primary text-on-primary p-6 sm:p-7 flex flex-col gap-2 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-white/10 rounded-xl">
              <span className="material-symbols-outlined text-[24px]">translate</span>
            </span>
            <span className="font-bold text-sm tracking-wider uppercase opacity-95">
              {t("appTitle", language)}
            </span>
          </div>

          {onToggleLanguage && (
            <button
              onClick={onToggleLanguage}
              type="button"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <span className="material-symbols-outlined text-[16px]">language</span>
              <span>{language === "en" ? "Español (ES)" : "English (EN)"}</span>
            </button>
          )}
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-white mt-1">
          {language === "es" ? "Portal de Intérpretes Profesionales" : "Professional Interpreter Portal"}
        </h1>
        <p className="text-xs sm:text-sm text-white/80 max-w-lg leading-relaxed">
          {language === "es"
            ? "Inicie sesión con su cuenta verificada o regístrese para acceder al glosario multidominio y herramientas terminológicas."
            : "Sign in with your verified account or create a profile to access multi-domain glossaries and terminology curation tools."}
        </p>
      </div>

      {/* Tab Selector & Form Body */}
      <div className="p-6 sm:p-7 flex flex-col gap-5">
        {/* Tab Selector */}
        <div className="flex items-center justify-center p-1 bg-surface-container rounded-2xl max-w-sm mx-auto w-full">
          <button
            type="button"
            onClick={() => {
              setActiveTab("login");
              setLoginError("");
            }}
            className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === "login"
                ? "bg-surface-container-lowest text-primary shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {language === "es" ? "Iniciar Sesión" : "Log In"}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("register");
              setRegError("");
            }}
            className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === "register"
                ? "bg-surface-container-lowest text-primary shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {language === "es" ? "Crear Cuenta" : "Create Account"}
          </button>
        </div>

        {/* TAB 1: LOG IN */}
        {activeTab === "login" && (
          <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
            <div>
              <label className="text-xs font-bold text-on-surface-variant block mb-1">
                {language === "es" ? "Correo Electrónico" : "Email Address"} *
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="name@interpreter.org"
                className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-on-surface-variant block">
                  {language === "es" ? "Contraseña" : "Password"} *
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[11px] text-primary font-semibold hover:underline cursor-pointer"
                >
                  {showPassword
                    ? (language === "es" ? "Ocultar" : "Hide")
                    : (language === "es" ? "Mostrar" : "Show")}
                </button>
              </div>
              <input
                type={showPassword ? "text" : "password"}
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-on-surface-variant pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded accent-primary w-4 h-4 cursor-pointer"
                />
                <span>{language === "es" ? "Recordar mi correo" : "Remember my email"}</span>
              </label>
            </div>

            {loginError && (
              <div className="p-3 bg-error-container/30 border border-error/30 text-error rounded-xl text-xs font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">error</span>
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 bg-primary text-on-primary font-bold text-sm rounded-xl hover:bg-primary/90 transition-colors cursor-pointer shadow-md mt-1 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">
                {isLoggingIn ? "hourglass_top" : "login"}
              </span>
              {isLoggingIn
                ? (language === "es" ? "Verificando..." : "Signing in...")
                : (language === "es" ? "Iniciar Sesión" : "Log In")}
            </button>
          </form>
        )}

        {/* TAB 2: CREATE ACCOUNT */}
        {activeTab === "register" && (
          <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-4">
            {isClaimingInitialAdmin && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-950 rounded-xl text-xs flex items-start gap-2">
                <span className="material-symbols-outlined text-[18px] text-amber-700 shrink-0 mt-0.5">
                  admin_panel_settings
                </span>
                <div>
                  <span className="font-bold block">
                    {language === "es"
                      ? "Configuración inicial: Superadministrador"
                      : "Initial Setup: Superadmin Account"}
                  </span>
                  <span className="opacity-90">
                    {language === "es"
                      ? "El primer Superadministrador solo se puede crear con la clave secreta de configuración definida por el administrador del servidor."
                      : "The first Superadmin can only be created with the bootstrap secret configured by the server administrator."}
                  </span>
                </div>
              </div>
            )}

            {isClaimingInitialAdmin && (
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Clave secreta de configuración inicial" : "Administrator Bootstrap Secret"} *
                </label>
                <input
                  type="password"
                  required
                  autoComplete="off"
                  value={regBootstrapSecret}
                  onChange={(e) => setRegBootstrapSecret(e.target.value)}
                  className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-on-surface-variant block mb-1">
                {language === "es" ? "Nombre Completo del Intérprete" : "Full Name"} *
              </label>
              <input
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder={language === "es" ? "ej. Juan Pérez" : "e.g. Professional Interpreter"}
                className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Correo Electrónico" : "Email Address"} *
                </label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="usuario@dominio.org"
                  className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Confirmar Correo" : "Confirm Email"} *
                </label>
                <input
                  type="email"
                  required
                  value={regConfirmEmail}
                  onChange={(e) => setRegConfirmEmail(e.target.value)}
                  placeholder="usuario@dominio.org"
                  className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-on-surface-variant block">
                    {language === "es"
                      ? `Contraseña (mín. ${isClaimingInitialAdmin ? 8 : 6})`
                      : `Password (min. ${isClaimingInitialAdmin ? 8 : 6})`} *
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="text-[10px] text-primary font-semibold hover:underline cursor-pointer"
                  >
                    {showRegPassword
                      ? (language === "es" ? "Ocultar" : "Hide")
                      : (language === "es" ? "Mostrar" : "Show")}
                  </button>
                </div>
                <input
                  type={showRegPassword ? "text" : "password"}
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Confirmar Contraseña" : "Confirm Password"} *
                </label>
                <input
                  type={showRegPassword ? "text" : "password"}
                  required
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Acreditaciones / Certificación" : "Professional Certifications"}
                </label>
                <input
                  type="text"
                  value={regCert}
                  onChange={(e) => setRegCert(e.target.value)}
                  placeholder={language === "es" ? "ej. Intérprete Judicial Federal / CCHI" : "e.g. Federal Court / CCHI Healthcare"}
                  className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Especialidad Primaria" : "Primary Specialization"}
                </label>
                <select
                  value={regDomain}
                  onChange={(e) => setRegDomain(e.target.value)}
                  className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium cursor-pointer"
                >
                  <option value="Legal">{language === "es" ? "Legal y Judicial" : "Legal & Courtroom"}</option>
                  <option value="Medical">{language === "es" ? "Médico y Clínico" : "Medical & Clinical"}</option>
                  <option value="Financial">{language === "es" ? "Financiero y Bancario" : "Financial & Banking"}</option>
                  <option value="Social">{language === "es" ? "Servicios Sociales y Comunitarios" : "Social Services & Community"}</option>
                  <option value="Technical">{language === "es" ? "Técnico e Industrial" : "Technical & Engineering"}</option>
                </select>
              </div>
            </div>

            {regError && (
              <div className="p-3 bg-error-container/30 border border-error/30 text-error rounded-xl text-xs font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">error</span>
                {regError}
              </div>
            )}

            {isSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                {language === "es" ? "¡Cuenta creada exitosamente! Iniciando sesión..." : "Account created successfully! Signing you in..."}
              </div>
            )}

            <button
              type="submit"
              disabled={isRegistering}
              className="w-full py-3 bg-primary text-on-primary font-bold text-sm rounded-xl hover:bg-primary/90 transition-colors cursor-pointer shadow-md mt-1 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">
                {isRegistering ? "hourglass_top" : "how_to_reg"}
              </span>
              {isRegistering
                ? (language === "es" ? "Registrando..." : "Creating account...")
                : (language === "es" ? "Registrar e Ingresar" : "Create Account & Sign In")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
