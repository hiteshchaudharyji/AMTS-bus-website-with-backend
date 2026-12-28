import { useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAppData } from "../../context/AppDataContext";
import { useTheme } from "../../context/ThemeContext";
import { apiService } from "../../api/apiService";
import { formatLocalDate, getLocalTodayIso } from "../../utils/dateUtils";
import { FaBus, FaCheck, FaPrint, FaPlus, FaTrash, FaArrowLeft } from "react-icons/fa6";

function getDurationMinutes(duration) {
  if (!duration || !duration.includes(" - ")) return null;
  const [startStr, endStr] = duration.split(" - ");
  const [sh, sm] = startStr.split(":").map(Number);
  const [eh, em] = endStr.split(":").map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return null;
  let mins = eh * 60 + em - (sh * 60 + sm);
  if (mins < 0) mins += 1440; // handle overnight routes
  return mins;
}

function deterministicPattern(seed) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const cells = [];
  for (let i = 0; i < 25; i += 1) {
    hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
    cells.push((hash & 1) === 1);
  }
  return cells;
}

function computeAmtsSlabFare(distanceKm) {
  const d = Number(distanceKm) || 0;
  if (d <= 3) return 5;
  if (d <= 6) return 10;
  if (d <= 10) return 15;
  if (d <= 15) return 20;
  if (d <= 22) return 25;
  return 30;
}

function computePassengerFare(route, seatType, ageValue) {
  const routeFare = Number(route?.fare);
  let base = routeFare > 0 ? routeFare : computeAmtsSlabFare(route?.distance);
  if (seatType === "Window") base += 5;
  const age = Number.parseInt(ageValue, 10);
  if (!Number.isNaN(age)) {
    if (age <= 12) base *= 0.5;
    else if (age >= 60) base *= 0.7;
  }
  return base;
}

