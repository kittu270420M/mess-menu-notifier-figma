import { useState, useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  Home, CalendarDays, Search, Settings, Upload, Bell,
  ChevronLeft, ChevronRight, X, Check, Download,
  FileSpreadsheet, Sparkles, Clock, Sun, Moon,
  RotateCcw, ArrowRight,
} from "lucide-react";
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval,
  isSameDay, isToday, addMonths, subMonths, getDay, parseISO,
} from "date-fns";

// ─── Types ────────────────────────────────────────────────────────────────────

type MealType = "breakfast" | "lunch" | "snacks" | "dinner";
type Tab = "home" | "calendar" | "search" | "settings";
type UploadStep = "upload" | "preview" | "success";

interface MealItem {
  name: string;
  items: string[];
}

interface DayMenu {
  date: string;
  breakfast: MealItem;
  lunch: MealItem;
  snacks: MealItem;
  dinner: MealItem;
}

// ─── Meal Configuration ───────────────────────────────────────────────────────

const MEAL_ORDER: MealType[] = ["breakfast", "lunch", "snacks", "dinner"];

const MEAL_META: Record<MealType, { label: string; emoji: string; start: string; end: string; accent: string; light: string; dark: string }> = {
  breakfast: { label: "Breakfast", emoji: "🌅", start: "07:30", end: "09:30", accent: "#F59E0B", light: "bg-amber-50", dark: "dark:bg-amber-900/20" },
  lunch:     { label: "Lunch",     emoji: "🍛", start: "12:00", end: "14:00", accent: "#22C55E", light: "bg-emerald-50", dark: "dark:bg-emerald-900/20" },
  snacks:    { label: "Snacks",    emoji: "☕", start: "16:30", end: "17:30", accent: "#F97316", light: "bg-orange-50",  dark: "dark:bg-orange-900/20" },
  dinner:    { label: "Dinner",    emoji: "🌙", start: "19:30", end: "21:30", accent: "#6366F1", light: "bg-indigo-50", dark: "dark:bg-indigo-900/20" },
};

const MEAL_TEXT_COLOR: Record<MealType, string> = {
  breakfast: "text-amber-500",
  lunch:     "text-emerald-500",
  snacks:    "text-orange-500",
  dinner:    "text-indigo-500",
};

