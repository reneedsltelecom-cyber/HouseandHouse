import { useState, useCallback, useEffect, useRef } from "react";
import { Camera, Clock, Home, Calendar, DollarSign, AlertTriangle, CheckCircle, LogIn, LogOut, Plus, Trash2, ChevronLeft, ChevronRight, X, ClipboardList, Lock, Heart, Settings, Edit3, Save, User, Shield, Bell } from "lucide-react";

const AREAS_DEFAULT = {
  kitchen: { name: "Kitchen", icon: "\u{1F373}", chores: [
    { name: "Wash dishes", minutes: 30 }, { name: "Clean countertops", minutes: 15 }, { name: "Mop floor", minutes: 20 },
    { name: "Clean appliances", minutes: 25 }, { name: "Empty bins", minutes: 10 }, { name: "Clean oven", minutes: 40 }
  ]},
  lounge: { name: "Living Room", icon: "\u{1F6CB}", chores: [
    { name: "Vacuum carpet", minutes: 25 }, { name: "Dust surfaces", minutes: 20 }, { name: "Clean windows", minutes: 30 },
    { name: "Tidy cushions & throws", minutes: 10 }, { name: "Polish furniture", minutes: 20 }
  ]},
  bedrooms: { name: "Bedrooms", icon: "\u{1F6CF}", chores: [
    { name: "Change bed linen", minutes: 20 }, { name: "Make beds", minutes: 10 }, { name: "Vacuum floors", minutes: 20 },
    { name: "Dust furniture", minutes: 15 }, { name: "Organize closets", minutes: 30 }
  ]},
  bathrooms: { name: "Bathrooms", icon: "\u{1F6BF}", chores: [
    { name: "Scrub toilet", minutes: 15 }, { name: "Clean shower/bath", minutes: 25 }, { name: "Clean basin & mirror", minutes: 15 },
    { name: "Mop floor", minutes: 15 }, { name: "Restock supplies", minutes: 5 }
  ]},
  laundry: { name: "Laundry", icon: "\u{1F455}", chores: [
    { name: "Sort & load washing", minutes: 15 }, { name: "Hang clothes to dry", minutes: 20 }, { name: "Iron clothes", minutes: 60 },
    { name: "Fold & store clothes", minutes: 30 }
  ]},
  outdoor: { name: "Outdoor Areas", icon: "\u{1F33F}", chores: [
    { name: "Sweep patio/stoep", minutes: 20 }, { name: "Water plants", minutes: 15 }, { name: "Clean braai area", minutes: 25 },
    { name: "Wipe outdoor furniture", minutes: 15 }
  ]},
  garage: { name: "Garage", icon: "\u{1F697}", chores: [
    { name: "Sweep floor", minutes: 20 }, { name: "Organize shelves", minutes: 30 }, { name: "Dust & wipe surfaces", minutes: 15 }
  ]}
};

const fmt = d => d ? new Date(d).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" }) : "--:--";
const today = () => new Date().toISOString().slice(0, 10);
const dateDisplay = d => new Date(d + "T00:00:00").toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" });

