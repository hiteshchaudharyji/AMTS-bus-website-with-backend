import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useTheme } from "../../context/ThemeContext";
import { useAppData } from "../../context/AppDataContext";
import { useAuth } from "../../context/AuthContext";
import { Link } from "react-router-dom";
import { addMonthsLocalIso, getLocalTodayIso } from "../../utils/dateUtils";
import {
  FaFileArrowUp,
  FaCircleCheck,
  FaClock,
  FaShieldHalved,
  FaFilePdf,
} from "react-icons/fa6";

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const passOptions = {
  monthly: { label: "Monthly Commuter", amount: "₹600", validity: "1 Month", months: 1 },
  quarterly: { label: "Quarterly Pass", amount: "₹1500", validity: "3 Months", months: 3 },
  yearly: { label: "Yearly All-Zone", amount: "₹5000", validity: "12 Months", months: 12 },
  student: { label: "Student Concession", amount: "₹400", validity: "Monthly", months: 1 },
  senior: { label: "Senior Citizen", amount: "Free", validity: "Lifetime", months: null },
  divyang: { label: "Divyang / Manpasand", amount: "₹300", validity: "Monthly", months: 1 },
};

function computeExpiryDate(passKey) {
  const opt = passOptions[passKey];
  if (!opt || opt.months === null) return "Lifetime";
  return addMonthsLocalIso(opt.months);
}