const MEAL_BG_COLOR: Record<MealType, string> = {
  breakfast: "bg-amber-500",
  lunch:     "bg-emerald-500",
  snacks:    "bg-orange-500",
  dinner:    "bg-indigo-500",
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const BREAKFASTS: MealItem[] = [
  { name: "Idli Sambar",   items: ["Steamed Idli", "Coconut Sambar", "Chutney", "Filter Coffee"] },
  { name: "Masala Dosa",   items: ["Crispy Dosa", "Potato Masala", "Sambar", "Green Chutney"] },
  { name: "Poha",          items: ["Flattened Rice", "Roasted Peanuts", "Coriander", "Ginger Chai"] },
  { name: "Aloo Paratha",  items: ["Stuffed Paratha", "Curd", "Pickle", "Butter", "Chai"] },
  { name: "Upma",          items: ["Semolina Upma", "Cashews", "Mixed Veg", "Coconut Chutney"] },
  { name: "Puri Bhaji",    items: ["Fried Puri", "Aloo Bhaji", "Raita", "Chai"] },
  { name: "Bread & Eggs",  items: ["Multigrain Toast", "Boiled Eggs", "Butter", "Jam", "Juice"] },
];

const LUNCHES: MealItem[] = [
  { name: "Chicken Biryani",     items: ["Basmati Rice", "Raita", "Salan", "Papad", "Pickle"] },
  { name: "Dal Tadka",           items: ["Yellow Dal", "Steamed Rice", "Jeera Rice", "Roti", "Papad"] },
  { name: "Rajma Chawal",        items: ["Kidney Beans Curry", "Rice", "Roti", "Raita", "Salad"] },
  { name: "Paneer Butter Masala",items: ["Paneer Curry", "Butter Naan", "Rice", "Salad"] },
  { name: "Veg Biryani",         items: ["Mixed Veg Biryani", "Raita", "Papad", "Salan"] },
  { name: "Fish Curry",          items: ["Coastal Fish Curry", "Steamed Rice", "Chapati", "Dal"] },
  { name: "Chole Bhature",       items: ["Spiced Chickpeas", "Fried Bhature", "Pickle", "Lassi"] },
];

const SNACKS: MealItem[] = [
  { name: "Samosa & Chai",   items: ["Potato Samosa", "Green Chutney", "Tamarind Sauce", "Chai"] },
  { name: "Pakora Platter",  items: ["Onion Pakora", "Paneer Pakora", "Chutney", "Masala Chai"] },
  { name: "Bread Butter",    items: ["Toasted Bread", "Butter", "Mixed Jam", "Tea"] },
  { name: "Vada Pav",        items: ["Potato Vada", "Pav", "Garlic Chutney", "Tea"] },
  { name: "Dhokla",          items: ["Steamed Dhokla", "Green Chutney", "Tempering", "Chai"] },
  { name: "Biscuits & Tea",  items: ["Assorted Biscuits", "Glucose Biscuits", "Ginger Tea"] },
  { name: "Maggi Noodles",   items: ["Masala Noodles", "Mixed Vegetables", "Egg Option"] },
];

const DINNERS: MealItem[] = [
  { name: "Butter Chicken",      items: ["Murgh Makhani", "Garlic Naan", "Jeera Rice", "Raita"] },
  { name: "Dal Makhani",         items: ["Creamy Black Dal", "Butter Roti", "Jeera Rice", "Salad"] },
  { name: "Egg Curry",           items: ["Boiled Egg Curry", "Chapati", "Rice", "Dal", "Salad"] },
  { name: "Paneer Tikka Masala", items: ["Grilled Paneer", "Butter Roti", "Jeera Rice", "Raita"] },
  { name: "Mutton Curry",        items: ["Slow-cooked Mutton", "Basmati Rice", "Roti", "Salad"] },
  { name: "Mix Veg",             items: ["Seasonal Vegetables", "Dal Fry", "Chapati", "Rice"] },
  { name: "Special Biryani",     items: ["Dum Biryani", "Raita", "Salan", "Salad", "Kheer"] },
];

function buildMenu(): DayMenu[] {
  const menus: DayMenu[] = [];
  const anchor = new Date();
  for (let i = -15; i <= 15; i++) {
    const d = new Date(anchor);
    d.setDate(d.getDate() + i);
    const k = ((i + 15) % 7 + 7) % 7;
    menus.push({
      date: format(d, "yyyy-MM-dd"),
      breakfast: BREAKFASTS[k % BREAKFASTS.length],
      lunch:     LUNCHES[(k + 1) % LUNCHES.length],
      snacks:    SNACKS[(k + 2) % SNACKS.length],
      dinner:    DINNERS[(k + 3) % DINNERS.length],
    });
  }
  return menus;
}

const MENU_DATA = buildMenu();

function getMenuForDate(dateStr: string): DayMenu | undefined {
  return MENU_DATA.find(d => d.date === dateStr);
}

// ─── Utils ────────────────────────────────────────────────────────────────────

function toMins(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function nowMins(d: Date) {
  return d.getHours() * 60 + d.getMinutes();
}

function getCurrentMeal(d: Date): MealType | null {
  const mins = nowMins(d);
  for (const m of MEAL_ORDER) {
    if (mins >= toMins(MEAL_META[m].start) && mins < toMins(MEAL_META[m].end)) return m;
  }
  return null;
}

function getNextMeal(d: Date): { meal: MealType; mins: number } | null {
  const mins = nowMins(d);
  for (const m of MEAL_ORDER) {
    const start = toMins(MEAL_META[m].start);
    if (mins < start) return { meal: m, mins: start - mins };
  }
  return null;
}

function fmtCountdown(m: number) {
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60), rem = m % 60;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}

function greeting(d: Date) {
  const h = d.getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  if (h < 21) return "Good Evening";
  return "Good Night";
}

// ─── Primitives ───────────────────────────────────────────────────────────────

function GlassCard({ children, className = "", onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`backdrop-blur-xl bg-white/60 dark:bg-white/[0.08] border border-white/70 dark:border-white/15 shadow-[0_4px_24px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.6)] rounded-3xl ${onClick ? "cursor-pointer transition-transform active:scale-[0.98]" : ""} ${className}`}
      style={{
        boxShadow: onClick
          ? undefined
          : "0 4px 24px rgba(0,0,0,0.06), 0 1px 0 rgba(255,255,255,0.1) inset",
      }}
    >
      {children}
    </div>
  );
}

