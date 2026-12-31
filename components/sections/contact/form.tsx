"use client";

import { useCallback, useId, useRef, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { EASE } from "@/components/ui/motion/shared";
import Turnstile from "@/components/ui/forms/turnstile";
import Honeypot from "@/components/ui/forms/honeypot";
import FileInput from "@/components/ui/forms/file-input";
import { acceptAttribute, COMPANY_PROFILE_RULE, CV_RULE, uploadProblem } from "@/lib/forms/upload";
import { isValidPhone } from "@/lib/forms/phone";
import {
  submitInquiry,
  submitApplication,
  submitVendorRegistration,
  classifyInquiryResult,
  type ProjectType,
  type StartTimeline,
} from "@/lib/forms";
import { isFormSubmissionEnabled } from "@/lib/cms-endpoint";
import { useRouteSelection, type RouteId } from "./route-context";
import Rail from "./rail";
import type { ContactDetails, SocialItem } from "@/lib/contact-details";

type Strings = Record<string, string>;
type Files = { companyProfile: File | null; cv: File | null };

const NO_FILES: Files = { companyProfile: null, cv: null };
const UPLOAD_RULES = { companyProfile: COMPANY_PROFILE_RULE, cv: CV_RULE };
const isFileKey = (key: string): key is keyof Files => key in NO_FILES;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEXTAREA_MAX = 5000;

function toFormData(fields: Record<string, string | File | null | undefined>): FormData {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) if (value != null) body.append(key, value);
  return body;
}

const fieldMotion = (reduce: boolean) => ({
  // States must not depend on `reduce` (server renders reduce=false).
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: reduce ? { duration: 0 } : { duration: 0.4, ease: EASE },
  className: "overflow-hidden",
});

