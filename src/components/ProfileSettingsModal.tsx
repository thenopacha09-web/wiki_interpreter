import React, { useState, useEffect } from "react";
import { User, AppLanguage } from "../types";
import { updateMyProfile } from "../lib/authClient";

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: User;
  onUpdateProfile: (user: User) => void;
  language: AppLanguage;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUpdateProfile,
  language,
}) => {
  const [name, setName] = useState(currentUser?.name || "Professional Interpreter");
  const [email, setEmail] = useState(currentUser?.email || "");
  const [certTitle, setCertTitle] = useState(
    currentUser?.certTitle || "Certified Professional Interpreter"
  );
  const [primaryDomain, setPrimaryDomain] = useState(currentUser?.primaryDomain || "Legal & Medical");
  const [timezone, setTimezone] = useState("America/New_York (EST)");
  const [workingPairs, setWorkingPairs] = useState("English (US) ⇄ Spanish (Universal / LATAM)");
  const [autoExpandContext, setAutoExpandContext] = useState(true);

  // Password Change Fields
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [profileError, setProfileError] = useState("");

  // Confirmation & Save state
  const [isConfirmingChanges, setIsConfirmingChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (isOpen && currentUser) {
      setName(currentUser.name || "");
      setEmail(currentUser.email || "");
      setCertTitle(currentUser.certTitle || "Certified Professional Interpreter");
      setPrimaryDomain(currentUser.primaryDomain || "Legal & Medical");
      setPasswordError("");
      setProfileError("");
      setIsConfirmingChanges(false);
      setIsSaved(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordSection(false);
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const originalEmail = currentUser?.email || "";
  const isEmailChanging = email.trim().toLowerCase() !== originalEmail.trim().toLowerCase();
  const isPasswordChanging = showPasswordSection && (newPassword.length > 0 || confirmPassword.length > 0);
  const minPwdLen = currentUser?.role === "admin" ? 8 : 6;

  const handleInitialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setProfileError("");

    if (!currentUser) return;
    if (!email.trim() || !name.trim()) return;

    if (isPasswordChanging) {
      if (!currentPassword) {
        setPasswordError(
          language === "es"
            ? "Por favor ingrese su contraseña actual para continuar."
            : "Please enter your current password to change password."
        );
        return;
      }
      if (newPassword.length < minPwdLen) {
        setPasswordError(
          language === "es"
            ? `La nueva contraseña debe tener al menos ${minPwdLen} caracteres.`
            : `New password must be at least ${minPwdLen} characters.`
        );
        return;
      }
      if (newPassword !== confirmPassword) {
        setPasswordError(
          language === "es"
            ? "Las nuevas contraseñas no coinciden. Verifíquelas."
            : "New passwords do not match. Please verify."
        );
        return;
      }
    }

    if (isEmailChanging || isPasswordChanging) {
      setIsConfirmingChanges(true);
      return;
    }

    commitProfileUpdate();
  };

  const commitProfileUpdate = async () => {
    if (!currentUser) return;
    setIsSaving(true);
    setProfileError("");
    setPasswordError("");

    try {
      const { user } = await updateMyProfile({
        name: name.trim(),
        email: email.trim(),
        certTitle: certTitle.trim(),
        primaryDomain,
        ...(isPasswordChanging
          ? { currentPassword, newPassword }
          : {}),
      });

      onUpdateProfile(user);
      setIsConfirmingChanges(false);
      setIsSaved(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordSection(false);

      setTimeout(() => {
        setIsSaved(false);
        onClose();
      }, 1000);
    } catch (err: any) {
      const msg =
        err?.message ||
        (language === "es"
          ? "Error al guardar los cambios del perfil."
          : "Failed to save profile changes.");
      setProfileError(msg);
      if (isPasswordChanging) {
        setPasswordError(msg);
      }
      setIsConfirmingChanges(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-surface-container-lowest w-full max-w-xl rounded-3xl shadow-2xl border border-outline-variant/30 overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 bg-surface-container-low border-b border-outline-variant/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary text-on-primary font-bold text-base flex items-center justify-center shadow-xs">
              {name.charAt(0) || "U"}
            </div>
            <div>
              <h2 className="font-bold text-base text-on-surface">
                {language === "es" ? "Ajustes de Perfil de Intérprete" : "Interpreter Profile & Settings"}
              </h2>
              <p className="text-xs text-on-surface-variant">
                {language === "es"
                  ? "Configuración de credenciales, seguridad y preferencias"
                  : "Manage your credentials, security settings, and session preferences"}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-full transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Confirmation Overlay if Email or Password is changed */}
        {isConfirmingChanges ? (
          <div className="p-6 flex flex-col gap-4 animate-in fade-in duration-150">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-800 flex items-center justify-center border border-amber-500/30 shadow-xs">
              <span className="material-symbols-outlined text-[28px]">lock_reset</span>
            </div>

            <div>
              <h3 className="text-base font-bold text-on-surface">
                {language === "es"
                  ? "Confirmar Cambios de Cuenta y Seguridad"
                  : "Confirm Account & Security Changes"}
              </h3>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                {language === "es"
                  ? "Está a punto de modificar información sensible de su cuenta de intérprete. Por favor revise y confirme los siguientes cambios:"
                  : "You are about to modify sensitive account credentials. Please review and confirm the updates below:"}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 p-4 bg-surface-container-low rounded-2xl border border-outline-variant/20 text-xs">
              {isEmailChanging && (
                <div className="flex flex-col gap-1 pb-2 border-b border-outline-variant/15">
                  <span className="font-bold text-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-amber-700 text-[16px]">mail</span>
                    {language === "es" ? "Cambio de Correo Electrónico" : "Email Address Update"}
                  </span>
                  <div className="text-[11px] text-on-surface-variant">
                    <span className="line-through opacity-70">{originalEmail}</span>
                    {" → "}
                    <span className="font-bold text-primary">{email}</span>
                  </div>
                </div>
              )}

              {isPasswordChanging && (
                <div className="flex flex-col gap-1 pt-1">
                  <span className="font-bold text-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-amber-700 text-[16px]">key</span>
                    {language === "es" ? "Actualización de Contraseña" : "Password Modification"}
                  </span>
                  <p className="text-[11px] text-on-surface-variant">
                    {language === "es"
                      ? "Su nueva contraseña se cifrará y aplicará de inmediato en el servidor."
                      : "Your new password will be hashed and activated immediately on the server."}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant/20">
              <button
                type="button"
                onClick={() => setIsConfirmingChanges(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                {language === "es" ? "Volver y Editar" : "Back to Edit"}
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={commitProfileUpdate}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[16px]">check</span>
                {isSaving
                  ? language === "es" ? "Guardando..." : "Saving..."
                  : language === "es" ? "Sí, Confirmar Cambios" : "Yes, Confirm Changes"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleInitialSubmit} className="p-6 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Nombre Completo del Intérprete" : "Interpreter Full Name"} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2.5 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Correo Electrónico" : "Email Address"} *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2.5 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-on-surface-variant block mb-1">
                {language === "es" ? "Acreditaciones / Certificaciones Profesionales" : "Professional Certifications / Credentials"}
              </label>
              <input
                type="text"
                value={certTitle}
                onChange={(e) => setCertTitle(e.target.value)}
                placeholder="e.g. Federal Court Certified Interpreter (AOC) / CCHI Healthcare"
                className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2.5 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Especialidad Principal" : "Primary Specialization"}
                </label>
                <select
                  value={primaryDomain}
                  onChange={(e) => setPrimaryDomain(e.target.value)}
                  className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2.5 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                >
                  <option value="Legal & Courtroom">{language === "es" ? "Legal y Tribunales" : "Legal & Courtroom"}</option>
                  <option value="Medical & Clinical">{language === "es" ? "Médico y Clínico" : "Medical & Clinical"}</option>
                  <option value="Financial & Banking">{language === "es" ? "Financiero y Bancario" : "Financial & Banking"}</option>
                  <option value="Social Services & Immigration">{language === "es" ? "Servicios Sociales e Inmigración" : "Social Services & Immigration"}</option>
                  <option value="Technical & Engineering">{language === "es" ? "Técnico e Ingeniería" : "Technical & Engineering"}</option>
                  <option value="All Domains (Master Interpreter)">{language === "es" ? "Todos los Dominios (Intérprete Maestro)" : "All Domains (Master Interpreter)"}</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">
                  {language === "es" ? "Zona Horaria / Disponibilidad" : "Timezone / Shift"}
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2.5 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                >
                  <option value="America/New_York (EST)">America/New_York (EST / EDT)</option>
                  <option value="America/Chicago (CST)">America/Chicago (CST / CDT)</option>
                  <option value="America/Denver (MST)">America/Denver (MST / MDT)</option>
                  <option value="America/Los_Angeles (PST)">America/Los_Angeles (PST / PDT)</option>
                  <option value="Europe/Madrid (CET)">Europe/Madrid (CET)</option>
                  <option value="America/Santo_Domingo (AST)">America/Santo_Domingo (AST)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-on-surface-variant block mb-1">
                {language === "es" ? "Par de Idiomas de Trabajo" : "Working Language Pair"}
              </label>
              <input
                type="text"
                value={workingPairs}
                onChange={(e) => setWorkingPairs(e.target.value)}
                className="w-full bg-surface-container border border-outline-variant/30 rounded-xl px-3 py-2.5 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary font-medium"
              />
            </div>

            {/* Change Password Section */}
            <div className="pt-3 border-t border-outline-variant/20 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-amber-700">lock</span>
                  <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider">
                    {language === "es" ? "Seguridad y Contraseña" : "Security & Password"}
                  </h4>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPasswordSection(!showPasswordSection)}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  {showPasswordSection
                    ? language === "es" ? "Ocultar Cambio de Contraseña" : "Hide Password Fields"
                    : language === "es" ? "+ Cambiar Contraseña" : "+ Change Password"}
                </button>
              </div>

              {showPasswordSection && (
                <div className="p-4 bg-surface-container/40 rounded-2xl border border-outline-variant/20 flex flex-col gap-3 animate-in fade-in duration-150">
                  <div>
                    <label className="text-xs font-bold text-on-surface-variant block mb-1">
                      {language === "es" ? "Contraseña Actual" : "Current Password"} *
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-on-surface-variant block mb-1">
                        {language === "es" ? `Nueva Contraseña (mín. ${minPwdLen})` : `New Password (min. ${minPwdLen})`} *
                      </label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-on-surface-variant block mb-1">
                        {language === "es" ? "Confirmar Nueva Contraseña" : "Confirm New Password"} *
                      </label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  {passwordError && (
                    <div className="p-2 bg-error-container/20 border border-error/30 text-error text-xs font-medium rounded-xl flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px]">error</span>
                      {passwordError}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Account Role & Access Status */}
            <div className="p-4 bg-surface-container-low rounded-2xl border border-outline-variant/30 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-emerald-600">verified_user</span>
                  <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider">
                    {language === "es" ? "Rol de Acceso y Sincronización" : "Access Role & Sync"}
                  </h4>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    currentUser?.role === "admin"
                      ? "bg-amber-500/15 text-amber-900 border-amber-500/30"
                      : "bg-emerald-500/15 text-emerald-800 border-emerald-500/30"
                  }`}
                >
                  {currentUser?.role === "admin"
                    ? language === "es" ? "Administrador / Curador" : "Admin / Curator"
                    : language === "es" ? "Intérprete (Comunidad)" : "Community Interpreter"}
                </span>
              </div>
              <p className="text-[11px] text-on-surface-variant leading-relaxed">
                {currentUser?.role === "admin"
                  ? language === "es"
                    ? "Tienes permisos completos para editar términos, limpiar duplicados, gestionar roles de usuario y publicar el glosario oficial del equipo."
                    : "You have full permissions to edit terms, deduplicate variants, manage user roles, and publish the shared team glossary."
                  : language === "es"
                  ? "Puedes consultar todos los glosarios especializados, practicar con flashcards, sugerir correcciones y abrir tickets de soporte."
                  : "You can browse all specialized glossaries, study flashcards, suggest revisions, and submit support tickets."}
              </p>
            </div>

            {/* Live Session Preferences */}
            <div className="pt-2 border-t border-outline-variant/20 flex flex-col gap-3">
              <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider">
                {language === "es" ? "Preferencias de Consulta en Vivo" : "Live Session Preferences"}
              </h4>

              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoExpandContext}
                  onChange={(e) => setAutoExpandContext(e.target.checked)}
                  className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
                />
                <span className="text-xs text-on-surface font-medium">
                  {language === "es"
                    ? "Desplegar automáticamente advertencias de falsos cognados y multicontexto"
                    : "Automatically expand multi-context cross-domain variations and false-cognate warnings"}
                </span>
              </label>
            </div>

            {profileError && (
              <div className="p-3 bg-error-container/20 border border-error/30 text-error rounded-xl text-xs font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">error</span>
                {profileError}
              </div>
            )}

            {isSaved && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                {language === "es" ? "¡Ajustes de perfil y credenciales guardados correctamente!" : "Profile settings and credentials saved successfully!"}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant/20">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                {language === "es" ? "Cerrar" : "Close"}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer shadow-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[16px]">save</span>
                {isSaving
                  ? language === "es" ? "Guardando..." : "Saving..."
                  : language === "es" ? "Guardar Ajustes" : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