export default function ApplyPage() {
  const theme = useTheme();
  const { addPass } = useAppData();
  const { user } = useAuth();

  const buildInitialFields = (activeUser) => ({
    name: activeUser?.name || "",
    email: activeUser?.email || "",
    phone: activeUser?.phone || "",
    address: "",
    dob: "",
    zone: "All Zones",
  });

  const [fields, setFields] = useState(() => buildInitialFields(user));

  useEffect(() => {
    if (!user) return;
    setFields((f) => ({
      ...f,
      name: f.name || user.name || "",
      email: f.email || user.email || "",
      phone: f.phone || user.phone || "",
    }));
  }, [user]);

  const [passType, setPassType] = useState("monthly");
  const [docType, setDocType] = useState("Aadhar Card Proof");
  const [docName, setDocName] = useState("");
  const [docPreview, setDocPreview] = useState(null);
  const [isPdf, setIsPdf] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submittedPass, setSubmittedPass] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const setField = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validType = file.type.startsWith("image/") || file.type === "application/pdf";
    if (!validType) {
      setErrorMsg("Please upload an image file (JPG, PNG, WebP) or a PDF document.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg("Document file must be 2 MB or smaller.");
      e.target.value = "";
      return;
    }

    setErrorMsg("");
    setDocName(file.name);
    setIsPdf(file.type === "application/pdf");

    const reader = new FileReader();
    reader.onloadend = () => {
      setDocPreview(typeof reader.result === "string" ? reader.result : null);
    };
    reader.onerror = () => {
      setErrorMsg("Could not read the selected file. Please try another document.");
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = fields.name.trim();
    const cleanEmail = fields.email.trim();
    const cleanPhone = fields.phone.trim();

    if (!cleanName || !cleanEmail || !cleanPhone) {
      setErrorMsg("Please fill in all required personal details (Name, Email, Phone).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (!/^[+\d\s()-]{7,18}$/.test(cleanPhone)) {
      setErrorMsg("Please enter a valid phone number.");
      return;
    }
    if (!docPreview || !docName) {
      setErrorMsg("Please upload a verification document (image or PDF, max 2 MB).");
      return;
    }

    setErrorMsg("");
    setSubmitting(true);

    const selectedPassOpt = passOptions[passType];
    const passPayload = {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      address: fields.address.trim() || "Ahmedabad, Gujarat",
      dob: fields.dob || "",
      type: selectedPassOpt.label,
      zone: fields.zone,
      expiry: computeExpiryDate(passType),
      balance: selectedPassOpt.amount === "Free" ? "₹0" : selectedPassOpt.amount,
      documentType: docType,
      documentName: docName,
      documentUrl: docPreview,
    };

    try {
      const created = await addPass(passPayload);
      setSubmittedPass(created);
    } catch (err) {
      setErrorMsg(err.message || "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedPass(null);
    setFields(buildInitialFields(user));
    setDocName("");
    setDocPreview(null);
    setIsPdf(false);
    setErrorMsg("");
  };

  return (
    <section
      style={{
        minHeight: "100vh",
        background: theme.bg,
        color: theme.text,
      }}
      className="px-4 sm:px-6 py-12 md:py-16"
    >
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold mb-3"
            style={{ background: theme.redSoft, color: theme.red }}
          >
            <FaShieldHalved aria-hidden="true" /> Official Document Verification System
          </div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight mb-3">
            Apply for AMTS Smart Pass
          </h1>
          <p className="text-sm md:text-base max-w-lg mx-auto" style={{ color: theme.textMuted }}>
            Submit your details and supporting ID proof. An officer will review your document and issue your digital pass.
          </p>
        </div>

        {submittedPass ? (
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{
              background: theme.bg2,
              border: `1px solid ${theme.border}`,
              boxShadow: theme.shadowLg,
            }}
            className="p-8 rounded-3xl text-center space-y-6"
          >
            <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl bg-amber-500/15 text-amber-500">
              <FaClock aria-hidden="true" />
            </div>

            <div>
              <div className="inline-block px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-amber-500/15 text-amber-500 mb-2">
                Status: {submittedPass.status}
              </div>
              <h2 className="text-2xl font-bold">Application Submitted</h2>
              <p className="text-xs mt-1" style={{ color: theme.textMuted }}>
                Reference Application ID:
              </p>
              <div className="text-xl font-mono font-extrabold mt-1" style={{ color: theme.red }}>
                {submittedPass.id}
              </div>
            </div>

            <div
              style={{ background: theme.bg3, borderColor: theme.borderLight }}
              className="p-5 rounded-2xl text-left space-y-2 text-xs border"
            >
              <div className="flex justify-between border-b pb-2" style={{ borderColor: theme.borderLight }}>
                <span style={{ color: theme.textMuted }}>Applicant Name:</span>
                <span className="font-bold">{submittedPass.name}</span>
              </div>
              <div className="flex justify-between border-b pb-2" style={{ borderColor: theme.borderLight }}>
                <span style={{ color: theme.textMuted }}>Pass Category:</span>
                <span className="font-bold">{submittedPass.type}</span>
              </div>
              <div className="flex justify-between border-b pb-2" style={{ borderColor: theme.borderLight }}>
                <span style={{ color: theme.textMuted }}>Validity Until:</span>
                <span className="font-bold">{submittedPass.expiry}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: theme.textMuted }}>Verification Proof:</span>
                <span className="font-bold text-sky-500">{submittedPass.documentType}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to="/pass-status"
                style={{ background: theme.red, color: "#ffffff" }}
                className="flex-1 py-3.5 rounded-xl font-bold text-xs text-center shadow-lg hover:opacity-90 transition"
              >
                Track Pass Verification
              </Link>
              <button
                type="button"
                onClick={handleReset}
                style={{ background: theme.bg3, color: theme.text, borderColor: theme.borderLight }}
                className="flex-1 py-3.5 rounded-xl font-bold text-xs text-center border hover:border-red-500 transition cursor-pointer"
              >
                Apply Another Pass
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleSubmit}
            style={{
              background: theme.bg2,
              border: `1px solid ${theme.border}`,
              boxShadow: theme.shadowLg,
            }}
            className="p-6 md:p-8 rounded-3xl space-y-6"
          >
            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-xl text-xs font-semibold bg-red-500/10 border border-red-500/30 text-red-500"
              >
                {errorMsg}
              </div>
            )}

            <fieldset className="space-y-3">
              <legend className="text-xs font-extrabold uppercase tracking-wider text-sky-500">
                1. Select Pass Category &amp; Fare Plan
              </legend>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Object.entries(passOptions).map(([key, opt]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={passType === key}
                    onClick={() => setPassType(key)}
                    style={{
                      background: passType === key ? theme.redSoft : theme.bg3,
                      borderColor: passType === key ? theme.red : theme.borderLight,
                      color: theme.text,
                    }}
                    className="p-3.5 rounded-2xl border text-left cursor-pointer transition hover:scale-[1.01]"
                  >
                    <div className="font-bold text-xs">{opt.label}</div>
                    <div className="text-[11px] font-extrabold text-emerald-500 mt-1">
                      {opt.amount} · {opt.validity}
                    </div>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="space-y-4">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-sky-500">
                2. Applicant Personal Details
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="apply-name" className="text-xs font-semibold block mb-1">
                    Full Name *
                  </label>
                  <input
                    id="apply-name"
                    type="text"
                    required
                    value={fields.name}
                    onChange={setField("name")}
                    placeholder="Enter full name"
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-3 rounded-xl border text-xs outline-none focus:border-red-500 transition"
                  />
                </div>

                <div>
                  <label htmlFor="apply-email" className="text-xs font-semibold block mb-1">
                    Email Address *
                  </label>
                  <input
                    id="apply-email"
                    type="email"
                    required
                    value={fields.email}
                    onChange={setField("email")}
                    placeholder="name@example.com"
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-3 rounded-xl border text-xs outline-none focus:border-red-500 transition"
                  />
                </div>

                <div>
                  <label htmlFor="apply-phone" className="text-xs font-semibold block mb-1">
                    Phone Number *
                  </label>
                  <input
                    id="apply-phone"
                    type="tel"
                    required
                    value={fields.phone}
                    onChange={setField("phone")}
                    placeholder="+91 9876543210"
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-3 rounded-xl border text-xs outline-none focus:border-red-500 transition"
                  />
                </div>

                <div>
                  <label htmlFor="apply-dob" className="text-xs font-semibold block mb-1">
                    Date of Birth
                  </label>
                  <input
                    id="apply-dob"
                    type="date"
                    value={fields.dob}
                    max={getLocalTodayIso()}
                    onChange={setField("dob")}
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-3 rounded-xl border text-xs outline-none focus:border-red-500 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="apply-zone" className="text-xs font-semibold block mb-1">
                    Zone Coverage
                  </label>
                  <select
                    id="apply-zone"
                    value={fields.zone}
                    onChange={setField("zone")}
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-3 rounded-xl border text-xs outline-none cursor-pointer"
                  >
                    <option value="All Zones">All Zones</option>
                    <option value="Central Zone">Central Zone</option>
                    <option value="West Zone">West Zone</option>
                    <option value="East Zone">East Zone</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="apply-address" className="text-xs font-semibold block mb-1">
                    Residential Address
                  </label>
                  <input
                    id="apply-address"
                    type="text"
                    value={fields.address}
                    onChange={setField("address")}
                    placeholder="Street Address, City, PIN"
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-3 rounded-xl border text-xs outline-none focus:border-red-500 transition"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-sky-500">
                3. Verification Document Upload
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="apply-doc-type" className="text-xs font-semibold block mb-1">
                    Document Type *
                  </label>
                  <select
                    id="apply-doc-type"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                    className="w-full p-3 rounded-xl border text-xs outline-none cursor-pointer"
                  >
                    <option value="Aadhar Card Proof">Aadhar Card Proof</option>
                    <option value="College / School ID Card">College / School ID Card</option>
                    <option value="Senior Citizen Identity Proof">Senior Citizen Identity Proof</option>
                    <option value="Divyangjan Identity Card">Divyangjan Identity Card</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="apply-doc-file" className="text-xs font-semibold block mb-1">
                    Upload Image / PDF (max 2 MB) *
                  </label>
                  <label
                    htmlFor="apply-doc-file"
                    style={{ background: theme.bg3, borderColor: theme.borderLight }}
                    className="flex items-center gap-2 p-3 rounded-xl border cursor-pointer hover:border-sky-500 transition"
                  >
                    <FaFileArrowUp className="text-sky-500 text-base flex-shrink-0" aria-hidden="true" />
                    <span
                      className="text-xs truncate flex-1"
                      style={{ color: docName ? theme.text : theme.textMuted }}
                    >
                      {docName || "Choose image or PDF file..."}
                    </span>
                    <input
                      id="apply-doc-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {docPreview && (
                <div
                  style={{ background: theme.bg3, borderColor: theme.borderLight }}
                  className="p-3 rounded-2xl border flex items-center gap-4"
                >
                  {isPdf ? (
                    <div className="w-14 h-14 rounded-xl bg-red-500/15 text-red-500 flex items-center justify-center flex-shrink-0">
                      <FaFilePdf size={24} aria-hidden="true" />
                    </div>
                  ) : (
                    <img
                      src={docPreview}
                      alt={`Preview of ${docName}`}
                      className="w-14 h-14 object-cover rounded-xl border border-white/20 flex-shrink-0"
                    />
                  )}
                  <div className="text-xs min-w-0">
                    <div className="font-bold text-emerald-500 flex items-center gap-1">
                      <FaCircleCheck aria-hidden="true" /> Document Ready for Inspection
                    </div>
                    <div className="text-[11px] truncate" style={{ color: theme.textMuted }}>
                      {docName} ({docType})
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{ background: theme.red, color: "#ffffff" }}
              className="w-full py-4 rounded-2xl font-black text-sm shadow-xl hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
            >
              {submitting
                ? "Submitting Application..."
                : "Submit Pass Application for Verification"}
            </button>
          </motion.form>
        )}
      </div>
    </section>
  );
}