/** One labelled input row; error text animates in only when touched+invalid. */
function Field({
  label,
  error,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  error?: string;
  htmlFor: string;
  /** Shown under the control until an error replaces it; id is `${htmlFor}-hint`. */
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-2 block text-[13px] leading-5 text-slate-600"
      >
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${htmlFor}-hint`} className="mt-1.5 text-[12px] text-slate-500">
          {hint}
        </p>
      )}
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="mt-1.5 text-[12.5px] font-medium text-red-600"
            role="alert"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const inputBase =
  "w-full rounded-md border bg-white px-4 py-3 text-[14px] leading-5 text-slate-800 placeholder:text-[#90a4ae] outline-none transition-[border-color,box-shadow] duration-200 focus:border-brandblue-400 focus:shadow-[0_0_0_3px_rgba(11,180,255,.14)]";

function inputClass(invalid?: boolean) {
  return `${inputBase} ${
    invalid ? "border-red-400" : "border-[#e0e0e0] hover:border-slate-300"
  }`;
}

export default function Form({
  services = [],
  contact,
  socials = [],
}: {
  /** Contact details resolved on the server (CMS first, locale fallback). */
  contact: ContactDetails;
  /** CMS social profiles with localized labels; empty when the CMS has none. */
  socials?: SocialItem[];
  /**
   * Catalogue names for the service route's select, resolved on the server
   * (root-scope `Solutions.items`) and passed down — client-side cross-
   * namespace `t.raw` lookups don't resolve in the browser.
   */
  services: { title: string; /** API value when it differs from the label. */ value?: string }[];
}) {
  const t = useTranslations("ContactPage");
  const locale = useLocale();
  const reduce = !!useReducedMotion();
  const uid = useId();

  const { route } = useRouteSelection();
  // First entry of the localized list is Oman; preselected per the design.
  const defaultCountry = (t.raw("form.countries") as string[])[0] ?? "";
  const [values, setValues] = useState<Strings>({
    name: "",
    organisation: "",
    email: "",
    phone: "",
    country: defaultCountry,
    service: "",
    projectType: "",
    timeline: "",
    vendorCategory: "",
    message: "",
    role: "",
  });
  const [files, setFiles] = useState<Files>(NO_FILES);
  const [touched, setTouched] = useState<Strings>({});
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [serverFieldErrors, setServerFieldErrors] = useState<Record<string, string>>({});
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileFailed, setTurnstileFailed] = useState(false);
  const [turnstileReset, setTurnstileReset] = useState(0);
  // Protection is "required" only when a public site key is configured.
  const turnstileRequired = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
  // Synchronous guard: `submitting` state lags a render behind a fast double click.
  const inFlight = useRef(false);
  const cmsReady = isFormSubmissionEnabled();
  const submitBlocked = !cmsReady;

  const handleTurnstileToken = useCallback((tok: string) => {
    setTurnstileToken(tok);
    if (tok) setTurnstileFailed(false);
  }, []);
  const handleTurnstileFailure = useCallback(() => setTurnstileFailed(true), []);

  const formRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  const countries = t.raw("form.countries") as string[];
  const timelineOptions = t.raw("form.timelineOptions") as string[];
  const projectTypeOptions = t.raw("form.projectTypeOptions") as string[];
  const vendorOptions = t.raw("form.vendorCategoryOptions") as string[];
  // Index-aligned with the label arrays above — maps UI label -> API key.
  const timelineKeys = t.raw("form.timelineKeys") as string[];
  const projectTypeKeys = t.raw("form.projectTypeKeys") as string[];

  const set = (key: string, v: string) => {
    setValues((prev) => ({ ...prev, [key]: v }));
    retireServerError(key);
  };
  const setFile = (key: keyof Files, file: File | null) => {
    setFiles((prev) => ({ ...prev, [key]: file }));
    // A wrong file is explained at once, not on submit.
    blur(key);
    retireServerError(key);
  };
  /** Editing a field retires the server error attached to it. */
  const retireServerError = (key: string) =>
    setServerFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const rest = { ...prev };
      delete rest[key];
      return rest;
    });
  const blur = (key: string) => setTouched((prev) => ({ ...prev, [key]: "1" }));

  /** UI label -> fixed API key (handover: send the key, not the label). */
  const keyForLabel = (label: string, keys: string[], labels: string[]) =>
    keys[labels.indexOf(label)] ?? label;

  /** Our copy for a field the client or the server rejects; undefined when there is none. */
  const fieldCopy = (key: string): string | undefined => {
    const copyKey =
      key === "vendorCategory" ? "vendor" : key === "email" && route === "careers" ? "personalEmail" : key;
    return t.has(`form.errors.${copyKey}`) ? t(`form.errors.${copyKey}`) : undefined;
  };

  /** Field-level validation — only surfaces once a field is touched. */
  const clientErrorFor = (key: string, force = false): string | undefined => {
    if (!force && !touched[key]) return undefined;
    if (isFileKey(key)) {
      const file = files[key];
      if (!file) return key === "cv" ? t("form.errors.cv") : undefined;
      const problem = uploadProblem(file, UPLOAD_RULES[key]);
      return problem ? t(`form.errors.${key}${problem === "type" ? "Type" : "Size"}`) : undefined;
    }
    const v = values[key].trim();
    switch (key) {
      case "name":
        return v.length < 2 ? t("form.errors.name") : undefined;
      case "email":
        return EMAIL.test(v) ? undefined : fieldCopy("email");
      case "phone":
        // Required for a job application only.
        return isValidPhone(v) || (!v && route !== "careers") ? undefined : t("form.errors.phone");
      case "organisation":
        return v ? undefined : t("form.errors.organisation");
      case "country":
        return v ? undefined : t("form.errors.country");
      case "service":
        return v ? undefined : t("form.errors.service");
      case "projectType":
        return v ? undefined : t("form.errors.projectType");
      case "timeline":
        return v ? undefined : t("form.errors.timeline");
      case "vendorCategory":
        return v ? undefined : t("form.errors.vendor");
      case "message":
        // Optional for vendors and applicants.
        if (route === "careers" || route === "vendor") return undefined;
        return v.length < 10 ? t("form.errors.message") : undefined;
      default:
        return undefined;
    }
  };

  const errorFor = (key: string): string | undefined =>
    // Server-side validation errors take precedence (mapped by field).
    serverFieldErrors[key] ?? clientErrorFor(key);

  /** Fields checked on submit; optional ones pass when empty. */
  const checkedKeys: Record<RouteId, string[]> = {
    service: ["name", "email", "phone", "organisation", "country", "service", "message"],
    project: [
      "name",
      "email",
      "phone",
      "organisation",
      "country",
      "projectType",
      "timeline",
      "message",
    ],
    vendor: [
      "name",
      "email",
      "phone",
      "organisation",
      "country",
      "vendorCategory",
      "companyProfile",
    ],
    careers: ["name", "email", "phone", "cv"],
  };

  const submitLabel = {
    service: t("form.sendService"),
    project: t("form.sendProject"),
    vendor: t("form.sendVendor"),
    careers: t("form.sendCareers"),
  }[route];

  const sectionLabel = {
    service: t("form.sections.service"),
    project: t("form.sections.project"),
    vendor: t("form.sections.vendor"),
    careers: t("form.sections.careers"),
  }[route];

  /** One request per form: GraphQL, or REST multipart when a file travels with it. */
  const send = (website: string) => {
    if (route === "careers") {
      // The API stores an empty position as "General application".
      return submitApplication(
        toFormData({
          name: values.name,
          email: values.email,
          phone: values.phone.trim(),
          position: values.role.trim(),
          message: values.message,
          cv: files.cv,
          website,
          turnstileToken,
        }),
      );
    }
    const shared = {
      name: values.name,
      organisation: values.organisation,
      workEmail: values.email,
      phone: values.phone.trim() || undefined,
      country: values.country,
      message: values.message,
      website,
      turnstileToken,
    };
    if (route === "vendor") {
      const vendor = { ...shared, service: values.vendorCategory };
      return files.companyProfile
        ? submitVendorRegistration(toFormData({ ...vendor, companyProfile: files.companyProfile }))
        : submitInquiry({ action: "vendor_registration", ...vendor });
    }
    if (route === "service") {
      return submitInquiry({ action: "service_inquiry", ...shared, service: values.service });
    }
    return submitInquiry({
      action: "project_inquiry",
      ...shared,
      projectType: keyForLabel(values.projectType, projectTypeKeys, projectTypeOptions) as ProjectType,
      startTimeline: keyForLabel(values.timeline, timelineKeys, timelineOptions) as StartTimeline,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlight.current || submitBlocked) return;
    setTouched(Object.fromEntries(checkedKeys[route].map((k) => [k, "1"])));
    // Validate against current values now — `touched` state is not applied yet.
    if (checkedKeys[route].some((k) => clientErrorFor(k, true))) return;
    if (turnstileRequired && !turnstileToken) {
      setGeneralError(
        turnstileFailed ? t("form.turnstileUnavailable") : t("form.turnstileRequired"),
      );
      return;
    }
    const honeypot = String(
      new FormData(e.currentTarget as HTMLFormElement).get("website") ?? "",
    );

    inFlight.current = true;
    setSubmitting(true);
    setGeneralError(null);
    setServerFieldErrors({});

    try {
      const result = await send(honeypot);
      const state = classifyInquiryResult(result);
      // Tokens are single-use: always request a fresh one after an attempt.
      if (turnstileRequired) setTurnstileReset((n) => n + 1);
      if (state === "success") {
        setSent(true);
        requestAnimationFrame(() =>
          successRef.current?.scrollIntoView({
            behavior: reduce ? "auto" : "smooth",
            block: "nearest",
          }),
        );
      } else if (state === "field_errors") {
        // Map server errors onto our fields (field names match inputs).
        const mapped: Record<string, string> = {};
        let unmapped = false;
        let tokenRejected = false;
        for (const errItem of result.validationErrors) {
          if (/^turnstile/i.test(errItem.field)) {
            tokenRejected = true;
            continue;
          }
          const uiKey =
            errItem.field === "workEmail"
              ? "email"
              : errItem.field === "startTimeline"
                ? "timeline"
                : errItem.field === "service" && route === "vendor"
                  ? "vendorCategory"
                  : errItem.field;
          // Server messages are English-only — show our own copy (handover §3).
          // Fields without translated copy (e.g. honeypot/token) fall back to
          // the general error rather than rendering a missing-key string.
          const copy = checkedKeys[route].includes(uiKey) ? fieldCopy(uiKey) : undefined;
          if (copy) {
            mapped[uiKey] = copy;
          } else {
            unmapped = true;
          }
        }
        setServerFieldErrors(mapped);
        setTouched(Object.fromEntries(Object.keys(mapped).map((k) => [k, "1"])));
        if (tokenRejected) setGeneralError(t("form.turnstileRequired"));
        else if (unmapped) setGeneralError(t("form.submitError"));
      } else {
        // Rate limit / server error — show the general message.
        setGeneralError(t("form.submitError"));
      }
    } catch {
      if (turnstileRequired) setTurnstileReset((n) => n + 1);
      setGeneralError(t("form.submitError"));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const reset = () => {
    setValues({
      name: "",
      organisation: "",
      email: "",
      phone: "",
      country: defaultCountry,
      service: "",
      projectType: "",
      timeline: "",
      vendorCategory: "",
      message: "",
      role: "",
    });
    setFiles(NO_FILES);
    setTouched({});
    setSent(false);
    setGeneralError(null);
    setServerFieldErrors({});
    formRef.current?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
  };

  const err = (k: string) => errorFor(k) !== undefined;

  return (
    <section className="scroll-mt-20 bg-slate-25 pt-10 pb-24" id="enquiry">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-11">
          {/* min-w-0: a long file name truncates instead of widening the column. */}
          <div className="min-w-0">
            {/* Section label mirrors the mono eyebrow from the Figma */}
            <div aria-hidden className="sr-only">
              {sectionLabel}
            </div>
            <p className="sr-only">{sectionLabel}</p>

            <div ref={formRef} className="relative">
              <AnimatePresence mode="wait" initial={false}>
                {sent ? (
                  <motion.div
                    key="success"
                    ref={successRef}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -16 }}
                    transition={{ duration: 0.5, ease: EASE }}
                    className="rounded-2xl bg-white p-10 shadow-[0_1px_2px_rgba(15,40,60,.04),0_18px_44px_-24px_rgba(15,40,60,.18)]"
                  >
                    {/* Drawn check mark — the Figma's green circle, animated */}
                    <motion.span
                      className="mb-6 flex size-12 items-center justify-center rounded-full bg-emerald-50"
                      initial={{ scale: reduce ? 1 : 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.45, ease: EASE }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="size-6 text-emerald-600"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <motion.path
                          d="M4.5 12.5l5 5L19.5 7"
                          initial={{ pathLength: reduce ? 1 : 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{
                            duration: reduce ? 0 : 0.5,
                            delay: reduce ? 0 : 0.2,
                            ease: EASE,
                          }}
                        />
                      </svg>
                    </motion.span>
                    <h3 className="heading-lg-semibold text-slate-900">
                      {t(`success.title.${route}`)}
                    </h3>
                    <p className="body-lg-regular mt-3 max-w-[64ch] text-slate-600">
                      {t(`success.description.${route}`, { email: values.email })}
                    </p>
                    <button
                      type="button"
                      onClick={reset}
                      className="group mt-7 inline-flex items-center gap-2 font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-brandblue-600"
                    >
                      {t("success.again")}
                      <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="form"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -16 }}
                    transition={{ duration: 0.5, ease: EASE }}
                  >
                    <form
                      onSubmit={handleSubmit}
                      noValidate
                      className="rounded-2xl border border-[#eee] bg-white p-6 lg:pt-9"
                    >
                      {/* Honeypot — every form ships it (Phase 3 handover). */}
                      <Honeypot />

                      {/* ---- Shared: your details ---- */}
                      <p className="mb-4 text-[12px] leading-4 text-slate-400">
                        {t("form.yourDetails")}
                      </p>
                      <div className="grid gap-4 md:grid-cols-2 md:[&>*:last-child:nth-child(odd)]:col-span-2">
                        <Field
                          label={t("form.name")}
                          error={errorFor("name")}
                          htmlFor={`${uid}-name`}
                        >
                          <input
                            id={`${uid}-name`}
                            className={inputClass(err("name"))}
                            placeholder={t("form.namePlaceholder")}
                            value={values.name}
                            onChange={(e) => set("name", e.target.value)}
                            onBlur={() => blur("name")}
                            autoComplete="name"
                          />
                        </Field>
                        {route !== "careers" && (
                          <Field
                            label={t("form.organisation")}
                            error={errorFor("organisation")}
                            htmlFor={`${uid}-org`}
                          >
                            <input
                              id={`${uid}-org`}
                              className={inputClass(err("organisation"))}
                              placeholder={t("form.organisationPlaceholder")}
                              value={values.organisation}
                              onChange={(e) =>
                                set("organisation", e.target.value)
                              }
                              onBlur={() => blur("organisation")}
                              autoComplete="organization"
                            />
                          </Field>
                        )}
                        <Field
                          label={t(route === "careers" ? "form.email" : "form.workEmail")}
                          error={errorFor("email")}
                          htmlFor={`${uid}-email`}
                        >
                          <input
                            id={`${uid}-email`}
                            type="email"
                            dir="ltr"
                            className={inputClass(err("email"))}
                            placeholder={t(route === "careers" ? "form.personalEmailPlaceholder" : "form.emailPlaceholder")}
                            value={values.email}
                            onChange={(e) => set("email", e.target.value)}
                            onBlur={() => blur("email")}
                            autoComplete="email"
                          />
                        </Field>
                        <Field
                          label={t(route === "careers" ? "form.phone" : "form.phoneOptional")}
                          error={errorFor("phone")}
                          htmlFor={`${uid}-phone`}
                        >
                          <input
                            id={`${uid}-phone`}
                            type="tel"
                            dir="ltr"
                            className={`${inputClass(err("phone"))} rtl:text-right`}
                            placeholder={t("form.phonePlaceholder")}
                            value={values.phone}
                            maxLength={30}
                            onChange={(e) => set("phone", e.target.value)}
                            onBlur={() => blur("phone")}
                            autoComplete="tel"
                          />
                        </Field>
                        {route !== "careers" && (
                          <Field
                            label={t("form.country")}
                            error={errorFor("country")}
                            htmlFor={`${uid}-country`}
                          >
                            <div className="relative">
                              <select
                                id={`${uid}-country`}
                                className={`${inputClass(err("country"))} appearance-none pe-10 ${values.country ? "" : "text-slate-400"}`}
                                value={values.country}
                                onChange={(e) => set("country", e.target.value)}
                                onBlur={() => blur("country")}
                              >
                                <option value="" disabled>
                                  {t("form.countryPlaceholder")}
                                </option>
                                {countries.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                            </div>
                          </Field>
                        )}
                      </div>

                      {/* ---- Route-specific block ---- */}
                      <AnimatePresence initial={false} mode="wait">
                        <motion.div key={route} {...fieldMotion(reduce)}>
                          <div className="mt-6 border-t border-[#eee] pt-6">
                            {route === "service" && (
                              <div className="space-y-5">
                                <p className="text-[12px] leading-4 text-slate-400">
                                  {t("form.aboutEngagement")}
                                </p>
                                <Field
                                  label={t("form.service")}
                                  error={errorFor("service")}
                                  htmlFor={`${uid}-service`}
                                >
                                  <div className="relative">
                                    <select
                                      id={`${uid}-service`}
                                      className={`${inputClass(err("service"))} appearance-none pe-10 ${values.service ? "" : "text-slate-400"}`}
                                      value={values.service}
                                      onChange={(e) =>
                                        set("service", e.target.value)
                                      }
                                      onBlur={() => blur("service")}
                                    >
                                      <option value="" disabled>
                                        {t("form.servicePlaceholder")}
                                      </option>
                                      {services?.map((s) => (
                                        <option key={s.title} value={s.value ?? s.title}>
                                          {s.title}
                                        </option>
                                      ))}
                                    </select>
                                    <ChevronDown className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                                  </div>
                                </Field>
                                <Field
                                  label={t("form.fix")}
                                  error={errorFor("message")}
                                  htmlFor={`${uid}-msg`}
                                >
                                  <textarea
                                    id={`${uid}-msg`}
                                    rows={4}
                                    className={`${inputClass(err("message"))} resize-none`}
                                    placeholder={t("form.fixPlaceholder")}
                                    value={values.message}
                                    onChange={(e) =>
                                      set("message", e.target.value)
                                    }
                                    onBlur={() => blur("message")}
                                  />
                                </Field>
                              </div>
                            )}

                            {route === "project" && (
                              <div className="space-y-5">
                                <p className="text-[12px] leading-4 text-slate-400">
                                  {t("form.yourProject")}
                                </p>
                                <Field
                                  label={t("form.projectType")}
                                  error={errorFor("projectType")}
                                  htmlFor={`${uid}-ptype`}
                                >
                                  <div className="relative">
                                    <select
                                      id={`${uid}-ptype`}
                                      className={`${inputClass(err("projectType"))} appearance-none pe-10 ${values.projectType ? "" : "text-slate-400"}`}
                                      value={values.projectType}
                                      onChange={(e) =>
                                        set("projectType", e.target.value)
                                      }
                                      onBlur={() => blur("projectType")}
                                    >
                                      <option value="" disabled>
                                        {t("form.projectTypePlaceholder")}
                                      </option>
                                      {projectTypeOptions.map((o) => (
                                        <option key={o} value={o}>
                                          {o}
                                        </option>
                                      ))}
                                    </select>
                                    <ChevronDown className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                                  </div>
                                </Field>
                                <div>
                                  <span className="mb-2.5 block text-[13.5px] font-medium text-slate-700">
                                    {t("form.timeline")}
                                  </span>
                                  <div className="flex flex-wrap gap-2.5">
                                    {timelineOptions.map((o) => {
                                      const active = values.timeline === o;
                                      return (
                                        <button
                                          key={o}
                                          type="button"
                                          onClick={() => {
                                            set("timeline", o);
                                            blur("timeline");
                                          }}
                                          aria-pressed={active}
                                          className={`rounded-full border px-4.5 py-2.5 text-[13.5px] transition-[background,border-color,color,box-shadow] duration-200 ${
                                            active
                                              ? "border-brandblue-500 bg-brandblue-50 text-brandblue-700 shadow-[0_0_0_3px_rgba(11,180,255,.1)]"
                                              : "border-slate-200 bg-white text-slate-600 hover:border-brandblue-300 hover:text-brandblue-600"
                                          }`}
                                        >
                                          {o}
                                        </button>
                                      );
                                    })}
                                  </div>
                                  <AnimatePresence initial={false}>
                                    {errorFor("timeline") && (
                                      <motion.p
                                        className="mt-1.5 text-[12.5px] font-medium text-red-600"
                                        initial={{ opacity: 0, y: -4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -4 }}
                                        role="alert"
                                      >
                                        {t("form.errors.timeline")}
                                      </motion.p>
                                    )}
                                  </AnimatePresence>
                                </div>
                                <Field
                                  label={t("form.build")}
                                  error={errorFor("message")}
                                  htmlFor={`${uid}-msg`}
                                >
                                  <textarea
                                    id={`${uid}-msg`}
                                    rows={4}
                                    className={`${inputClass(err("message"))} resize-none`}
                                    placeholder={t("form.messagePlaceholder")}
                                    value={values.message}
                                    onChange={(e) =>
                                      set("message", e.target.value)
                                    }
                                    onBlur={() => blur("message")}
                                  />
                                </Field>
                              </div>
                            )}

                            {route === "vendor" && (
                              <div className="space-y-5">
                                <p className="text-[12px] leading-4 text-slate-400">
                                  {t("form.aboutEngagement")}
                                </p>
                                <Field
                                  label={t("form.vendorCategory")}
                                  error={errorFor("vendorCategory")}
                                  htmlFor={`${uid}-vcat`}
                                >
                                  <div className="relative">
                                    <select
                                      id={`${uid}-vcat`}
                                      className={`${inputClass(err("vendorCategory"))} appearance-none pe-10 ${values.vendorCategory ? "" : "text-slate-400"}`}
                                      value={values.vendorCategory}
                                      onChange={(e) =>
                                        set("vendorCategory", e.target.value)
                                      }
                                      onBlur={() => blur("vendorCategory")}
                                    >
                                      <option value="" disabled>
                                        {t("form.vendorCategoryPlaceholder")}
                                      </option>
                                      {vendorOptions.map((o) => (
                                        <option key={o} value={o}>
                                          {o}
                                        </option>
                                      ))}
                                    </select>
                                    <ChevronDown className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                                  </div>
                                </Field>
                                <Field
                                  label={t("form.companyProfile")}
                                  error={errorFor("companyProfile")}
                                  hint={t("form.companyProfileHint")}
                                  htmlFor={`${uid}-profile`}
                                >
                                  <FileInput
                                    id={`${uid}-profile`}
                                    name="companyProfile"
                                    accept={acceptAttribute(COMPANY_PROFILE_RULE)}
                                    file={files.companyProfile}
                                    onChange={(f) => setFile("companyProfile", f)}
                                    invalid={err("companyProfile")}
                                    describedBy={`${uid}-profile-hint`}
                                    chooseLabel={t("form.chooseFile")}
                                    removeLabel={t("form.removeFile")}
                                  />
                                </Field>
                                <Field
                                  label={t("form.messageOptional")}
                                  htmlFor={`${uid}-msg`}
                                >
                                  <textarea
                                    id={`${uid}-msg`}
                                    rows={4}
                                    maxLength={TEXTAREA_MAX}
                                    className={`${inputClass(false)} resize-none`}
                                    placeholder={t(
                                      "form.messageOptionalPlaceholder",
                                    )}
                                    value={values.message}
                                    onChange={(e) =>
                                      set("message", e.target.value)
                                    }
                                    onBlur={() => blur("message")}
                                  />
                                </Field>
                              </div>
                            )}

                            {route === "careers" && (
                              <div className="space-y-5">
                                {/* This form needs a CV, so media enquiries go to the verified contact address. */}
                                <p className="rounded-lg bg-brandblue-50 px-4 py-3 text-[13px] leading-5 text-slate-700">
                                  {t.rich("routes.routeD.media", {
                                    address: contact.email,
                                    email: (chunks) => (
                                      <a dir="ltr" href={`mailto:${contact.email}`} className="font-medium text-brandblue-700 underline underline-offset-2">
                                        {chunks}
                                      </a>
                                    ),
                                  })}
                                </p>
                                <p className="text-[12px] leading-4 text-slate-400">
                                  {t("form.aboutEngagement")}
                                </p>
                                <Field
                                  label={t("form.roleInterest")}
                                  htmlFor={`${uid}-role`}
                                >
                                  <input
                                    id={`${uid}-role`}
                                    className={inputClass(false)}
                                    maxLength={200}
                                    placeholder={t("form.rolePlaceholder")}
                                    value={values.role}
                                    onChange={(e) =>
                                      set("role", e.target.value)
                                    }
                                  />
                                </Field>
                                <Field
                                  label={t("form.cv")}
                                  error={errorFor("cv")}
                                  hint={t("form.cvHint")}
                                  htmlFor={`${uid}-cv`}
                                >
                                  <FileInput
                                    id={`${uid}-cv`}
                                    name="cv"
                                    accept={acceptAttribute(CV_RULE)}
                                    file={files.cv}
                                    onChange={(f) => setFile("cv", f)}
                                    invalid={err("cv")}
                                    describedBy={`${uid}-cv-hint`}
                                    required
                                    chooseLabel={t("form.chooseFile")}
                                    removeLabel={t("form.removeFile")}
                                  />
                                </Field>
                                <Field
                                  label={t("form.messageOptional")}
                                  htmlFor={`${uid}-msg`}
                                >
                                  <textarea
                                    id={`${uid}-msg`}
                                    rows={4}
                                    maxLength={TEXTAREA_MAX}
                                    className={`${inputBase} border-[#e0e0e0] hover:border-slate-300 resize-none`}
                                    placeholder={t(
                                      "form.messageOptionalPlaceholder",
                                    )}
                                    value={values.message}
                                    onChange={(e) =>
                                      set("message", e.target.value)
                                    }
                                  />
                                </Field>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      </AnimatePresence>

                      {/* ---- Submission feedback ---- */}
                      {generalError && (
                        <p
                          role="alert"
                          className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700"
                        >
                          {generalError}
                        </p>
                      )}

                      {submitBlocked && (
                        <p
                          role="status"
                          className="mt-6 rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-[13px] font-medium text-slate-700"
                        >
                          {t("form.unavailable")}
                        </p>
                      )}

                      {/* Turnstile — inert until the backend sets the key. */}
                      <Turnstile
                        onToken={handleTurnstileToken}
                        onFailure={handleTurnstileFailure}
                        resetKey={turnstileReset}
                        language={locale}
                        className="mt-6"
                      />

                      {/* ---- Legal ---- An approved consent statement goes in this block, next to the link. */}
                      <div className="mt-6 text-[13px] leading-5 text-slate-600">
                        {/* New tab: leaving the page would discard what the visitor typed. */}
                        <Link
                          href="/privacy-policy"
                          target="_blank"
                          rel="noopener"
                          className="font-medium text-brandblue-700 underline underline-offset-2"
                        >
                          {t("form.privacyPolicy")}
                        </Link>
                      </div>

                      {/* ---- Actions ---- */}
                      <div className="mt-4 flex flex-wrap items-center gap-3.5">
                        <button
                          type="submit"
                          disabled={submitting || submitBlocked}
                          className="group inline-flex h-11 items-center gap-2 rounded-lg bg-brandblue-500 px-4 text-[14px] font-medium text-black shadow-[0_8px_24px_-12px_rgba(11,180,255,.9)] transition-[background,box-shadow,transform] duration-300 [transition-timing-function:cubic-bezier(.16,1,.3,1)] hover:bg-brandblue-400 hover:shadow-[0_16px_34px_-14px_rgba(11,180,255,1)] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {submitting ? t("form.submitting") : submitLabel}
                          <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                        </button>
                        <a
                          href={`mailto:${contact.email}`}
                          className="inline-flex h-11 items-center rounded-lg border border-[#cfd8dc] px-4 text-[14px] font-medium text-slate-600 transition-[border-color,background] duration-300 hover:border-slate-400 hover:bg-slate-50"
                        >
                          {t("form.bookCall")}
                        </a>
                      </div>
                      <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-brandblue-50 px-3.5 py-2 text-[12px] leading-4 font-medium text-brandblue-700">
                        <span className="relative flex size-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brandblue-400 opacity-60" />
                          <span className="relative inline-flex size-2 rounded-full bg-brandblue-500" />
                        </span>
                        {t("form.respondNote")}
                      </p>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <Rail contact={contact} socials={socials} />
        </div>
      </div>
    </section>
  );
}