function MealBadge({ type, active }: { type: MealType; active?: boolean }) {
  const meta = MEAL_META[type];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
        active
          ? "bg-emerald-500 text-white"
          : `${meta.light} ${meta.dark} ${MEAL_TEXT_COLOR[type]}`
      }`}
    >
      {meta.emoji} {meta.label}
    </span>
  );
}

// ─── Status Bar ───────────────────────────────────────────────────────────────

function StatusBar() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex items-center justify-between px-7 pt-4 pb-2 flex-shrink-0 relative">
      <span className="text-xs font-bold text-gray-800 dark:text-white tabular-nums">{format(now, "h:mm")}</span>
      <div className="flex items-center gap-1.5">
        <div className="flex items-end gap-0.5 h-3">
          {[2, 3, 4, 4].map((h, i) => (
            <div key={i} className="w-[3px] rounded-sm bg-gray-600 dark:bg-white" style={{ height: `${h + i}px` }} />
          ))}
        </div>
        <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
          <rect x="0.5" y="0.5" width="12" height="9" rx="2.5" stroke="currentColor" strokeOpacity="0.6" className="text-gray-600 dark:text-white" />
          <rect x="13" y="3" width="1" height="4" rx="0.5" fill="currentColor" fillOpacity="0.4" className="text-gray-600 dark:text-white" />
          <rect x="1.5" y="1.5" width="8" height="7" rx="1.5" fill="currentColor" className="text-gray-600 dark:text-white" />
        </svg>
      </div>
    </div>
  );
}

// ─── Bottom Nav ───────────────────────────────────────────────────────────────

const NAV = [
  { id: "home" as Tab,     icon: Home,        label: "Home" },
  { id: "calendar" as Tab, icon: CalendarDays, label: "Calendar" },
  { id: "search" as Tab,   icon: Search,      label: "Search" },
  { id: "settings" as Tab, icon: Settings,    label: "Settings" },
];

function BottomNav({ active, onTab }: { active: Tab; onTab: (t: Tab) => void }) {
  return (
    <div className="absolute bottom-5 left-4 right-4 z-40">
      <div className="backdrop-blur-2xl bg-white/75 dark:bg-gray-900/85 border border-white/70 dark:border-white/10 rounded-[28px] shadow-[0_8px_40px_rgba(0,0,0,0.15)] dark:shadow-[0_8px_40px_rgba(0,0,0,0.5)] px-3 py-2.5">
        <div className="flex items-center justify-around">
          {NAV.map(({ id, icon: Icon, label }) => {
            const isActive = id === active;
            return (
              <button key={id} onClick={() => onTab(id)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition-all duration-200 ${isActive ? "text-emerald-500" : "text-gray-400 dark:text-gray-500"}`}>
                <div className={`p-2 rounded-xl transition-all duration-200 ${isActive ? "bg-emerald-500/15 dark:bg-emerald-500/20" : ""}`}>
                  <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className={`text-[9px] font-bold tracking-wide uppercase transition-all duration-200 ${isActive ? "opacity-100 max-h-3" : "opacity-0 max-h-0 overflow-hidden"}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Home Screen ──────────────────────────────────────────────────────────────

function HomeScreen({ darkMode }: { darkMode: boolean }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const todayStr = format(now, "yyyy-MM-dd");
  const todayMenu = getMenuForDate(todayStr);
  const currentMeal = getCurrentMeal(now);
  const nextMeal = getNextMeal(now);
  const heroMeal: MealType = currentMeal ?? (nextMeal?.meal ?? "lunch");
  const heroData = todayMenu?.[heroMeal];
  const heroBg = darkMode
    ? "linear-gradient(145deg, #0d2d1f 0%, #122612 50%, #0c1c10 100%)"
    : "linear-gradient(145deg, #d1fae5 0%, #ecfdf5 50%, #fef9c3 100%)";

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-3 pb-28 space-y-4"
         style={{ scrollbarWidth: "none" }}>
      {/* Greeting row */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-widest">
            {format(now, "EEEE, MMMM d")}
          </p>
          <h1 className="text-[22px] font-bold text-gray-900 dark:text-white leading-tight mt-0.5"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            {greeting(now)} 👋
          </h1>
        </div>
        <button className="w-10 h-10 rounded-2xl backdrop-blur-xl bg-white/60 dark:bg-white/10 border border-white/70 dark:border-white/15 flex items-center justify-center shadow-sm">
          <Bell size={17} className="text-gray-500 dark:text-gray-300" />
        </button>
      </div>

      {/* Hero Card */}
      <div className="relative rounded-[28px] overflow-hidden p-px"
           style={{ background: "linear-gradient(135deg, rgba(34,197,94,0.5) 0%, rgba(245,158,11,0.25) 100%)" }}>
        <div className="rounded-[27px] overflow-hidden" style={{ background: heroBg }}>
          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                currentMeal
                  ? "bg-emerald-500 text-white"
                  : "bg-white/40 dark:bg-white/10 text-emerald-600 dark:text-emerald-300"
              }`}>
                <span>{currentMeal ? "● Now Serving" : "⏱ Up Next"}</span>
              </div>
              <span className="text-3xl leading-none">{MEAL_META[heroMeal].emoji}</span>
            </div>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1 leading-tight"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              {heroData?.name ?? "No menu today"}
            </h2>

            {heroData && (
              <p className="text-sm text-gray-500 dark:text-emerald-200/60 mb-4 leading-relaxed">
                {heroData.items.slice(0, 3).join(" · ")}
                {heroData.items.length > 3 && <span className="text-gray-400"> +{heroData.items.length - 3}</span>}
              </p>
            )}

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <Clock size={13} className="text-emerald-500" />
                {currentMeal ? (
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Ends at {MEAL_META[heroMeal].end}
                  </span>
                ) : nextMeal ? (
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Starts in {fmtCountdown(nextMeal.mins)} · {MEAL_META[nextMeal.meal].start}
                  </span>
                ) : (
                  <span className="text-xs text-gray-400">No more meals today</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Today Timeline pills */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2.5 px-0.5">
          Today's Schedule
        </p>
        <div className="grid grid-cols-4 gap-2">
          {MEAL_ORDER.map(meal => {
            const isActive = meal === currentMeal;
            const meta = MEAL_META[meal];
            const mealData = todayMenu?.[meal];
            return (
              <div key={meal}
                   className={`rounded-2xl p-2.5 text-center transition-all duration-300 ${
                     isActive
                       ? `${MEAL_BG_COLOR[meal]} shadow-lg`
                       : `${meta.light} ${meta.dark} backdrop-blur-sm border border-white/50 dark:border-white/10`
                   }`}>
                <div className="text-xl mb-1 leading-none">{meta.emoji}</div>
                <div className={`text-[9px] font-bold uppercase tracking-wide leading-tight ${isActive ? "text-white" : "text-gray-600 dark:text-gray-300"}`}>
                  {meta.label}
                </div>
                <div className={`text-[9px] mt-0.5 font-medium ${isActive ? "text-white/70" : "text-gray-400"}`}>
                  {meta.start}
                </div>
                {mealData && (
                  <div className={`text-[8px] mt-1 font-semibold leading-tight ${isActive ? "text-white/90" : MEAL_TEXT_COLOR[meal]}`}>
                    {mealData.name.split(" ").slice(0, 2).join(" ")}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Next reminder */}
      {nextMeal && (
        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 dark:bg-emerald-500/20 flex items-center justify-center">
              <Bell size={17} className="text-emerald-500" />
            </div>
            <div className="flex-1">
              <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-wide">Next Reminder</p>
              <p className="text-sm font-bold text-gray-800 dark:text-white mt-0.5">
                {MEAL_META[nextMeal.meal].label} · {fmtCountdown(nextMeal.mins)} away
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-500">{MEAL_META[nextMeal.meal].start}</span>
          </div>
        </GlassCard>
      )}

      {/* Full day breakdown */}
      {todayMenu && (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2.5 px-0.5">
            All Meals
          </p>
          <div className="space-y-2">
            {MEAL_ORDER.map(meal => {
              const isActive = meal === currentMeal;
              const meta = MEAL_META[meal];
              return (
                <GlassCard key={meal} className={`p-4 ${isActive ? "ring-1 ring-emerald-400/40" : ""}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl ${meta.light} ${meta.dark} flex items-center justify-center flex-shrink-0 text-base`}>
                      {meta.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className={`text-[10px] font-bold uppercase ${MEAL_TEXT_COLOR[meal]}`}>{meta.label}</span>
                        <span className="text-[10px] text-gray-400">{meta.start} – {meta.end}</span>
                        {isActive && (
                          <span className="text-[8px] bg-emerald-500 text-white px-1.5 py-0.5 rounded-full font-bold">LIVE</span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-gray-800 dark:text-white truncate">{todayMenu[meal].name}</p>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate mt-0.5">
                        {todayMenu[meal].items.slice(0, 3).join(", ")}
                      </p>
                    </div>
                    <ChevronRight size={15} className="text-gray-300 dark:text-gray-600 flex-shrink-0" />
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      )}

      {!todayMenu && (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
          <div className="text-6xl mb-4">🍽️</div>
          <h3 className="text-lg font-bold text-gray-700 dark:text-gray-200 mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            No menu uploaded yet
          </h3>
          <p className="text-sm text-gray-400 dark:text-gray-500">
            Upload your first Excel menu to get started.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Calendar Screen ──────────────────────────────────────────────────────────

function CalendarScreen() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(new Date());

  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const startPad = getDay(startOfMonth(month));
  const grid = [...Array(startPad).fill(null), ...days];

  const selectedStr = format(selected, "yyyy-MM-dd");
  const selectedMenu = getMenuForDate(selectedStr);
  const isSelectedToday = isToday(selected);

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-3 pb-28" style={{ scrollbarWidth: "none" }}>
      {/* Month nav */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-[22px] font-bold text-gray-900 dark:text-white"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          {format(month, "MMMM yyyy")}
        </h1>
        <div className="flex gap-2">
          {[
            { fn: () => setMonth(subMonths(month, 1)), icon: ChevronLeft },
            { fn: () => setMonth(addMonths(month, 1)), icon: ChevronRight },
          ].map(({ fn, icon: Icon }, i) => (
            <button key={i} onClick={fn}
              className="w-9 h-9 rounded-xl backdrop-blur-xl bg-white/60 dark:bg-white/10 border border-white/70 dark:border-white/15 flex items-center justify-center shadow-sm">
              <Icon size={16} className="text-gray-600 dark:text-gray-300" />
            </button>
          ))}
        </div>
      </div>

      {/* Calendar */}
      <GlassCard className="p-4 mb-4">
        <div className="grid grid-cols-7 mb-2">
          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
            <div key={d} className="text-center text-[10px] font-bold text-gray-400 uppercase tracking-wider py-1">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {grid.map((day, i) => {
            if (!day) return <div key={`p${i}`} />;
            const ds = format(day, "yyyy-MM-dd");
            const hasMeal = !!getMenuForDate(ds);
            const isSel = isSameDay(day, selected);
            const isTod = isToday(day);
            return (
              <button key={ds} onClick={() => setSelected(day)}
                className={`relative w-full aspect-square rounded-xl flex items-center justify-center text-sm font-semibold transition-all duration-150 ${
                  isSel
                    ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30"
                    : isTod
                    ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100/80 dark:hover:bg-white/10"
                }`}>
                {format(day, "d")}
                {hasMeal && !isSel && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-emerald-400 dark:bg-emerald-500" />
                )}
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Selected day meals */}
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2.5 px-0.5">
        {isSelectedToday ? "Today" : format(selected, "EEEE, MMMM d")}
      </p>

      {selectedMenu ? (
        <div className="space-y-2">
          {MEAL_ORDER.map(meal => {
            const meta = MEAL_META[meal];
            const data = selectedMenu[meal];
            return (
              <GlassCard key={meal} className="p-4">
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-xl ${meta.light} ${meta.dark} flex items-center justify-center flex-shrink-0 text-base`}>
                    {meta.emoji}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className={`text-[10px] font-bold uppercase ${MEAL_TEXT_COLOR[meal]}`}>{meta.label}</span>
                      <span className="text-[10px] text-gray-400">{meta.start}–{meta.end}</span>
                    </div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white mb-2">{data.name}</p>
                    <div className="flex flex-wrap gap-1">
                      {data.items.map(item => (
                        <span key={item}
                          className={`text-[9px] px-2 py-0.5 rounded-full font-semibold ${meta.light} ${meta.dark} ${MEAL_TEXT_COLOR[meal]}`}>
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <GlassCard className="p-8 text-center">
          <div className="text-4xl mb-3">📅</div>
          <p className="text-sm font-bold text-gray-600 dark:text-gray-300">No menu for this date</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Upload an Excel file to populate the calendar</p>
        </GlassCard>
      )}
    </div>
  );
}

// ─── Search Screen ────────────────────────────────────────────────────────────

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-emerald-200 dark:bg-emerald-700/50 text-emerald-800 dark:text-emerald-200 rounded-sm not-italic">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
}

function SearchScreen() {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: { date: string; meal: MealType; data: MealItem }[] = [];
    for (const day of MENU_DATA) {
      for (const meal of MEAL_ORDER) {
        const d = day[meal];
        if (d.name.toLowerCase().includes(q) || d.items.some(i => i.toLowerCase().includes(q))) {
          hits.push({ date: day.date, meal, data: d });
          if (hits.length >= 25) break;
        }
      }
      if (hits.length >= 25) break;
    }
    return hits;
  }, [query]);

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-3 pb-28" style={{ scrollbarWidth: "none" }}>
      <h1 className="text-[22px] font-bold text-gray-900 dark:text-white mb-4"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        Search Meals
      </h1>

      {/* Search input */}
      <div className="relative mb-4">
        <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={'Try "biryani", "dal", "samosa"…'}
          className="w-full pl-11 pr-10 py-3.5 rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-white/8 border border-white/70 dark:border-white/15 text-sm text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:ring-2 focus:ring-emerald-400/40 transition-shadow"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        />
        {query && (
          <button onClick={() => setQuery("")}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
            <X size={10} className="text-gray-500 dark:text-gray-400" />
          </button>
        )}
      </div>

      {/* States */}
      {!query.trim() && (
        <div className="flex flex-col items-center justify-center pt-12 text-center">
          <div className="text-5xl mb-4">🔍</div>
          <p className="text-sm font-bold text-gray-600 dark:text-gray-300">Search your mess menu</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Partial matches supported</p>
          <div className="flex flex-wrap gap-2 mt-5 justify-center">
            {["biryani", "paneer", "dal", "dosa"].map(s => (
              <button key={s} onClick={() => setQuery(s)}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {query.trim() && results.length === 0 && (
        <div className="flex flex-col items-center justify-center pt-12 text-center">
          <div className="text-5xl mb-4">😕</div>
          <p className="text-sm font-bold text-gray-600 dark:text-gray-300">No results for "{query}"</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Try a different search term</p>
        </div>
      )}

      {results.length > 0 && (
        <>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2.5 px-0.5">
            {results.length} result{results.length !== 1 ? "s" : ""}
          </p>
          <div className="space-y-2">
            {results.map(({ date, meal, data }, i) => {
              const meta = MEAL_META[meal];
              const dateObj = parseISO(date);
              const tod = isToday(dateObj);
              return (
                <GlassCard key={`${date}-${meal}-${i}`} className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-xl ${meta.light} ${meta.dark} flex items-center justify-center flex-shrink-0 text-base`}>
                      {meta.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className={`text-[10px] font-bold uppercase ${MEAL_TEXT_COLOR[meal]}`}>{meta.label}</span>
                        <span className="text-[10px] text-gray-400">{tod ? "Today" : format(dateObj, "MMM d")}</span>
                      </div>
                      <p className="text-sm font-bold text-gray-800 dark:text-white">
                        <Highlight text={data.name} query={query} />
                      </p>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate mt-0.5">
                        {data.items.join(", ")}
                      </p>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Settings Screen ──────────────────────────────────────────────────────────

function Tile({ icon, bg, label, sub, right, onClick }: {
  icon: ReactNode; bg: string; label: string; sub?: string;
  right?: ReactNode; onClick?: () => void;
}) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-3 w-full px-4 py-3.5 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors rounded-2xl">
      <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-800 dark:text-white">{label}</p>
        {sub && <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
      </div>
      {right !== undefined ? right : <ChevronRight size={15} className="text-gray-300 dark:text-gray-600" />}
    </button>
  );
}

// Liquid Glass Toggle
function Toggle({ on, onToggle }: { on: boolean; onToggle: (e: React.MouseEvent) => void }) {
  return (
    <button
      onClick={onToggle}
      className="relative flex-shrink-0"
      style={{ width: 50, height: 28 }}
    >
      {/* Track */}
      <span
        className="absolute inset-0 rounded-full transition-all duration-300"
        style={{
          background: on
            ? "linear-gradient(135deg, rgba(34,197,94,0.35), rgba(16,185,129,0.25))"
            : "rgba(255,255,255,0.18)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: on
            ? "1px solid rgba(34,197,94,0.45)"
            : "1px solid rgba(255,255,255,0.35)",
          boxShadow: on
            ? "inset 0 1px 4px rgba(34,197,94,0.25), 0 1px 0 rgba(255,255,255,0.15)"
            : "inset 0 1px 3px rgba(0,0,0,0.08), 0 1px 0 rgba(255,255,255,0.2)",
        }}
      />
      {/* Thumb */}
      <span
        className="absolute top-[3px] w-[22px] h-[22px] rounded-full transition-all duration-300"
        style={{
          left: on ? 25 : 3,
          background: on
            ? "linear-gradient(145deg, #22c55e, #16a34a)"
            : "rgba(255,255,255,0.92)",
          backdropFilter: "blur(8px)",
          boxShadow: on
            ? "0 2px 8px rgba(34,197,94,0.5), 0 1px 2px rgba(0,0,0,0.15)"
            : "0 2px 6px rgba(0,0,0,0.18), 0 1px 2px rgba(0,0,0,0.1)",
        }}
      />
    </button>
  );
}

// Per-meal notification card with custom time offset
const OFFSET_OPTIONS = [5, 10, 15, 20, 30, 45, 60];

interface NotifState {
  enabled: boolean;
  minutesBefore: number;
}

function NotificationCard({ meal, state, onChange }: {
  meal: MealType;
  state: NotifState;
  onChange: (s: NotifState) => void;
}) {
  const meta = MEAL_META[meal];
  return (
    <GlassCard className="overflow-hidden">
      {/* Header row */}
      <div className="flex items-center gap-3 px-4 py-3.5">
        <div className={`w-9 h-9 rounded-xl ${meta.light} ${meta.dark} flex items-center justify-center flex-shrink-0 text-base`}>
          {meta.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-800 dark:text-white leading-tight">{meta.label}</p>
          <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
            {state.enabled
              ? `${state.minutesBefore} min before · ${meta.start}`
              : `Reminder off · ${meta.start}`}
          </p>
        </div>
        <Toggle
          on={state.enabled}
          onToggle={e => { e.stopPropagation(); onChange({ ...state, enabled: !state.enabled }); }}
        />
      </div>

      {/* Offset picker — slides in when enabled */}
      {state.enabled && (
        <div
          className="border-t border-black/[0.04] dark:border-white/[0.05] px-4 py-3"
          style={{
            background: "rgba(255,255,255,0.25)",
            backdropFilter: "blur(8px)",
          }}
        >
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
            Notify me before
          </p>
          <div className="flex gap-1.5 flex-wrap">
            {OFFSET_OPTIONS.map(mins => {
              const active = state.minutesBefore === mins;
              return (
                <button
                  key={mins}
                  onClick={() => onChange({ ...state, minutesBefore: mins })}
                  className="transition-all duration-200"
                  style={{
                    padding: "5px 12px",
                    borderRadius: 20,
                    fontSize: 11,
                    fontWeight: 700,
                    background: active
                      ? "linear-gradient(135deg, rgba(34,197,94,0.3), rgba(16,185,129,0.2))"
                      : "rgba(255,255,255,0.35)",
                    backdropFilter: "blur(10px)",
                    WebkitBackdropFilter: "blur(10px)",
                    border: active
                      ? "1px solid rgba(34,197,94,0.5)"
                      : "1px solid rgba(255,255,255,0.45)",
                    color: active ? "#16a34a" : "#6B7280",
                    boxShadow: active
                      ? "0 2px 8px rgba(34,197,94,0.2)"
                      : "0 1px 3px rgba(0,0,0,0.06)",
                  }}
                >
                  {mins}m
                </button>
              );
            })}
          </div>
        </div>
      )}
    </GlassCard>
  );
}

function SettingsScreen({ darkMode, setDarkMode, onUpload }: {
  darkMode: boolean; setDarkMode: (v: boolean) => void; onUpload: () => void;
}) {
  const [notifs, setNotifs] = useState<Record<MealType, NotifState>>({
    breakfast: { enabled: true,  minutesBefore: 15 },
    lunch:     { enabled: true,  minutesBefore: 10 },
    snacks:    { enabled: false, minutesBefore: 10 },
    dinner:    { enabled: true,  minutesBefore: 20 },
  });

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-3 pb-28" style={{ scrollbarWidth: "none" }}>
      <h1 className="text-[22px] font-bold text-gray-900 dark:text-white mb-5"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        Settings
      </h1>

      {/* Appearance */}
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2 px-1">Appearance</p>
      <GlassCard className="mb-4 overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${darkMode ? "bg-indigo-500" : "bg-amber-400"}`}>
            {darkMode ? <Moon size={16} className="text-white" /> : <Sun size={16} className="text-white" />}
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-gray-800 dark:text-white">Dark Mode</p>
            <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">{darkMode ? "Dark theme active" : "Light theme active"}</p>
          </div>
          <Toggle on={darkMode} onToggle={e => { e.stopPropagation(); setDarkMode(!darkMode); }} />
        </div>
      </GlassCard>

      {/* Meal Reminders */}
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2 px-1">Meal Reminders</p>
      <div className="space-y-2 mb-4">
        {MEAL_ORDER.map(meal => (
          <NotificationCard
            key={meal}
            meal={meal}
            state={notifs[meal]}
            onChange={s => setNotifs(prev => ({ ...prev, [meal]: s }))}
          />
        ))}
      </div>

      {/* Menu management */}
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2 px-1">Menu</p>
      <GlassCard className="mb-4 overflow-hidden">
        {[
          { icon: <Download size={16} className="text-white" />, bg: "bg-blue-500", label: "Download Sample Template", sub: "Excel file with required columns" },
          { icon: <FileSpreadsheet size={16} className="text-white" />, bg: "bg-emerald-500", label: "Import New Excel", sub: "Replaces existing menu", action: onUpload },
          { icon: <RotateCcw size={16} className="text-white" />, bg: "bg-orange-400", label: "Regenerate Notifications", sub: "Re-schedule all reminders" },
        ].map(({ icon, bg, label, sub, action }, i, arr) => (
          <div key={label} className={i < arr.length - 1 ? "border-b border-black/[0.04] dark:border-white/[0.04]" : ""}>
            <Tile icon={icon} bg={bg} label={label} sub={sub} onClick={action} />
          </div>
        ))}
      </GlassCard>

      {/* About */}
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2 px-1">About</p>
      <GlassCard className="mb-6 overflow-hidden">
        <Tile
          icon={<Sparkles size={16} className="text-white" />}
          bg="bg-purple-500"
          label="Mess Menu Notifier"
          sub="Version 1.0.0 · No cloud, no login"
        />
      </GlassCard>

      <p className="text-center text-[10px] text-gray-300 dark:text-gray-700 pb-2">
        Everything stored locally on your device
      </p>
    </div>
  );
}

// ─── Upload Modal ─────────────────────────────────────────────────────────────

function UploadModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<UploadStep>("upload");
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewDays = MENU_DATA.slice(14, 18);

  const handleFileSelect = (file: File | null) => {
    if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      setFileName(file.name);
      setStep("preview");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    handleFileSelect(file);
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={step === "success" ? undefined : onClose} />
      <div className="relative bg-white dark:bg-[#111827] rounded-t-[32px] shadow-2xl z-10 transition-all duration-300">
        {/* Handle */}
        <div className="w-10 h-1 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mt-4 mb-2" />

        {step === "upload" && (
          <div className="p-5 pb-10">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  Import Menu
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">Upload Excel file (.xlsx)</p>
              </div>
              <button onClick={onClose}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                <X size={15} className="text-gray-500 dark:text-gray-400" />
              </button>
            </div>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
              className="hidden"
            />

            <div
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={handleBrowseClick}
              className={`border-2 border-dashed rounded-3xl p-8 text-center transition-all duration-200 cursor-pointer ${
                dragging
                  ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20"
                  : "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50"
              }`}>
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-4">
                <FileSpreadsheet size={26} className="text-emerald-500" />
              </div>
              <p className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-1">Drop your Excel file here</p>
              <p className="text-xs text-gray-400 mb-5">or tap to browse files</p>
              <button
                onClick={(e) => { e.stopPropagation(); handleBrowseClick(); }}
                className="px-6 py-2.5 bg-emerald-500 text-white text-sm font-bold rounded-2xl shadow-lg shadow-emerald-500/25 active:scale-95 transition-transform">
                Browse Files
              </button>
            </div>

            <button className="w-full mt-4 py-3 flex items-center justify-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 font-semibold">
              <Download size={14} />
              Download Sample Template
            </button>
          </div>
        )}

        {step === "preview" && (
          <div className="p-5 pb-10">
            <div className="flex items-center gap-3 mb-5">
              <button onClick={() => setStep("upload")}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                <ChevronLeft size={15} className="text-gray-500 dark:text-gray-400" />
              </button>
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  Preview
                </h2>
                <p className="text-xs text-gray-400">{fileName || "menu_july_2026.xlsx"} · 31 days</p>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800/70 rounded-2xl p-4 mb-4 space-y-1 max-h-44 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
              {previewDays.map(day => (
                <div key={day.date} className="flex items-center gap-3 py-2 border-b border-gray-100 dark:border-gray-700/50 last:border-0">
                  <div className="w-12 text-center flex-shrink-0">
                    <p className="text-[9px] text-gray-400 uppercase font-bold">{format(parseISO(day.date), "EEE")}</p>
                    <p className="text-base font-bold text-gray-800 dark:text-white">{format(parseISO(day.date), "d")}</p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-gray-600 dark:text-gray-300 truncate">🌅 {day.breakfast.name}</p>
                    <p className="text-[11px] text-gray-600 dark:text-gray-300 truncate">🍛 {day.lunch.name}</p>
                    <p className="text-[11px] text-gray-600 dark:text-gray-300 truncate">🌙 {day.dinner.name}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl px-4 py-3 mb-4 flex items-center gap-2">
              <Check size={14} className="text-emerald-500 flex-shrink-0" />
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">31 days parsed · All required columns found</p>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep("upload")}
                className="flex-1 py-3.5 rounded-2xl border-2 border-gray-200 dark:border-gray-700 text-sm font-bold text-gray-600 dark:text-gray-300">
                Change File
              </button>
              <button onClick={() => setStep("success")}
                className="flex-1 py-3.5 rounded-2xl bg-emerald-500 text-white text-sm font-bold shadow-lg shadow-emerald-500/25 active:scale-95 transition-transform">
                Import & Replace
              </button>
            </div>
          </div>
        )}

        {step === "success" && (
          <div className="p-5 pb-10 text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-5 shadow-xl shadow-emerald-500/35">
              <Check size={36} className="text-white" strokeWidth={2.5} />
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1.5"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Menu Imported!
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">31 days · 124 meals loaded</p>
            <div className="flex items-center justify-center gap-1.5 mb-7">
              <span className="text-xs text-emerald-500 font-bold">✓</span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">124 notifications scheduled</span>
            </div>
            <button onClick={onClose}
              className="w-full py-3.5 rounded-2xl bg-emerald-500 text-white text-sm font-bold shadow-lg shadow-emerald-500/25">
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── App Root ─────────────────────────────────────────────────────────────────

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [dark, setDark] = useState(false);
  const [showUpload, setShowUpload] = useState(false);

  // Wallpaper gradient behind phone
  const wallpaper = dark
    ? "radial-gradient(ellipse at 30% 20%, #0d2d1f 0%, #05090e 60%, #0a0d14 100%)"
    : "radial-gradient(ellipse at 30% 20%, #bbf7d0 0%, #dbeafe 50%, #fef9c3 100%)";

  // App background inside phone — subtle gradient for depth
  const appBg = dark 
    ? "linear-gradient(180deg, #0A0E13 0%, #0D1117 50%, #0A0E13 100%)"
    : "#F7F8FA";

  return (
    <div
      className="min-h-screen flex items-center justify-center relative"
      style={{ background: wallpaper, fontFamily: "'DM Sans', sans-serif" }}>

      {/* Desktop label + subtle brand */}
      <div className="absolute top-6 left-8 flex items-center gap-2 z-10">
        <div className="w-7 h-7 rounded-xl bg-emerald-500 flex items-center justify-center text-white text-xs font-bold shadow-md">M</div>
        <span className="text-sm font-bold text-gray-600 dark:text-gray-300" style={{ color: dark ? "#9CA3AF" : "#4B5563" }}>
          Mess Menu Notifier
        </span>
      </div>

      {/* Phone frame */}
      <div className="relative select-none" style={{ width: 393, height: 852 }}>

        {/* Outer body */}
        <div className="absolute inset-0 rounded-[54px]"
             style={{ background: dark ? "#1c1c2e" : "#2c2c2c", boxShadow: "0 40px 120px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)" }} />

        {/* Inner bezel */}
        <div className="absolute inset-[2px] rounded-[52px]"
             style={{ background: dark ? "#111118" : "#1a1a1a" }} />

        {/* Screen area */}
        <div className="absolute inset-[10px] rounded-[44px] overflow-hidden"
             style={{ background: appBg }}>

          {/* Dynamic island */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 w-28 h-7 bg-black rounded-full shadow-inner" />

          {/* App content wrapper */}
          <div className={`h-full flex flex-col relative ${dark ? "dark" : ""}`}
               style={{ background: appBg }}>

            {/* Status Bar */}
            <StatusBar />

            {/* Screens */}
            <div className="flex-1 overflow-hidden relative flex flex-col">
              {tab === "home"     && <HomeScreen darkMode={dark} />}
              {tab === "calendar" && <CalendarScreen />}
              {tab === "search"   && <SearchScreen />}
              {tab === "settings" && <SettingsScreen darkMode={dark} setDarkMode={setDark} onUpload={() => setShowUpload(true)} />}
            </div>

            {/* Bottom nav */}
            <BottomNav active={tab} onTab={setTab} />

            {/* FAB */}
            {!showUpload && (
              <button
                onClick={() => setShowUpload(true)}
                className="absolute right-5 bottom-[104px] w-14 h-14 rounded-[20px] bg-emerald-500 flex items-center justify-center shadow-xl shadow-emerald-500/40 z-30 active:scale-90 transition-transform duration-150"
                style={{ boxShadow: "0 8px 28px rgba(34,197,94,0.45)" }}>
                <Upload size={22} className="text-white" />
              </button>
            )}

            {/* Upload Modal */}
            {showUpload && <UploadModal onClose={() => setShowUpload(false)} />}

            {/* Home indicator */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-24 h-1 rounded-full bg-gray-400/40 dark:bg-white/20 z-20" />
          </div>
        </div>

        {/* Hardware buttons */}
        {/* Power */}
        <div className="absolute right-[-4px] top-36 w-1 h-16 rounded-r-full"
             style={{ background: dark ? "#2a2a3e" : "#1a1a1a" }} />
        {/* Volume up */}
        <div className="absolute left-[-4px] top-28 w-1 h-12 rounded-l-full"
             style={{ background: dark ? "#2a2a3e" : "#1a1a1a" }} />
        {/* Volume down */}
        <div className="absolute left-[-4px] top-44 w-1 h-12 rounded-l-full"
             style={{ background: dark ? "#2a2a3e" : "#1a1a1a" }} />
      </div>

      {/* Caption - positioned outside phone */}
      <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-[11px] font-medium z-10"
         style={{ color: dark ? "#374151" : "#9CA3AF" }}>
        Mess Menu Notifier · Personal · No login · No cloud
      </p>
    </div>
  );
}