const LaserBG = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    let frame;
    const W = 480, H = 900;
    cv.width = W; cv.height = H;
    const beams = Array.from({ length: 8 }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2,
      hue: Math.random() * 360, len: 120 + Math.random() * 200
    }));
    const draw = () => {
      ctx.fillStyle = "rgba(8,8,18,0.15)";
      ctx.fillRect(0, 0, W, H);
      beams.forEach(b => {
        b.x += b.vx; b.y += b.vy;
        b.hue = (b.hue + 0.5) % 360;
        if (b.x < 0 || b.x > W) b.vx *= -1;
        if (b.y < 0 || b.y > H) b.vy *= -1;
        const angle = Math.atan2(b.vy, b.vx);
        const grad = ctx.createLinearGradient(b.x, b.y, b.x + Math.cos(angle) * b.len, b.y + Math.sin(angle) * b.len);
        grad.addColorStop(0, `hsla(${b.hue},100%,70%,0.8)`);
        grad.addColorStop(1, `hsla(${b.hue},100%,50%,0)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 12;
        ctx.shadowColor = `hsla(${b.hue},100%,60%,0.6)`;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + Math.cos(angle) * b.len, b.y + Math.sin(angle) * b.len);
        ctx.stroke();
        ctx.shadowBlur = 0;
      });
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" style={{ zIndex: 0, opacity: 0.5, width: "100%", height: "100%" }} />;
};

const GlowText = ({ children, color = "cyan" }) => (
  <span style={{ color: color === "cyan" ? "#0ff" : color === "magenta" ? "#f0f" : color === "lime" ? "#0f0" : color, textShadow: `0 0 8px ${color === "cyan" ? "#0ff" : color === "magenta" ? "#f0f" : color === "lime" ? "#0f0" : color}` }}>{children}</span>
);

const initState = () => ({
  role: null, employerPin: "1234", employerEmail: "employer@email.com",
  workerName: "Housekeeper", monthlySalary: 4500, workHoursPerDay: 7, breakMinutes: 30, workDaysPerWeek: 5,
  areas: JSON.parse(JSON.stringify(AREAS_DEFAULT)),
  signedIn: false, signInTime: null, signOutTime: null,
  selectedAreas: [], chores: [], completedChores: [],
  adhocChore: "", adhocMinutes: 15,
  breakages: [], breakageText: "", breakagePhotos: [],
  photos: [],
  calendarDays: {},
  leaveRequests: [],
  leaveType: "sick", leaveDate: today(), leaveNote: "",
  clockLog: [],
  currentTab: "home", selectedMonth: new Date().toISOString().slice(0, 7),
  pinInput: "", pinError: false,
  editingChore: null, editingMinutes: 0,
  notifications: []
});

const Btn = ({ children, onClick, variant = "primary", disabled, small, className = "" }) => {
  const base = "font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 select-none border";
  const sz = small ? "px-3 py-1.5 text-xs" : "px-5 py-2.5 text-sm";
  const v = {
    primary: "bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(0,255,255,0.2)] disabled:opacity-30",
    secondary: "bg-white/5 hover:bg-white/10 text-gray-300 border-white/10",
    danger: "bg-red-500/20 hover:bg-red-500/40 text-red-300 border-red-500/50 shadow-[0_0_12px_rgba(255,0,0,0.2)]",
    amber: "bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 border-amber-500/50 shadow-[0_0_12px_rgba(255,180,0,0.2)]",
    magenta: "bg-fuchsia-500/20 hover:bg-fuchsia-500/40 text-fuchsia-300 border-fuchsia-500/50 shadow-[0_0_12px_rgba(255,0,255,0.2)]"
  };
  return <button className={`${base} ${sz} ${v[variant] || v.primary} ${className}`} onClick={onClick} disabled={disabled}>{children}</button>;
};

const Card = ({ children, className = "", glow = "" }) => (
  <div className={`rounded-2xl p-5 backdrop-blur-md border ${className}`}
    style={{ background: "rgba(15,15,30,0.7)", borderColor: glow ? glow : "rgba(255,255,255,0.08)", boxShadow: glow ? `0 0 20px ${glow}40, inset 0 1px 0 rgba(255,255,255,0.05)` : "inset 0 1px 0 rgba(255,255,255,0.05)" }}>
    {children}
  </div>
);

const ProgressBar = ({ value, max, label, color = "cyan" }) => {
  const pct = Math.min((value / max) * 100, 100);
  const c = pct > 90 ? "#f00" : pct > 70 ? "#ff0" : color === "cyan" ? "#0ff" : "#0f0";
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs mb-1"><span style={{ color: "rgba(255,255,255,0.5)" }}>{label}</span><span style={{ color: c }}>{value}/{max} min</span></div>
      <div className="w-full rounded-full h-2" style={{ background: "rgba(255,255,255,0.08)" }}>
        <div className="h-2 rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: c, boxShadow: `0 0 10px ${c}80` }} />
      </div>
    </div>
  );
};

const Input = ({ className = "", ...props }) => (
  <input className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none ${className}`}
    style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#e0e0e0" }}
    {...props} />
);

const TextArea = ({ className = "", ...props }) => (
  <textarea className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none resize-none ${className}`}
    style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#e0e0e0" }}
    {...props} />
);

export default function App() {
  const [s, setS] = useState(initState);
  const set = useCallback((u) => setS(p => ({ ...p, ...u })), []);
  const notify = (msg) => {
    const id = Date.now();
    setS(p => ({ ...p, notifications: [...p.notifications, { id, msg }] }));
    setTimeout(() => setS(p => ({ ...p, notifications: p.notifications.filter(n => n.id !== id) })), 3000);
  };

  const effectiveMinutes = s.workHoursPerDay * 60 - s.breakMinutes;
  const allocatedMinutes = s.chores.reduce((t, c) => t + c.minutes, 0);
  const completedMinutes = s.completedChores.reduce((t, id) => {
    const ch = s.chores.find(c => c.id === id);
    return t + (ch ? ch.minutes : 0);
  }, 0);
  const dailyRate = Math.round((s.monthlySalary / (s.workDaysPerWeek * 4.33)) * 100) / 100;

  const toggleArea = (key) => {
    const sel = s.selectedAreas.includes(key);
    if (sel) {
      set({ selectedAreas: s.selectedAreas.filter(a => a !== key), chores: s.chores.filter(c => c.area !== key), completedChores: s.completedChores.filter(id => !s.chores.find(c => c.id === id && c.area === key)) });
    } else {
      const nc = s.areas[key].chores.map((ch, i) => ({ ...ch, id: `${key}-${i}`, area: key }));
      set({ selectedAreas: [...s.selectedAreas, key], chores: [...s.chores, ...nc] });
    }
  };

  const toggleChore = (id) => set({ completedChores: s.completedChores.includes(id) ? s.completedChores.filter(x => x !== id) : [...s.completedChores, id] });
  const removeChore = (id) => set({ chores: s.chores.filter(c => c.id !== id), completedChores: s.completedChores.filter(x => x !== id) });
  const updateChoreTime = (id, mins) => set({ chores: s.chores.map(c => c.id === id ? { ...c, minutes: Math.max(5, mins) } : c) });
  const addAdhocChore = () => {
    if (!s.adhocChore.trim()) return;
    const area = s.selectedAreas[0] || "general";
    set({ chores: [...s.chores, { name: s.adhocChore, minutes: s.adhocMinutes, id: `adhoc-${Date.now()}`, area, adhoc: true }], adhocChore: "", adhocMinutes: 15 });
  };

  const signIn = () => {
    const now = new Date();
    set({ signedIn: true, signInTime: now.toISOString(), signOutTime: null, completedChores: [], breakages: [], photos: [], clockLog: [...s.clockLog, { type: "in", time: now.toISOString(), date: today() }] });
    notify("Signed in successfully!");
  };

  const signOut = () => {
    const now = new Date();
    const hrs = s.signInTime ? Math.min(Math.round(((now - new Date(s.signInTime)) / 3600000) * 100) / 100, s.workHoursPerDay) : 0;
    const dateKey = today();
    set({
      signedIn: false, signOutTime: now.toISOString(),
      calendarDays: { ...s.calendarDays, [dateKey]: { worked: true, signIn: fmt(s.signInTime), signOut: fmt(now.toISOString()), hoursWorked: hrs, choresCompleted: s.completedChores.length, totalChores: s.chores.length, breakagesCount: s.breakages.length } },
      clockLog: [...s.clockLog, { type: "out", time: now.toISOString(), date: dateKey }]
    });
    notify("Signed out. Great work today!");
  };

  const addBreakage = () => {
    if (!s.breakageText.trim()) return;
    set({ breakages: [...s.breakages, { id: Date.now(), text: s.breakageText, photos: [...s.breakagePhotos], date: new Date().toLocaleString("en-ZA"), status: "pending" }], breakageText: "", breakagePhotos: [] });
    notify("Breakage logged.");
  };

  const handlePhoto = (e, target) => {
    Array.from(e.target.files).forEach(f => {
      const r = new FileReader();
      r.onload = ev => {
        if (target === "breakage") setS(p => ({ ...p, breakagePhotos: [...p.breakagePhotos, ev.target.result] }));
        else setS(p => ({ ...p, photos: [...p.photos, { id: Date.now(), src: ev.target.result, date: new Date().toLocaleString("en-ZA") }] }));
      };
      r.readAsDataURL(f);
    });
  };

  const submitLeave = () => {
    if (!s.leaveDate) return;
    set({ leaveRequests: [...s.leaveRequests, { id: Date.now(), type: s.leaveType, date: s.leaveDate, note: s.leaveNote, status: "pending", submitted: new Date().toISOString() }], leaveNote: "" });
    notify("Leave request submitted!");
  };

  const getMonthDays = (ms) => { const [y, m] = ms.split("-").map(Number); return { days: new Date(y, m, 0).getDate(), firstDay: new Date(y, m - 1, 1).getDay(), year: y, month: m }; };
  const calcSalary = (ms) => {
    const { days, year, month } = getMonthDays(ms);
    let dw = 0;
    for (let d = 1; d <= days; d++) {
      const k = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      if (s.calendarDays[k]?.worked) dw++;
    }
    return { daysWorked: dw, salary: Math.round(dw * dailyRate * 100) / 100 };
  };
  const changeMonth = (dir) => {
    const [y, m] = s.selectedMonth.split("-").map(Number);
    const d = new Date(y, m - 1 + dir, 1);
    set({ selectedMonth: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` });
  };
  const toggleWorkDay = (dk) => {
    const ex = s.calendarDays[dk];
    if (ex?.worked) { const u = { ...s.calendarDays }; delete u[dk]; set({ calendarDays: u }); }
    else { set({ calendarDays: { ...s.calendarDays, [dk]: { worked: true, signIn: "08:00", signOut: `${String(8 + s.workHoursPerDay).padStart(2, "0")}:00`, hoursWorked: s.workHoursPerDay } } }); }
  };

  const employerLogin = () => {
    if (s.pinInput === s.employerPin) { set({ role: "employer", pinError: false, pinInput: "", currentTab: "dashboard" }); }
    else { set({ pinError: true }); }
  };

  // ===== ROLE SELECT =====
  if (!s.role) return (
    <div className="min-h-screen flex items-center justify-center p-4 relative" style={{ background: "linear-gradient(135deg, #080812 0%, #0a0a1a 50%, #100818 100%)" }}>
      <LaserBG />
      <div className="w-full relative z-10" style={{ maxWidth: 400 }}>
        <div className="text-center mb-8">
          <div className="text-5xl mb-3" style={{ filter: "drop-shadow(0 0 20px rgba(0,255,255,0.5))" }}>{"\u{1F3E0}"}</div>
          <h1 className="text-3xl font-black" style={{ color: "#fff", textShadow: "0 0 30px rgba(0,255,255,0.5), 0 0 60px rgba(0,255,255,0.2)" }}>HomeKeeper</h1>
          <p className="text-sm mt-2" style={{ color: "rgba(0,255,255,0.6)" }}>Household Management System</p>
        </div>
        <div className="space-y-4">
          <button onClick={() => set({ role: "employee", currentTab: "home" })}
            className="w-full rounded-2xl p-5 text-left transition-all duration-300 hover:scale-[1.02]"
            style={{ background: "rgba(0,255,255,0.05)", border: "1px solid rgba(0,255,255,0.2)", boxShadow: "0 0 30px rgba(0,255,255,0.1)" }}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "rgba(0,255,255,0.15)" }}>
                <User size={24} style={{ color: "#0ff" }} />
              </div>
              <div>
                <h3 className="font-bold text-white text-lg">Employee</h3>
                <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Sign in, manage chores, request leave</p>
              </div>
            </div>
          </button>
          <Card glow="rgba(255,0,255,0.3)">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,0,255,0.15)" }}>
                <Shield size={24} style={{ color: "#f0f" }} />
              </div>
              <div>
                <h3 className="font-bold text-white text-lg">Employer</h3>
                <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Settings, reports, approvals</p>
              </div>
            </div>
            <div className="flex gap-2">
              <input type="password" placeholder="Enter PIN"
                className="flex-1 px-3 py-2 rounded-xl text-sm focus:outline-none"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,0,255,0.3)", color: "#e0e0e0" }}
                value={s.pinInput} onChange={e => set({ pinInput: e.target.value, pinError: false })}
                onKeyDown={e => e.key === "Enter" && employerLogin()} />
              <Btn onClick={employerLogin} variant="magenta" small><Lock size={14} /> Enter</Btn>
            </div>
            {s.pinError && <p className="text-xs mt-2" style={{ color: "#f55" }}>Incorrect PIN. Default is 1234.</p>}
          </Card>
        </div>
      </div>
    </div>
  );

  // ===== TABS =====
  const empTabs = [
    { id: "home", icon: Home, label: "Home" }, { id: "chores", icon: ClipboardList, label: "Chores" },
    { id: "photos", icon: Camera, label: "Photos" }, { id: "breakages", icon: AlertTriangle, label: "Breaks" },
    { id: "leave", icon: Heart, label: "Leave" }, { id: "salary", icon: DollarSign, label: "Pay" }
  ];
  const emplerTabs = [
    { id: "dashboard", icon: Home, label: "Dash" }, { id: "settings", icon: Settings, label: "Settings" },
    { id: "calendar", icon: Calendar, label: "Calendar" }, { id: "clocklog", icon: Clock, label: "Log" },
    { id: "emp_breakages", icon: AlertTriangle, label: "Breaks" }, { id: "emp_leave", icon: Heart, label: "Leave" }
  ];

  // ===== EMPLOYEE VIEWS =====
  const renderEmpHome = () => (
    <div className="space-y-5">
      <Card glow="rgba(0,255,255,0.15)">
        <div className="text-center">
          <div className="text-4xl mb-2" style={{ filter: "drop-shadow(0 0 15px rgba(0,255,255,0.4))" }}>{"\u{1F3E0}"}</div>
          <h2 className="text-xl font-bold text-white">Welcome, <GlowText>{s.workerName}</GlowText></h2>
          <p className="text-sm mt-1" style={{ color: "rgba(255,255,255,0.4)" }}>{new Date().toLocaleDateString("en-ZA", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
          <p className="text-xs mt-1" style={{ color: "rgba(0,255,255,0.5)" }}>{s.workHoursPerDay}h work day ({s.breakMinutes}min break)</p>
          {s.signedIn && s.signInTime && <p className="text-xs mt-2 font-medium" style={{ color: "#0f0", textShadow: "0 0 8px #0f0" }}>Signed in at {fmt(s.signInTime)}</p>}
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(0,255,255,0.6)" }}>Clock In / Out</h3>
        {!s.signedIn ? (
          <div>
            <Btn onClick={signIn} className="w-full"><LogIn size={18} /> Sign In to Work</Btn>
            {s.signOutTime && <p className="text-center text-xs mt-3" style={{ color: "rgba(255,255,255,0.3)" }}>Last signed out: {fmt(s.signOutTime)}</p>}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: "rgba(0,255,0,0.08)", border: "1px solid rgba(0,255,0,0.2)" }}>
              <div className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ background: "#0f0", boxShadow: "0 0 10px #0f0" }} />
              <span className="text-sm font-medium" style={{ color: "#0f0" }}>Working since {fmt(s.signInTime)}</span>
            </div>
            <Btn variant="danger" onClick={signOut} className="w-full"><LogOut size={18} /> Sign Out</Btn>
          </div>
        )}
      </Card>
      <Card>
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(0,255,255,0.6)" }}>Work Areas</h3>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(s.areas).map(([k, a]) => {
            const sel = s.selectedAreas.includes(k);
            return (
              <button key={k} onClick={() => toggleArea(k)}
                className="p-3 rounded-xl text-left transition-all duration-300"
                style={{ background: sel ? "rgba(0,255,255,0.1)" : "rgba(255,255,255,0.03)", border: `1px solid ${sel ? "rgba(0,255,255,0.4)" : "rgba(255,255,255,0.06)"}`, boxShadow: sel ? "0 0 15px rgba(0,255,255,0.15)" : "none" }}>
                <div className="text-xl mb-1">{a.icon}</div>
                <div className="text-xs font-semibold text-white">{a.name}</div>
                <div className="text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>{a.chores.length} chores</div>
              </button>
            );
          })}
        </div>
      </Card>
      {s.selectedAreas.length > 0 && (
        <Card>
          <ProgressBar value={allocatedMinutes} max={effectiveMinutes} label={`Time budget (${effectiveMinutes} min)`} />
          {allocatedMinutes > effectiveMinutes && (
            <div className="mt-2 p-2 rounded-lg text-xs flex items-center gap-1" style={{ background: "rgba(255,0,0,0.1)", color: "#f66", border: "1px solid rgba(255,0,0,0.2)" }}>
              <AlertTriangle size={14} /> Over by {allocatedMinutes - effectiveMinutes} min
            </div>
          )}
          <div className="mt-2"><ProgressBar value={completedMinutes} max={allocatedMinutes || 1} label="Completed" color="lime" /></div>
        </Card>
      )}
      <Card glow="rgba(0,255,0,0.1)">
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-2" style={{ color: "rgba(0,255,0,0.6)" }}>Today's Pay</h3>
        <div className="text-center p-4 rounded-xl" style={{ background: "rgba(0,255,0,0.05)" }}>
          <div className="text-3xl font-black" style={{ color: "#0f0", textShadow: "0 0 20px rgba(0,255,0,0.4)" }}>R{dailyRate.toFixed(2)}</div>
          <div className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.4)" }}>Daily rate</div>
        </div>
      </Card>
    </div>
  );

  const renderEmpChores = () => (
    <div className="space-y-5">
      {s.selectedAreas.length === 0 ? (
        <Card><p className="text-center text-sm py-8" style={{ color: "rgba(255,255,255,0.3)" }}>Select work areas on Home tab first.</p></Card>
      ) : (
        <>
          <Card><ProgressBar value={allocatedMinutes} max={effectiveMinutes} label={`Time (${effectiveMinutes} min)`} /></Card>
          {s.selectedAreas.map(ak => {
            const area = s.areas[ak];
            const ac = s.chores.filter(c => c.area === ak);
            return (
              <Card key={ak}>
                <h3 className="font-semibold text-white mb-3 flex items-center gap-2"><span className="text-lg">{area.icon}</span> {area.name}</h3>
                <div className="space-y-1.5">{ac.map(ch => {
                  const done = s.completedChores.includes(ch.id);
                  return (
                    <div key={ch.id} className="flex items-center gap-2 p-2.5 rounded-xl transition-all"
                      style={{ background: done ? "rgba(0,255,0,0.06)" : "rgba(255,255,255,0.03)", border: `1px solid ${done ? "rgba(0,255,0,0.15)" : "rgba(255,255,255,0.04)"}` }}>
                      <button onClick={() => toggleChore(ch.id)}
                        className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 transition-all"
                        style={{ background: done ? "#0f0" : "transparent", border: `2px solid ${done ? "#0f0" : "rgba(255,255,255,0.2)"}`, boxShadow: done ? "0 0 8px rgba(0,255,0,0.4)" : "none" }}>
                        {done && <CheckCircle size={12} color="#000" />}
                      </button>
                      <span className={`text-sm flex-1 ${done ? "line-through" : ""}`} style={{ color: done ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.8)" }}>{ch.name}</span>
                      {s.editingChore === ch.id ? (
                        <div className="flex items-center gap-1">
                          <input type="number" min="5" step="5" className="w-14 px-1 py-0.5 rounded text-xs text-center"
                            style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(0,255,255,0.3)", color: "#0ff" }}
                            value={s.editingMinutes} onChange={e => set({ editingMinutes: Number(e.target.value) })} />
                          <button onClick={() => { updateChoreTime(ch.id, s.editingMinutes); set({ editingChore: null }); }} style={{ color: "#0f0" }}><Save size={14} /></button>
                          <button onClick={() => set({ editingChore: null })} style={{ color: "rgba(255,255,255,0.3)" }}><X size={14} /></button>
                        </div>
                      ) : (
                        <button onClick={() => set({ editingChore: ch.id, editingMinutes: ch.minutes })}
                          className="flex items-center gap-1 text-xs" style={{ color: "rgba(0,255,255,0.5)" }}>
                          <Clock size={10} />{ch.minutes}m <Edit3 size={10} />
                        </button>
                      )}
                      {ch.adhoc && <button onClick={() => removeChore(ch.id)} style={{ color: "rgba(255,0,0,0.5)" }}><Trash2 size={14} /></button>}
                    </div>
                  );
                })}</div>
              </Card>
            );
          })}
          <Card>
            <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(0,255,255,0.6)" }}>Add Ad-Hoc Chore</h3>
            <div className="space-y-2">
              <Input placeholder="Chore description..." value={s.adhocChore} onChange={e => set({ adhocChore: e.target.value })} />
              <div className="flex gap-2 items-center">
                <span className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Min:</span>
                <input type="number" min="5" step="5" className="w-20 px-3 py-2 rounded-xl text-sm"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#e0e0e0" }}
                  value={s.adhocMinutes} onChange={e => set({ adhocMinutes: Number(e.target.value) })} />
                <Btn onClick={addAdhocChore} small disabled={!s.adhocChore.trim() || allocatedMinutes + s.adhocMinutes > effectiveMinutes}><Plus size={14} /> Add</Btn>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );

  const renderEmpPhotos = () => (
    <div className="space-y-5">
      <Card>
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(0,255,255,0.6)" }}>Work Photos</h3>
        <label className="flex items-center justify-center gap-2 p-4 rounded-xl cursor-pointer transition-all"
          style={{ border: "2px dashed rgba(0,255,255,0.2)", background: "rgba(0,255,255,0.02)" }}>
          <Camera size={20} style={{ color: "rgba(0,255,255,0.5)" }} />
          <span className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>Upload Photo</span>
          <input type="file" accept="image/*" multiple className="hidden" onChange={e => handlePhoto(e, "work")} />
        </label>
      </Card>
      {s.photos.length > 0 && (
        <Card>
          <div className="grid grid-cols-2 gap-3">{s.photos.map(p => (
            <div key={p.id} className="relative group rounded-xl overflow-hidden" style={{ border: "1px solid rgba(0,255,255,0.15)" }}>
              <img src={p.src} className="w-full h-32 object-cover" />
              <div className="absolute bottom-0 left-0 right-0 text-xs p-1.5" style={{ background: "rgba(0,0,0,0.7)", color: "rgba(255,255,255,0.6)" }}>{p.date}</div>
              <button onClick={() => set({ photos: s.photos.filter(x => x.id !== p.id) })}
                className="absolute top-1 right-1 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: "rgba(255,0,0,0.8)" }}><X size={12} color="#fff" /></button>
            </div>
          ))}</div>
        </Card>
      )}
    </div>
  );

  const renderEmpBreakages = () => (
    <div className="space-y-5">
      <Card>
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(255,180,0,0.6)" }}>Log a Breakage</h3>
        <div className="space-y-3">
          <Input placeholder="Describe what was broken..." value={s.breakageText} onChange={e => set({ breakageText: e.target.value })} />
          <label className="flex items-center justify-center gap-2 p-3 rounded-xl cursor-pointer"
            style={{ border: "2px dashed rgba(255,180,0,0.2)" }}>
            <Camera size={16} style={{ color: "rgba(255,180,0,0.5)" }} />
            <span className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Attach Photo</span>
            <input type="file" accept="image/*" multiple className="hidden" onChange={e => handlePhoto(e, "breakage")} />
          </label>
          {s.breakagePhotos.length > 0 && <div className="flex gap-2">{s.breakagePhotos.map((p, i) => <img key={i} src={p} className="w-16 h-16 object-cover rounded-lg" style={{ border: "1px solid rgba(255,180,0,0.3)" }} />)}</div>}
          <Btn onClick={addBreakage} variant="amber" disabled={!s.breakageText.trim()} className="w-full"><AlertTriangle size={16} /> Log Breakage</Btn>
        </div>
      </Card>
      {s.breakages.length > 0 && (
        <Card>
          <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(255,180,0,0.6)" }}>Your Reports</h3>
          <div className="space-y-3">{s.breakages.map(b => (
            <div key={b.id} className="p-3 rounded-xl" style={{ background: "rgba(255,180,0,0.05)", border: "1px solid rgba(255,180,0,0.15)" }}>
              <div className="flex justify-between items-start">
                <p className="text-sm font-medium text-white">{b.text}</p>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                  style={{ background: b.status === "pending" ? "rgba(255,180,0,0.15)" : "rgba(0,255,0,0.15)", color: b.status === "pending" ? "#fb0" : "#0f0" }}>{b.status}</span>
              </div>
              <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.3)" }}>{b.date}</p>
              {b.photos.length > 0 && <div className="flex gap-2 mt-2">{b.photos.map((p, i) => <img key={i} src={p} className="w-16 h-16 object-cover rounded-lg" />)}</div>}
            </div>
          ))}</div>
        </Card>
      )}
    </div>
  );

  const renderEmpLeave = () => (
    <div className="space-y-5">
      <Card glow="rgba(255,0,255,0.1)">
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(255,0,255,0.6)" }}>Request Leave / Report Sick</h3>
        <div className="space-y-3">
          <div className="flex gap-2">
            {[["sick", "\u{1F912} Sick"], ["leave", "\u{1F3D6} Leave"], ["family", "\u{1F468}\u{200D}\u{1F469}\u{200D}\u{1F467} Family"]].map(([t, label]) => (
              <button key={t} onClick={() => set({ leaveType: t })}
                className="flex-1 py-2 rounded-xl text-xs font-semibold transition-all"
                style={{ background: s.leaveType === t ? "rgba(255,0,255,0.2)" : "rgba(255,255,255,0.04)", border: `1px solid ${s.leaveType === t ? "rgba(255,0,255,0.4)" : "rgba(255,255,255,0.08)"}`, color: s.leaveType === t ? "#f0f" : "rgba(255,255,255,0.5)" }}>
                {label}
              </button>
            ))}
          </div>
          <div>
            <label className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Date</label>
            <input type="date" className="w-full mt-1 px-3 py-2 rounded-xl text-sm"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#e0e0e0", colorScheme: "dark" }}
              value={s.leaveDate} onChange={e => set({ leaveDate: e.target.value })} />
          </div>
          <div>
            <label className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Note (optional)</label>
            <TextArea rows={2} placeholder="Any details..." value={s.leaveNote} onChange={e => set({ leaveNote: e.target.value })} />
          </div>
          <Btn onClick={submitLeave} variant="magenta" className="w-full"><Heart size={16} /> Submit Request</Btn>
        </div>
      </Card>
      {s.leaveRequests.length > 0 && (
        <Card>
          <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(255,0,255,0.6)" }}>Your Requests</h3>
          <div className="space-y-2">{s.leaveRequests.slice().reverse().map(l => (
            <div key={l.id} className="p-3 rounded-xl flex items-center justify-between" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div>
                <span className="text-sm font-medium text-white">{l.type === "sick" ? "\u{1F912}" : l.type === "leave" ? "\u{1F3D6}" : "\u{1F468}\u{200D}\u{1F469}\u{200D}\u{1F467}"} {dateDisplay(l.date)}</span>
                {l.note && <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>{l.note}</p>}
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{ background: l.status === "pending" ? "rgba(255,180,0,0.15)" : l.status === "approved" ? "rgba(0,255,0,0.15)" : "rgba(255,0,0,0.15)", color: l.status === "pending" ? "#fb0" : l.status === "approved" ? "#0f0" : "#f55" }}>
                {l.status}
              </span>
            </div>
          ))}</div>
        </Card>
      )}
    </div>
  );

  const renderEmpSalary = () => {
    const sal = calcSalary(s.selectedMonth);
    const mn = (() => { const [y, m] = s.selectedMonth.split("-").map(Number); return new Date(y, m - 1).toLocaleDateString("en-ZA", { month: "long", year: "numeric" }); })();
    return (
      <div className="space-y-5">
        <Card glow="rgba(0,255,0,0.1)">
          <div className="text-center mb-4">
            <DollarSign size={32} style={{ color: "#0f0", filter: "drop-shadow(0 0 10px rgba(0,255,0,0.5))", margin: "0 auto" }} />
            <h3 className="text-xl font-bold text-white mt-2">Pay Summary</h3>
          </div>
          <div className="flex items-center justify-between mb-4">
            <button onClick={() => changeMonth(-1)} className="p-2 rounded-xl" style={{ color: "rgba(255,255,255,0.5)" }}><ChevronLeft size={18} /></button>
            <span className="font-semibold" style={{ color: "#0ff" }}>{mn}</span>
            <button onClick={() => changeMonth(1)} className="p-2 rounded-xl" style={{ color: "rgba(255,255,255,0.5)" }}><ChevronRight size={18} /></button>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)" }}>
              <span style={{ color: "rgba(255,255,255,0.5)" }}>Daily Rate</span><span className="font-semibold" style={{ color: "#0ff" }}>R{dailyRate.toFixed(2)}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)" }}>
              <span style={{ color: "rgba(255,255,255,0.5)" }}>Days Worked</span><span className="font-semibold text-white">{sal.daysWorked}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl" style={{ background: "rgba(0,255,0,0.08)", border: "1px solid rgba(0,255,0,0.2)" }}>
              <span style={{ color: "#0f0" }}>Earned</span>
              <span className="font-black text-lg" style={{ color: "#0f0", textShadow: "0 0 10px rgba(0,255,0,0.4)" }}>R{sal.salary.toFixed(2)}</span>
            </div>
          </div>
        </Card>
      </div>
    );
  };

  // ===== EMPLOYER VIEWS =====
  const renderDashboard = () => {
    const sal = calcSalary(s.selectedMonth);
    const pL = s.leaveRequests.filter(l => l.status === "pending").length;
    const pB = s.breakages.filter(b => b.status === "pending").length;
    const recent = s.clockLog.slice(-10).reverse();
    return (
      <div className="space-y-5">
        <Card glow="rgba(255,0,255,0.15)">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,0,255,0.15)" }}>
              <Shield size={20} style={{ color: "#f0f" }} />
            </div>
            <div><h2 className="text-lg font-bold text-white">Employer Dashboard</h2><p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>{s.workerName}'s management</p></div>
          </div>
        </Card>
        <div className="grid grid-cols-2 gap-3">
          {[
            { val: `R${s.monthlySalary}`, label: "Monthly Salary", color: "#0f0" },
            { val: sal.daysWorked, label: "Days This Month", color: "#0ff" },
            { val: pL, label: "Pending Leave", color: "#fb0", tab: "emp_leave" },
            { val: pB, label: "Pending Breakages", color: "#f55", tab: "emp_breakages" }
          ].map((c, i) => (
            <Card key={i} className={c.tab ? "cursor-pointer" : ""}>
              <div className="text-center" onClick={() => c.tab && set({ currentTab: c.tab })}>
                <div className="text-2xl font-black" style={{ color: c.color, textShadow: `0 0 12px ${c.color}60` }}>{c.val}</div>
                <div className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>{c.label}</div>
              </div>
            </Card>
          ))}
        </div>
        {s.signedIn && (
          <Card glow="rgba(0,255,0,0.15)">
            <div className="flex items-center gap-2 p-2 rounded-xl" style={{ background: "rgba(0,255,0,0.06)" }}>
              <div className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ background: "#0f0", boxShadow: "0 0 10px #0f0" }} />
              <span className="text-sm font-medium" style={{ color: "#0f0" }}>{s.workerName} signed in since {fmt(s.signInTime)}</span>
            </div>
          </Card>
        )}
        <Card>
          <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(255,0,255,0.6)" }}>Recent Clock Entries</h3>
          {recent.length === 0 ? <p className="text-xs text-center py-4" style={{ color: "rgba(255,255,255,0.3)" }}>No entries yet.</p> : (
            <div className="space-y-1.5">{recent.map((c, i) => (
              <div key={i} className="flex items-center gap-2 p-2 rounded-lg text-xs"
                style={{ background: c.type === "in" ? "rgba(0,255,0,0.04)" : "rgba(255,255,255,0.02)" }}>
                {c.type === "in" ? <LogIn size={12} style={{ color: "#0f0" }} /> : <LogOut size={12} style={{ color: "rgba(255,255,255,0.3)" }} />}
                <span className="font-medium text-white">{c.type === "in" ? "Sign In" : "Sign Out"}</span>
                <span className="ml-auto" style={{ color: "rgba(255,255,255,0.3)" }}>{c.date} {fmt(c.time)}</span>
              </div>
            ))}</div>
          )}
        </Card>
      </div>
    );
  };

  const renderEmplerSettings = () => (
    <div className="space-y-5">
      <Card>
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-4" style={{ color: "rgba(255,0,255,0.6)" }}>Employee Settings</h3>
        <div className="space-y-3">
          <div><label className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Worker Name</label><Input value={s.workerName} onChange={e => set({ workerName: e.target.value })} /></div>
          <div><label className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Monthly Salary (ZAR)</label><Input type="number" value={s.monthlySalary} onChange={e => set({ monthlySalary: Number(e.target.value) })} />
            <p className="text-xs mt-1" style={{ color: "rgba(0,255,255,0.4)" }}>Employee sees daily rate: R{dailyRate.toFixed(2)}/day</p></div>
          <div><label className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Work Hours Per Day</label><Input type="number" min="1" max="12" value={s.workHoursPerDay} onChange={e => set({ workHoursPerDay: Number(e.target.value) })} /></div>
          <div><label className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Break Time (minutes)</label><Input type="number" min="0" max="120" step="5" value={s.breakMinutes} onChange={e => set({ breakMinutes: Number(e.target.value) })} /></div>
          <div><label className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Work Days Per Week</label><Input type="number" min="1" max="7" value={s.workDaysPerWeek} onChange={e => set({ workDaysPerWeek: Number(e.target.value) })} /></div>
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-4" style={{ color: "rgba(255,0,255,0.6)" }}>Security</h3>
        <div className="space-y-3">
          <div><label className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Employer PIN</label><Input value={s.employerPin} onChange={e => set({ employerPin: e.target.value })} /></div>
          <div><label className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Notification Email</label><Input type="email" value={s.employerEmail} onChange={e => set({ employerEmail: e.target.value })} />
            <p className="text-xs mt-1" style={{ color: "rgba(255,180,0,0.4)" }}>Breakage alerts will be sent here</p></div>
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-4" style={{ color: "rgba(255,0,255,0.6)" }}>Manage Chore Times</h3>
        {Object.entries(s.areas).map(([k, a]) => (
          <div key={k} className="mb-4">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2 mb-2">{a.icon} {a.name}</h4>
            <div className="space-y-1">{a.chores.map((ch, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <span className="flex-1" style={{ color: "rgba(255,255,255,0.6)" }}>{ch.name}</span>
                <input type="number" min="5" step="5" className="w-16 px-2 py-1 rounded-lg text-center text-xs"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#0ff" }}
                  value={ch.minutes}
                  onChange={e => {
                    const updated = JSON.parse(JSON.stringify(s.areas));
                    updated[k].chores[i].minutes = Math.max(5, Number(e.target.value));
                    set({ areas: updated });
                  }} />
                <span style={{ color: "rgba(255,255,255,0.3)" }}>min</span>
              </div>
            ))}</div>
          </div>
        ))}
      </Card>
    </div>
  );

  const renderEmplerCalendar = () => {
    const { days, firstDay, year, month } = getMonthDays(s.selectedMonth);
    const mn = new Date(year, month - 1).toLocaleDateString("en-ZA", { month: "long", year: "numeric" });
    const dn = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(<div key={`e${i}`} />);
    for (let d = 1; d <= days; d++) {
      const k = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const w = s.calendarDays[k]?.worked;
      const isT = k === today();
      const leave = s.leaveRequests.find(l => l.date === k && l.status === "approved");
      cells.push(
        <button key={d} onClick={() => toggleWorkDay(k)}
          className="aspect-square rounded-xl text-xs font-medium transition-all flex flex-col items-center justify-center gap-0.5"
          style={{
            background: w ? "rgba(0,255,0,0.2)" : leave ? "rgba(255,180,0,0.1)" : "rgba(255,255,255,0.03)",
            border: `1px solid ${w ? "rgba(0,255,0,0.4)" : leave ? "rgba(255,180,0,0.3)" : "rgba(255,255,255,0.05)"}`,
            color: w ? "#0f0" : leave ? "#fb0" : "rgba(255,255,255,0.5)",
            boxShadow: isT ? "0 0 10px rgba(255,0,255,0.4), inset 0 0 10px rgba(255,0,255,0.1)" : w ? "0 0 8px rgba(0,255,0,0.2)" : "none"
          }}>
          {d}
          {w && <div className="w-1 h-1 rounded-full" style={{ background: "#0f0" }} />}
        </button>
      );
    }
    const sal = calcSalary(s.selectedMonth);
    return (
      <div className="space-y-5">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <button onClick={() => changeMonth(-1)} className="p-2 rounded-xl" style={{ color: "rgba(255,255,255,0.5)" }}><ChevronLeft size={18} /></button>
            <h3 className="font-semibold" style={{ color: "#f0f" }}>{mn}</h3>
            <button onClick={() => changeMonth(1)} className="p-2 rounded-xl" style={{ color: "rgba(255,255,255,0.5)" }}><ChevronRight size={18} /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 mb-2">{dn.map(d => <div key={d} className="text-center text-xs font-medium py-1" style={{ color: "rgba(255,255,255,0.3)" }}>{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-1">{cells}</div>
          <p className="text-xs mt-3 text-center" style={{ color: "rgba(255,255,255,0.25)" }}>Tap to toggle | Green = worked | Yellow = leave</p>
        </Card>
        <Card>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-xl" style={{ background: "rgba(0,255,0,0.06)", border: "1px solid rgba(0,255,0,0.15)" }}>
              <div className="text-lg font-bold" style={{ color: "#0f0" }}>{sal.daysWorked}</div>
              <div className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Days Worked</div>
            </div>
            <div className="p-3 rounded-xl" style={{ background: "rgba(255,0,255,0.06)", border: "1px solid rgba(255,0,255,0.15)" }}>
              <div className="text-lg font-bold" style={{ color: "#f0f" }}>R{sal.salary.toFixed(2)}</div>
              <div className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Salary Owed</div>
            </div>
          </div>
        </Card>
      </div>
    );
  };

  const renderEmplerClockLog = () => (
    <div className="space-y-5">
      <Card>
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(255,0,255,0.6)" }}>Full Clock Log</h3>
        {s.clockLog.length === 0 ? <p className="text-xs text-center py-8" style={{ color: "rgba(255,255,255,0.3)" }}>No entries yet.</p> : (
          <div className="space-y-1.5">{s.clockLog.slice().reverse().map((c, i) => (
            <div key={i} className="flex items-center gap-2 p-2.5 rounded-lg text-xs"
              style={{ background: c.type === "in" ? "rgba(0,255,0,0.04)" : "rgba(255,255,255,0.02)", border: `1px solid ${c.type === "in" ? "rgba(0,255,0,0.1)" : "rgba(255,255,255,0.04)"}` }}>
              {c.type === "in" ? <LogIn size={14} style={{ color: "#0f0" }} /> : <LogOut size={14} style={{ color: "rgba(255,255,255,0.3)" }} />}
              <span className="font-medium text-white">{c.type === "in" ? "Sign In" : "Sign Out"}</span>
              <span className="ml-auto" style={{ color: "rgba(255,255,255,0.3)" }}>{c.date} at {fmt(c.time)}</span>
            </div>
          ))}</div>
        )}
      </Card>
      <Card>
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(255,0,255,0.6)" }}>Daily Records</h3>
        {Object.keys(s.calendarDays).length === 0 ? <p className="text-xs text-center py-4" style={{ color: "rgba(255,255,255,0.3)" }}>No records.</p> : (
          <div className="space-y-2">{Object.entries(s.calendarDays).sort().reverse().map(([k, v]) => (
            <div key={k} className="p-3 rounded-xl text-xs" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="flex justify-between"><span className="font-semibold text-white">{dateDisplay(k)}</span><span style={{ color: "#0f0" }}>{v.hoursWorked}h</span></div>
              <div style={{ color: "rgba(255,255,255,0.3)" }} className="mt-1">{v.signIn} - {v.signOut}{v.choresCompleted != null ? ` | ${v.choresCompleted}/${v.totalChores} chores` : ""}</div>
            </div>
          ))}</div>
        )}
      </Card>
    </div>
  );

  const renderEmplerBreakages = () => (
    <div className="space-y-5">
      <Card>
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(255,180,0,0.6)" }}>Breakage Reports</h3>
        {s.breakages.length === 0 ? <p className="text-xs text-center py-8" style={{ color: "rgba(255,255,255,0.3)" }}>No breakages.</p> : (
          <div className="space-y-3">{s.breakages.slice().reverse().map(b => (
            <div key={b.id} className="p-3 rounded-xl"
              style={{ background: b.status === "pending" ? "rgba(255,180,0,0.05)" : "rgba(255,255,255,0.02)", border: `1px solid ${b.status === "pending" ? "rgba(255,180,0,0.2)" : "rgba(255,255,255,0.06)"}` }}>
              <div className="flex justify-between items-start">
                <p className="text-sm font-medium text-white">{b.text}</p>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                  style={{ background: b.status === "pending" ? "rgba(255,180,0,0.15)" : "rgba(0,255,0,0.15)", color: b.status === "pending" ? "#fb0" : "#0f0" }}>{b.status}</span>
              </div>
              <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.3)" }}>{b.date}</p>
              {b.photos.length > 0 && <div className="flex gap-2 mt-2">{b.photos.map((p, i) => <img key={i} src={p} className="w-20 h-20 object-cover rounded-lg" style={{ border: "1px solid rgba(255,180,0,0.2)" }} />)}</div>}
              {b.status === "pending" && (
                <div className="flex gap-2 mt-3">
                  <Btn small onClick={() => set({ breakages: s.breakages.map(x => x.id === b.id ? { ...x, status: "acknowledged" } : x) })}><CheckCircle size={12} /> Acknowledge</Btn>
                </div>
              )}
            </div>
          ))}</div>
        )}
      </Card>
    </div>
  );

  const renderEmplerLeave = () => (
    <div className="space-y-5">
      <Card>
        <h3 className="font-semibold text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(255,0,255,0.6)" }}>Leave Requests</h3>
        {s.leaveRequests.length === 0 ? <p className="text-xs text-center py-8" style={{ color: "rgba(255,255,255,0.3)" }}>No requests.</p> : (
          <div className="space-y-3">{s.leaveRequests.slice().reverse().map(l => (
            <div key={l.id} className="p-3 rounded-xl"
              style={{ background: l.status === "pending" ? "rgba(255,180,0,0.05)" : l.status === "approved" ? "rgba(0,255,0,0.04)" : "rgba(255,0,0,0.04)", border: `1px solid ${l.status === "pending" ? "rgba(255,180,0,0.2)" : l.status === "approved" ? "rgba(0,255,0,0.15)" : "rgba(255,0,0,0.15)"}` }}>
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-sm font-medium text-white">{l.type === "sick" ? "\u{1F912} Sick" : l.type === "leave" ? "\u{1F3D6} Leave" : "\u{1F468}\u{200D}\u{1F469}\u{200D}\u{1F467} Family"}</span>
                  <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.5)" }}>{dateDisplay(l.date)}</p>
                  {l.note && <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>{l.note}</p>}
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                  style={{ background: l.status === "pending" ? "rgba(255,180,0,0.15)" : l.status === "approved" ? "rgba(0,255,0,0.15)" : "rgba(255,0,0,0.15)", color: l.status === "pending" ? "#fb0" : l.status === "approved" ? "#0f0" : "#f55" }}>
                  {l.status}
                </span>
              </div>
              {l.status === "pending" && (
                <div className="flex gap-2 mt-3">
                  <Btn small onClick={() => set({ leaveRequests: s.leaveRequests.map(x => x.id === l.id ? { ...x, status: "approved" } : x) })}><CheckCircle size={12} /> Approve</Btn>
                  <Btn small variant="danger" onClick={() => set({ leaveRequests: s.leaveRequests.map(x => x.id === l.id ? { ...x, status: "declined" } : x) })}><X size={12} /> Decline</Btn>
                </div>
              )}
            </div>
          ))}</div>
        )}
      </Card>
    </div>
  );

  const tabMap = {
    home: renderEmpHome, chores: renderEmpChores, photos: renderEmpPhotos, breakages: renderEmpBreakages,
    leave: renderEmpLeave, salary: renderEmpSalary, dashboard: renderDashboard, settings: renderEmplerSettings,
    calendar: renderEmplerCalendar, clocklog: renderEmplerClockLog, emp_breakages: renderEmplerBreakages, emp_leave: renderEmplerLeave
  };
  const currentTabs = s.role === "employer" ? emplerTabs : empTabs;
  const accentColor = s.role === "employer" ? "#f0f" : "#0ff";

  return (
    <div className="min-h-screen flex flex-col relative" style={{ maxWidth: 480, margin: "0 auto", background: "linear-gradient(180deg, #080812 0%, #0a0a1a 50%, #0d0815 100%)" }}>
      <LaserBG />
      {s.notifications.map(n => (
        <div key={n.id} className="fixed top-4 left-4 right-4 z-50 p-3 rounded-xl flex items-center gap-2 text-sm font-medium"
          style={{ maxWidth: 460, margin: "0 auto", background: "rgba(0,255,255,0.15)", border: "1px solid rgba(0,255,255,0.3)", color: "#0ff", backdropFilter: "blur(10px)", boxShadow: "0 0 20px rgba(0,255,255,0.2)" }}>
          <Bell size={16} /><span className="flex-1">{n.msg}</span>
          <button onClick={() => set({ notifications: s.notifications.filter(x => x.id !== n.id) })}><X size={16} /></button>
        </div>
      ))}
      <div className="px-5 py-3 flex items-center gap-3 sticky top-0 z-20 backdrop-blur-md"
        style={{ background: "rgba(8,8,18,0.85)", borderBottom: `1px solid ${s.role === "employer" ? "rgba(255,0,255,0.15)" : "rgba(0,255,255,0.15)"}` }}>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg"
          style={{ background: s.role === "employer" ? "rgba(255,0,255,0.15)" : "rgba(0,255,255,0.15)", boxShadow: `0 0 12px ${s.role === "employer" ? "rgba(255,0,255,0.2)" : "rgba(0,255,255,0.2)"}` }}>
          {s.role === "employer" ? "\u{1F512}" : "\u{1F3E0}"}
        </div>
        <div>
          <h1 className="text-base font-bold text-white">HomeKeeper</h1>
          <p className="text-xs" style={{ color: accentColor + "80" }}>{s.role === "employer" ? "Employer Panel" : s.workerName}</p>
        </div>
        <button onClick={() => set({ role: null, currentTab: "home", pinInput: "" })}
          className="ml-auto flex items-center gap-1 text-xs px-2 py-1 rounded-lg"
          style={{ color: "rgba(255,255,255,0.4)", background: "rgba(255,255,255,0.05)" }}>
          <LogOut size={12} /> Switch
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-5 pb-24 relative z-10">
        {tabMap[s.currentTab]?.()}
      </div>
      <div className="fixed bottom-0 left-0 right-0 z-20 backdrop-blur-md"
        style={{ maxWidth: 480, margin: "0 auto", background: "rgba(8,8,18,0.9)", borderTop: `1px solid ${s.role === "employer" ? "rgba(255,0,255,0.1)" : "rgba(0,255,255,0.1)"}` }}>
        <div className="flex justify-around py-2">
          {currentTabs.map(t => {
            const active = s.currentTab === t.id;
            const Icon = t.icon;
            const pending = t.id === "emp_leave" ? s.leaveRequests.filter(l => l.status === "pending").length : t.id === "emp_breakages" ? s.breakages.filter(b => b.status === "pending").length : 0;
            return (
              <button key={t.id} onClick={() => set({ currentTab: t.id })}
                className="flex flex-col items-center gap-0.5 px-1.5 py-1.5 rounded-xl transition-all relative"
                style={{ color: active ? accentColor : "rgba(255,255,255,0.3)" }}>
                <Icon size={17} strokeWidth={active ? 2.5 : 1.5} style={active ? { filter: `drop-shadow(0 0 6px ${accentColor})` } : {}} />
                <span className="font-medium" style={{ fontSize: 10 }}>{t.label}</span>
                {pending > 0 && (
                  <div className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center"
                    style={{ background: "#f00", fontSize: 9, color: "#fff", boxShadow: "0 0 8px rgba(255,0,0,0.5)" }}>
                    {pending}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