export default function TicketBooking() {
  const { routes, routesLoading, routesError, refreshRoutes, setRouteSeats } = useAppData();
  const theme = useTheme();
  const location = useLocation();

  const nextPaxIdRef = useRef(2);
  const [fromSearch, setFromSearch] = useState("");
  const [toSearch, setToSearch] = useState("");
  const [selectedRouteId, setSelectedRouteId] = useState(() =>
    location.state?.routeId != null ? String(location.state.routeId) : ""
  );
  const [travelDate, setTravelDate] = useState("");
  const [step, setStep] = useState(1);
  const [passengers, setPassengers] = useState([{ id: 1, name: "", age: "", seatType: "Regular" }]);
  const [booked, setBooked] = useState(false);
  const [bookedTicket, setBookedTicket] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [bookingId, setBookingId] = useState("");
  const [formError, setFormError] = useState("");

  const todayStr = getLocalTodayIso();

  const selectedRoute = useMemo(
    () => (selectedRouteId ? routes.find((r) => String(r.id) === String(selectedRouteId)) || null : null),
    [routes, selectedRouteId]
  );

  const filteredRoutes = useMemo(() => {
    const qFrom = fromSearch.trim().toLowerCase();
    const qTo = toSearch.trim().toLowerCase();
    if (!qFrom && !qTo) return routes;

    return routes.filter((r) => {
      const stops =
        Array.isArray(r.stations) && r.stations.length >= 2
          ? r.stations.map((s) => (s.name || "").toLowerCase())
          : [(r.from || "").toLowerCase(), (r.to || "").toLowerCase()];

      if (qFrom && qTo) {
        const fromIdx = stops.findIndex((name) => name.includes(qFrom));
        if (fromIdx === -1) return false;
        return stops.findIndex((name, idx) => idx > fromIdx && name.includes(qTo)) !== -1;
      }
      if (qFrom) return stops.some((name) => name.includes(qFrom));
      return stops.some((name) => name.includes(qTo));
    });
  }, [routes, fromSearch, toSearch]);

  const fare = useMemo(() => {
    if (!selectedRoute) return 0;
    return passengers.reduce(
      (total, p) => total + computePassengerFare(selectedRoute, p.seatType, p.age),
      0
    );
  }, [selectedRoute, passengers]);

  const ticketPattern = useMemo(() => deterministicPattern(bookingId || "AMTS"), [bookingId]);
  const tripMinutes = getDurationMinutes(selectedRoute?.duration);

  const updatePassenger = (index, field, value) => {
    setPassengers((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  };

  const removePassenger = (index) => {
    setPassengers((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const goToReview = () => {
    for (let i = 0; i < passengers.length; i += 1) {
      const p = passengers[i];
      const age = Number.parseInt(p.age, 10);
      if (!p.name.trim()) {
        setFormError(`Please enter a name for Passenger ${i + 1}.`);
        return;
      }
      if (Number.isNaN(age) || age < 1 || age > 120) {
        setFormError(`Please enter a valid age (1–120) for Passenger ${i + 1}.`);
        return;
      }
    }
    setFormError("");
    setStep(3);
  };

  const handleBook = async () => {
    if (!selectedRoute) return;
    setFormError("");
    setSubmitting(true);
    try {
      const payload = {
        routeId: String(selectedRoute.id),
        travelDate,
        passengers: passengers.map((p) => ({
          name: p.name.trim(),
          age: Number.parseInt(p.age, 10),
          seatType: p.seatType,
        })),
      };
      const result = await apiService.bookTicket(payload);
      const savedTicket = result?.ticket;
      if (!savedTicket?.id) {
        throw new Error("Invalid booking confirmation from server.");
      }
      if (typeof result.remainingSeats === "number") {
        setRouteSeats(selectedRoute.id, result.remainingSeats);
      }
      setBookedTicket(savedTicket);
      setBookingId(savedTicket.id);
      setBooked(true);
    } catch (err) {
      setFormError(
        err.status !== undefined
          ? err.message
          : "Unable to reach booking server. Please ensure the backend is running."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setBooked(false);
    setBookedTicket(null);
    setBookingId("");
    setStep(1);
    setSelectedRouteId("");
    setFromSearch("");
    setToSearch("");
    setTravelDate("");
    setFormError("");
    const nextId = nextPaxIdRef.current++;
    setPassengers([{ id: nextId, name: "", age: "", seatType: "Regular" }]);
  };

  const formattedDate = travelDate ? formatLocalDate(travelDate) : "—";

  const [depTime = "—", arrTime = "—"] = (selectedRoute?.duration || "").split(" - ");

  return (
    <section
      style={{ background: theme.bg, color: theme.text }}
      className="min-h-screen px-4 sm:px-6 py-12 md:py-16"
    >
      <div className="max-w-4xl mx-auto">
        <div className="no-print mb-8 text-center md:text-left space-y-3">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider"
            style={{ background: theme.redSoft, color: theme.red }}
          >
            <FaBus aria-hidden="true" /> AMTS City Bus Ticket Booking
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            Book Your Journey,{" "}
            <span style={{ color: theme.red }}>Effortlessly.</span>
          </h1>
          <p className="text-sm sm:text-base max-w-xl" style={{ color: theme.textMuted }}>
            Search Ahmedabad bus routes, select your travel date and seat preference, and generate a printable ticket summary.
          </p>
        </div>

        <div
          style={{
            background: theme.bg2,
            border: `1px solid ${theme.border}`,
            boxShadow: theme.shadowLg,
          }}
          className="rounded-3xl p-6 sm:p-8 space-y-6"
        >
          {/* Step Indicator */}
          <div className="no-print flex items-center gap-2" aria-label={`Step ${step} of 3`}>
            {[1, 2, 3].map((s) => (
              <span
                key={s}
                className={`h-2 rounded-full transition-all ${
                  step === s
                    ? "w-8 bg-red-600"
                    : step > s
                    ? "w-2 bg-emerald-500"
                    : "w-2 bg-slate-500/40"
                }`}
              />
            ))}
            <span className="text-xs font-semibold ml-2" style={{ color: theme.textMuted }}>
              Step {step} of 3
            </span>
          </div>

          {formError && (
            <div
              role="alert"
              className="no-print p-3 rounded-xl text-xs font-semibold bg-red-500/10 border border-red-500/30 text-red-500"
            >
              {formError}
            </div>
          )}

          {booked ? (
            <div className="space-y-6">
              <div className="no-print flex items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xl">
                  <FaCheck aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-2xl font-black">Booking Confirmed</h2>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    Reference {bookingId} · Saved to your account. Present this pass at boarding.
                  </p>
                </div>
              </div>

              <article
                style={{
                  background: theme.bg3,
                  border: `1px solid ${theme.border}`,
                }}
                className="rounded-2xl overflow-hidden"
              >
                <div
                  style={{ background: "linear-gradient(135deg, #C8102E, #E8192E)" }}
                  className="text-white px-6 py-4 flex justify-between items-center gap-4"
                >
                  <div>
                    <div className="text-[10px] uppercase tracking-widest opacity-80">
                      AMTS City Service
                    </div>
                    <div className="text-lg font-black">Route {selectedRoute?.code}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-widest opacity-80">
                      Booking Ref
                    </div>
                    <div className="font-mono font-bold">{bookingId}</div>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-2xl font-black">{depTime}</div>
                      <div className="text-xs font-semibold" style={{ color: theme.textMuted }}>
                        {selectedRoute?.from}
                      </div>
                    </div>
                    <div className="flex-1 text-center">
                      <div className="h-0.5 bg-red-500/40 rounded-full mb-1" />
                      <div className="text-[11px]" style={{ color: theme.textMuted }}>
                        {selectedRoute?.distance} km
                        {tripMinutes !== null ? ` · ~${tripMinutes} min` : ""}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-black">{arrTime}</div>
                      <div className="text-xs font-semibold" style={{ color: theme.textMuted }}>
                        {selectedRoute?.to}
                      </div>
                    </div>
                  </div>

                  <div
                    className="grid grid-cols-3 gap-3 py-3 border-y text-xs"
                    style={{ borderColor: theme.borderLight }}
                  >
                    <div>
                      <div style={{ color: theme.textMuted }}>Date</div>
                      <div className="font-bold">{formattedDate}</div>
                    </div>
                    <div>
                      <div style={{ color: theme.textMuted }}>Passengers</div>
                      <div className="font-bold">{passengers.length}</div>
                    </div>
                    <div className="text-right">
                      <div style={{ color: theme.textMuted }}>Total Fare</div>
                      <div className="font-black text-red-500 text-sm">
                        ₹{bookedTicket ? bookedTicket.totalFare : Math.round(fare)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {(bookedTicket?.passengers || passengers).map((p, i) => {
                      const age = Number.parseInt(p.age, 10);
                      const pFare = bookedTicket?.passengers
                        ? p.fare
                        : Math.round(computePassengerFare(selectedRoute, p.seatType, p.age));
                      const category = age <= 12 ? "Child" : age >= 60 ? "Senior" : "Adult";
                      const seatNum =
                        p.seatNumber || `${String.fromCharCode(65 + Math.floor(i / 4))}${(i % 4) + 1}`;
                      return (
                        <div
                          key={p.id || `${seatNum}-${i}`}
                          className="flex justify-between items-center text-xs py-2 border-b last:border-b-0"
                          style={{ borderColor: theme.borderLight }}
                        >
                          <div>
                            <div className="font-bold text-sm">{p.name.trim()}</div>
                            <div style={{ color: theme.textMuted }}>
                              {category} · Age {age} · {p.seatType}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold">Seat {seatNum}</div>
                            <div className="text-red-500 font-black">₹{pFare}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-4 pt-2">
                    <div
                      className="grid grid-cols-5 gap-0.5 p-1.5 rounded-lg border border-red-500/40 bg-white flex-shrink-0"
                      aria-hidden="true"
                    >
                      {ticketPattern.map((filled, idx) => (
                        <span
                          key={idx}
                          className={`w-2.5 h-2.5 rounded-[1px] ${
                            filled ? "bg-slate-900" : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                    <div className="text-xs space-y-1" style={{ color: theme.textMuted }}>
                      <p className="font-mono font-bold" style={{ color: theme.text }}>
                        {bookingId}-{travelDate.replaceAll("-", "")}
                      </p>
                      <p>Valid only on the selected date. Non-transferable.</p>
                    </div>
                  </div>
                </div>
              </article>

              <div className="no-print flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{ border: `1px solid ${theme.borderLight}`, color: theme.text }}
                  className="flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:border-red-500 transition cursor-pointer"
                >
                  <FaPrint aria-hidden="true" /> Print Ticket
                </button>
                <button
                  type="button"
                  onClick={reset}
                  style={{ background: theme.red, color: "#ffffff" }}
                  className="flex-[2] py-3 rounded-xl font-bold text-sm hover:opacity-90 transition cursor-pointer"
                >
                  Book Another Journey
                </button>
              </div>
            </div>
          ) : step === 1 ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-xs font-extrabold uppercase tracking-wider mb-3" style={{ color: theme.textMuted }}>
                  Find Your Route
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ticket-from" className="sr-only">
                      From station
                    </label>
                    <input
                      id="ticket-from"
                      type="text"
                      placeholder="From (e.g. Central)"
                      value={fromSearch}
                      onChange={(e) => setFromSearch(e.target.value)}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full px-4 py-3 rounded-xl border text-sm outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="ticket-to" className="sr-only">
                      To station
                    </label>
                    <input
                      id="ticket-to"
                      type="text"
                      placeholder="To (e.g. SVPI Airport)"
                      value={toSearch}
                      onChange={(e) => setToSearch(e.target.value)}
                      style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                      className="w-full px-4 py-3 rounded-xl border text-sm outline-none focus:border-red-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-xs font-extrabold uppercase tracking-wider mb-3" style={{ color: theme.textMuted }}>
                  Available Routes ({filteredRoutes.length})
                </h2>
                {routesError && (
                  <div
                    role="alert"
                    className="mb-3 p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-500 text-xs flex items-center justify-between gap-3"
                  >
                    <span>{routesError}</span>
                    <button
                      type="button"
                      onClick={refreshRoutes}
                      className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                )}
                {routesLoading && routes.length === 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        style={{ background: theme.bg3, borderColor: theme.borderLight }}
                        className="h-24 rounded-2xl border animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredRoutes.length === 0 ? (
                  <p className="text-sm text-center py-6" style={{ color: theme.textMuted }}>
                    {routes.length === 0
                      ? "No routes available right now."
                      : "No routes found. Try different search terms."}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredRoutes.map((r) => {
                      const isSelected = String(selectedRoute?.id) === String(r.id);
                      return (
                        <button
                          key={String(r.id)}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedRouteId(String(r.id))}
                          style={{
                            background: isSelected ? theme.redSoft : theme.bg3,
                            borderColor: isSelected ? theme.red : theme.borderLight,
                            color: theme.text,
                          }}
                          className="p-4 rounded-2xl border text-left transition cursor-pointer hover:border-red-500 space-y-1.5"
                        >
                          <div className="flex justify-between items-center text-xs font-mono font-bold text-red-500">
                            <span>Route {r.code}</span>
                            <span>₹{r.fare || computeAmtsSlabFare(r.distance)}</span>
                          </div>
                          <div className="font-bold text-sm">
                            {r.from} → {r.to}
                          </div>
                          <div className="text-xs flex justify-between" style={{ color: theme.textMuted }}>
                            <span>{r.distance} km</span>
                            <span>{r.seats} seats</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="ticket-date" className="text-xs font-extrabold uppercase tracking-wider block mb-2" style={{ color: theme.textMuted }}>
                  Travel Date
                </label>
                <input
                  id="ticket-date"
                  type="date"
                  min={todayStr}
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                  className="w-full sm:w-64 px-4 py-3 rounded-xl border text-sm outline-none focus:border-red-500"
                />
              </div>

              <button
                type="button"
                disabled={!selectedRoute || !travelDate}
                onClick={() => {
                  setFormError("");
                  setStep(2);
                }}
                style={{ background: theme.red, color: "#ffffff" }}
                className="w-full py-3.5 rounded-xl font-bold text-sm disabled:opacity-45 hover:opacity-90 transition cursor-pointer"
              >
                Continue to Passenger Details
              </button>
            </div>
          ) : step === 2 ? (
            <div className="space-y-5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                Passenger Details
              </h2>

              <div className="space-y-3">
                {passengers.map((p, i) => (
                  <div key={p.id} className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_auto] gap-3 items-center">
                    <div>
                      <label htmlFor={`pax-name-${i}`} className="sr-only">
                        Passenger {i + 1} name
                      </label>
                      <input
                        id={`pax-name-${i}`}
                        type="text"
                        placeholder={`Passenger ${i + 1} name`}
                        value={p.name}
                        onChange={(e) => updatePassenger(i, "name", e.target.value)}
                        style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:border-red-500"
                      />
                    </div>
                    <div>
                      <label htmlFor={`pax-age-${i}`} className="sr-only">
                        Passenger {i + 1} age
                      </label>
                      <input
                        id={`pax-age-${i}`}
                        type="number"
                        min={1}
                        max={120}
                        placeholder="Age"
                        value={p.age}
                        onChange={(e) => updatePassenger(i, "age", e.target.value)}
                        style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:border-red-500"
                      />
                    </div>
                    <div>
                      <label htmlFor={`pax-seat-${i}`} className="sr-only">
                        Passenger {i + 1} seat type
                      </label>
                      <select
                        id={`pax-seat-${i}`}
                        value={p.seatType}
                        onChange={(e) => updatePassenger(i, "seatType", e.target.value)}
                        style={{ background: theme.bg3, borderColor: theme.borderLight, color: theme.text }}
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none cursor-pointer"
                      >
                        <option value="Regular">Regular</option>
                        <option value="Window">Window (+₹5)</option>
                      </select>
                    </div>
                    {passengers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePassenger(i)}
                        aria-label={`Remove passenger ${i + 1}`}
                        className="p-2.5 rounded-xl text-red-500 hover:bg-red-500/10 transition cursor-pointer justify-self-end"
                      >
                        <FaTrash aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {passengers.length < 6 && (
                <button
                  type="button"
                  onClick={() => {
                    const nextId = nextPaxIdRef.current++;
                    setPassengers((prev) => [...prev, { id: nextId, name: "", age: "", seatType: "Regular" }]);
                  }}
                  style={{ borderColor: theme.borderLight, color: theme.textMuted }}
                  className="w-full py-2.5 rounded-xl border border-dashed text-sm font-semibold flex items-center justify-center gap-2 hover:border-red-500 hover:text-red-500 transition cursor-pointer"
                >
                  <FaPlus aria-hidden="true" /> Add Another Passenger
                </button>
              )}

              <div
                style={{ background: theme.redSoft, borderColor: theme.border }}
                className="p-4 rounded-2xl border flex justify-between items-center gap-4"
              >
                <div>
                  <div className="text-sm font-bold">Estimated Total Fare</div>
                  <div className="text-xs" style={{ color: theme.textMuted }}>
                    AMTS Route Fare · Window +₹5 · Child (≤12) 50% off · Senior (60+) 30% off
                  </div>
                </div>
                <div className="text-3xl font-black text-red-500">₹{Math.round(fare)}</div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFormError("");
                    setStep(1);
                  }}
                  style={{ border: `1px solid ${theme.borderLight}`, color: theme.text }}
                  className="flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:border-red-500 transition cursor-pointer"
                >
                  <FaArrowLeft aria-hidden="true" /> Back
                </button>
                <button
                  type="button"
                  onClick={goToReview}
                  style={{ background: theme.red, color: "#ffffff" }}
                  className="flex-[2] py-3 rounded-xl font-bold text-sm hover:opacity-90 transition cursor-pointer"
                >
                  Review Ticket
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                Review Booking
              </h2>

              <dl
                style={{ background: theme.bg3, borderColor: theme.borderLight }}
                className="p-5 rounded-2xl border divide-y text-sm"
              >
                {[
                  { label: "Route", value: `Route ${selectedRoute?.code}: ${selectedRoute?.from} → ${selectedRoute?.to}` },
                  { label: "Distance", value: `${selectedRoute?.distance} km` },
                  { label: "Timing", value: selectedRoute?.duration },
                  { label: "Date", value: formattedDate },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="py-2.5 flex justify-between gap-4"
                    style={{ borderColor: theme.borderLight }}
                  >
                    <dt style={{ color: theme.textMuted }}>{row.label}</dt>
                    <dd className="font-bold text-right">{row.value}</dd>
                  </div>
                ))}
                {passengers.map((p, i) => (
                  <div
                    key={p.id}
                    className="py-2.5 flex justify-between gap-4"
                    style={{ borderColor: theme.borderLight }}
                  >
                    <dt style={{ color: theme.textMuted }}>Passenger {i + 1}</dt>
                    <dd className="font-bold text-right">
                      {p.name.trim()}, Age {p.age} · {p.seatType}
                    </dd>
                  </div>
                ))}
                <div className="pt-3 flex justify-between items-center">
                  <dt className="font-bold text-base">Total</dt>
                  <dd className="text-2xl font-black text-red-500">₹{Math.round(fare)}</dd>
                </div>
              </dl>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  style={{ border: `1px solid ${theme.borderLight}`, color: theme.text }}
                  className="flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:border-red-500 transition cursor-pointer"
                >
                  <FaArrowLeft aria-hidden="true" /> Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleBook}
                  style={{ background: theme.red, color: "#ffffff" }}
                  className="flex-[2] py-3 rounded-xl font-bold text-sm hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
                >
                  {submitting ? "Confirming Booking..." : `Confirm Booking (₹${Math.round(fare)})`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
