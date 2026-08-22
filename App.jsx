import React, { useState, useEffect } from "react";
import {
  Camera,
  Plus,
  Trash2,
  AlertTriangle,
  ChefHat,
  ShoppingCart,
  Package,
  Loader2,
  X,
  Sparkles,
  CalendarDays,
  ListChecks,
  BookOpen,
  Leaf,
  Users,
  Minus,
  Flame,
  Settings2,
  Check,
  Trash,
} from "lucide-react";

// ---------- Palette ----------
// Neutral base + a real spread of hues, so colour carries meaning
// (category, urgency, section) instead of everything being green/beige.
const COLORS = {
  bg: "#F6F6FB",
  paper: "#FFFFFF",
  ink: "#262338",
  sub: "#6E6B85",
  border: "#E7E5F1",

  primary: "#22A559",
  primaryDark: "#0F7A3D",
  primaryDarkest: "#0B5C2D",
  primarySoft: "#D6F5E1",
  primaryTint: "#EAFBF1",

  red: "#EF4444",
  redBg: "#FDE4E2",
  redText: "#B4211A",

  amber: "#F5A524",
  amberBg: "#FEF1D6",
  amberText: "#93500B",

  blue: "#3B82F6",
  blueBg: "#DEEBFF",
  blueText: "#1D4ED8",

  teal: "#14B8A6",
  tealBg: "#DAF6F2",
  tealText: "#0F766E",

  purple: "#8B5CF6",
  purpleBg: "#EDE5FE",
  purpleText: "#6D28D9",

  pink: "#EC4899",
  pinkBg: "#FCE0EF",
  pinkText: "#BE185D",

  orange: "#FB923C",
  orangeBg: "#FFE9D6",
  orangeText: "#C2410C",

  gray: "#9C99AE",
  grayBg: "#EFEEF5",
};

const HUES = {
  green: { solid: COLORS.primary, bg: COLORS.primaryTint, softBg: COLORS.primarySoft, text: COLORS.primaryDarkest },
  blue: { solid: COLORS.blue, bg: COLORS.blueBg, softBg: COLORS.blueBg, text: COLORS.blueText },
  coral: { solid: COLORS.red, bg: COLORS.redBg, softBg: COLORS.redBg, text: COLORS.redText },
  amber: { solid: COLORS.amber, bg: COLORS.amberBg, softBg: COLORS.amberBg, text: COLORS.amberText },
  teal: { solid: COLORS.teal, bg: COLORS.tealBg, softBg: COLORS.tealBg, text: COLORS.tealText },
  purple: { solid: COLORS.purple, bg: COLORS.purpleBg, softBg: COLORS.purpleBg, text: COLORS.purpleText },
  pink: { solid: COLORS.pink, bg: COLORS.pinkBg, softBg: COLORS.pinkBg, text: COLORS.pinkText },
  orange: { solid: COLORS.orange, bg: COLORS.orangeBg, softBg: COLORS.orangeBg, text: COLORS.orangeText },
  gray: { solid: COLORS.gray, bg: COLORS.grayBg, softBg: COLORS.grayBg, text: COLORS.sub },
};

const CATEGORY_META = {
  Produce: { emoji: "🥦", hue: "green" },
  Dairy: { emoji: "🧀", hue: "blue" },
  "Meat & Poultry": { emoji: "🍗", hue: "coral" },
  "Grains & Bakery": { emoji: "🍞", hue: "amber" },
  Frozen: { emoji: "🧊", hue: "teal" },
  "Canned & Jarred": { emoji: "🥫", hue: "purple" },
  Condiments: { emoji: "🧂", hue: "pink" },
  Snacks: { emoji: "🍪", hue: "orange" },
  Other: { emoji: "📦", hue: "gray" },
};

const CATEGORIES = Object.keys(CATEGORY_META);
const UNITS = ["pcs", "g", "kg", "ml", "L", "oz", "lb", "cup", "dozen", "pack"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_HUES = ["coral", "amber", "green", "teal", "blue", "purple", "pink"];
const RECIPE_HUES = ["coral", "teal", "purple", "amber"];
const RECIPE_EMOJI = ["🍲", "🥗", "🍛", "🍜", "🥘", "🍝"];
const DIETARY_TAGS = [
  "Vegetarian",
  "Vegan",
  "Gluten-free",
  "Dairy-free",
  "Nut-free",
  "Halal",
  "Kosher",
  "Pescatarian",
  "Low-carb",
];

function catMeta(category) {
  return CATEGORY_META[category] || CATEGORY_META.Other;
}

function daysUntil(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(dateStr + "T00:00:00");
  return Math.round((exp - today) / 86400000);
}

function urgency(days) {
  if (days < 0) return { label: `Expired ${Math.abs(days)}d ago`, ...HUES.coral };
  if (days === 0) return { label: "Use today", ...HUES.coral };
  if (days <= 2) return { label: `${days}d left`, ...HUES.coral };
  if (days <= 5) return { label: `${days}d left`, ...HUES.amber };
  return { label: `${days}d left`, ...HUES.green };
}

function safeJsonParse(text) {
  let clean = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start !== -1 && end !== -1) clean = clean.slice(start, end + 1);
  return JSON.parse(clean);
}

function dietaryClause(dietary) {
  const parts = [];
  if (dietary.tags?.length) parts.push(dietary.tags.join(", "));
  if (dietary.notes?.trim()) parts.push(dietary.notes.trim());
  if (!parts.length) return "";
  return ` These recipes MUST strictly follow the following dietary requirements: ${parts.join(
    "; "
  )}. Do not include any ingredient that conflicts with these requirements.`;
}

async function callClaude(prompt, system) {
  // Goes to our own Express server (server/index.js), which holds the
  // real Anthropic API key and forwards the request. The API key never
  // ships to the browser this way.
  const response = await fetch("/api/claude", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, system }),
  });
  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error || `Request failed (${response.status})`);
  }
  const data = await response.json();
  return data.text || "";
}

function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="12" fill="#FFFFFF" />
      <path
        d="M17 14h14l1.4 4.2a2 2 0 01-1.9 2.6H17.5a2 2 0 01-1.9-2.6L17 14z"
        fill={COLORS.primarySoft}
        stroke={COLORS.primaryDark}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M16.5 20.8h15v10.7a3 3 0 01-3 3h-9a3 3 0 01-3-3V20.8z"
        fill={COLORS.primary}
        stroke={COLORS.primaryDarkest}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M14.5 26.5h19" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <circle cx="24" cy="26.5" r="1.6" fill="#FFFFFF" />
    </svg>
  );
}

function Stamp({ days }) {
  const u = urgency(days);
  return (
    <div
      style={{ color: u.text, background: u.bg, border: `1.5px dashed ${u.solid}`, fontFamily: "Georgia, serif" }}
      className="text-xs font-bold uppercase tracking-wide px-2 py-1 rounded whitespace-nowrap"
    >
      {u.label}
    </div>
  );
}

function CategoryBadge({ category }) {
  const meta = catMeta(category);
  const h = HUES[meta.hue];
  return (
    <span
      style={{ background: h.bg, color: h.text }}
      className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
    >
      <span>{meta.emoji}</span>
      {category}
    </span>
  );
}

function RecipeCard({ recipe: r, hue, emoji, badge, onLog, logged }) {
  const ingredients = r.ingredients || [];
  const n = r.nutrition || {};
  const hasNutrition = n.calories || n.protein || n.carbs || n.fat;
  return (
    <div style={{ background: COLORS.paper, borderColor: COLORS.border }} className="border rounded-xl overflow-hidden shadow-sm">
      <div style={{ background: hue.solid }} className="px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl flex-shrink-0">{emoji}</span>
          <p style={{ fontFamily: "Georgia, serif" }} className="font-bold text-base text-white truncate">
            {r.title}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {badge && (
            <span style={{ background: "rgba(255,255,255,0.25)" }} className="text-white text-xs font-semibold px-2 py-0.5 rounded-full">
              {badge}
            </span>
          )}
          {r.time && (
            <span style={{ color: "rgba(255,255,255,0.9)" }} className="text-xs">
              {r.time}
            </span>
          )}
        </div>
      </div>

      <div className="p-4">
        {r.description && (
          <p style={{ color: COLORS.sub }} className="text-sm mb-3">
            {r.description}
          </p>
        )}

        {hasNutrition && (
          <div className="flex flex-wrap gap-2 mb-4">
            {n.calories && (
              <span
                style={{ background: HUES.orange.bg, color: HUES.orange.text }}
                className="flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full"
              >
                <Flame size={12} />
                {n.calories} kcal{r.servings ? " / serving" : ""}
              </span>
            )}
            {n.protein && (
              <span style={{ background: HUES.blue.bg, color: HUES.blue.text }} className="text-xs font-semibold px-2 py-1 rounded-full">
                Protein {n.protein}
              </span>
            )}
            {n.carbs && (
              <span style={{ background: HUES.amber.bg, color: HUES.amber.text }} className="text-xs font-semibold px-2 py-1 rounded-full">
                Carbs {n.carbs}
              </span>
            )}
            {n.fat && (
              <span style={{ background: HUES.pink.bg, color: HUES.pink.text }} className="text-xs font-semibold px-2 py-1 rounded-full">
                Fat {n.fat}
              </span>
            )}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <ListChecks size={15} style={{ color: hue.text }} />
              <p style={{ color: hue.text }} className="text-xs font-bold uppercase tracking-wide">
                Ingredients
              </p>
            </div>
            <ul className="flex flex-col gap-1.5">
              {ingredients.map((ing, i2) => (
                <li
                  key={i2}
                  className="flex items-center justify-between gap-2 text-sm rounded-md px-2 py-1"
                  style={{ background: ing.fromPantry ? hue.bg : COLORS.bg }}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {ing.fromPantry && <Leaf size={12} style={{ color: hue.text, flexShrink: 0 }} />}
                    <span className="truncate">{ing.name}</span>
                  </span>
                  <span style={{ color: COLORS.sub }} className="text-xs flex-shrink-0">
                    {ing.quantity}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <BookOpen size={15} style={{ color: hue.text }} />
              <p style={{ color: hue.text }} className="text-xs font-bold uppercase tracking-wide">
                Method
              </p>
            </div>
            <ol className="flex flex-col gap-2">
              {(r.instructions || []).map((step, i3) => (
                <li key={i3} className="flex gap-2 text-sm">
                  <span
                    style={{ background: hue.solid }}
                    className="flex-shrink-0 w-5 h-5 rounded-full text-white text-xs font-bold flex items-center justify-center mt-0.5"
                  >
                    {i3 + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {onLog && (
          <button
            onClick={onLog}
            disabled={logged}
            style={{ background: logged ? COLORS.border : hue.solid, color: logged ? COLORS.sub : "#fff" }}
            className="flex items-center gap-1.5 mt-4 px-3 py-1.5 rounded-md text-xs font-semibold disabled:opacity-70"
          >
            {logged ? <Check size={13} /> : <Flame size={13} />}
            {logged ? "Logged" : "Log this meal"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pantry");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category: "Produce",
    quantity: "1",
    unit: "pcs",
    expiry: "",
  });

  const [mealPlan, setMealPlan] = useState({});
  const [mealInputs, setMealInputs] = useState({});
  const [mealServingsInputs, setMealServingsInputs] = useState({});
  const [servings, setServings] = useState(2);

  const [recipesState, setRecipesState] = useState({ loading: false, error: null, data: null });
  const [shoppingState, setShoppingState] = useState({ loading: false, error: null, data: null });
  const [weeklyRecipesState, setWeeklyRecipesState] = useState({ loading: false, error: null, data: null });
  const [checked, setChecked] = useState({});

  const [dietary, setDietary] = useState({ tags: [], notes: "" });
  const [showDietary, setShowDietary] = useState(false);

  const todayKey = new Date().toISOString().slice(0, 10);
  const [logByDate, setLogByDate] = useState({});
  const [logInput, setLogInput] = useState({ name: "", calories: "" });
  const [loggedKeys, setLoggedKeys] = useState({});

  useEffect(() => {
    (async () => {
      let loadedItems = [];
      try {
        const r = await window.storage.get("pantry-items");
        if (r) loadedItems = JSON.parse(r.value);
      } catch (e) {}
      setItems(loadedItems);

      let loadedPlan = {};
      try {
        const r = await window.storage.get("meal-plan");
        if (r) loadedPlan = JSON.parse(r.value);
      } catch (e) {}
      const init = {};
      DAYS.forEach((d) => {
        const raw = loadedPlan[d] || [];
        init[d] = raw.map((m) =>
          typeof m === "string"
            ? { id: Date.now().toString(36) + Math.random().toString(36).slice(2), text: m, servings: 2 }
            : m
        );
      });
      setMealPlan(init);

      try {
        const r = await window.storage.get("household-servings");
        if (r) setServings(JSON.parse(r.value));
      } catch (e) {}

      try {
        const r = await window.storage.get("dietary-preferences");
        if (r) setDietary(JSON.parse(r.value));
      } catch (e) {}

      try {
        const r = await window.storage.get("daily-log");
        if (r) setLogByDate(JSON.parse(r.value));
      } catch (e) {}

      setLoading(false);
    })();
  }, []);

  async function persistItems(next) {
    setItems(next);
    try {
      await window.storage.set("pantry-items", JSON.stringify(next));
    } catch (e) {}
  }

  async function persistPlan(next) {
    setMealPlan(next);
    try {
      await window.storage.set("meal-plan", JSON.stringify(next));
    } catch (e) {}
  }

  async function updateServings(next) {
    const clamped = Math.max(1, Math.min(20, next));
    setServings(clamped);
    try {
      await window.storage.set("household-servings", JSON.stringify(clamped));
    } catch (e) {}
  }

  async function persistDietary(next) {
    setDietary(next);
    try {
      await window.storage.set("dietary-preferences", JSON.stringify(next));
    } catch (e) {}
  }

  function toggleDietaryTag(tag) {
    const has = dietary.tags.includes(tag);
    const nextTags = has ? dietary.tags.filter((t) => t !== tag) : [...dietary.tags, tag];
    persistDietary({ ...dietary, tags: nextTags });
  }

  async function persistLog(next) {
    setLogByDate(next);
    try {
      await window.storage.set("daily-log", JSON.stringify(next));
    } catch (e) {}
  }

  function addLogEntry(name, calories) {
    const cleanName = (name || "").trim();
    const cleanCalories = Math.max(0, parseInt(calories, 10) || 0);
    if (!cleanName || !cleanCalories) return;
    const entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2), name: cleanName, calories: cleanCalories };
    const todayEntries = logByDate[todayKey] || [];
    persistLog({ ...logByDate, [todayKey]: [...todayEntries, entry] });
  }

  function removeLogEntry(id) {
    const todayEntries = (logByDate[todayKey] || []).filter((e) => e.id !== id);
    persistLog({ ...logByDate, [todayKey]: todayEntries });
  }

  function logRecipe(recipe, key) {
    const calories = recipe.nutrition?.calories;
    if (!calories) return;
    addLogEntry(recipe.title, calories);
    setLoggedKeys((p) => ({ ...p, [key]: true }));
  }

  function handleAddItem() {
    if (!form.name.trim() || !form.expiry) return;
    const item = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      name: form.name.trim(),
      category: form.category,
      quantity: form.quantity || "1",
      unit: form.unit,
      expiry: form.expiry,
    };
    persistItems([...items, item]);
    setForm({ name: "", category: "Produce", quantity: "1", unit: "pcs", expiry: "" });
    setShowAdd(false);
  }

  function removeItem(id) {
    persistItems(items.filter((i) => i.id !== id));
  }

  function addMeal(day) {
    const text = (mealInputs[day] || "").trim();
    if (!text) return;
    const servingsForMeal = Math.max(1, Math.min(20, parseInt(mealServingsInputs[day], 10) || 2));
    const meal = { id: Date.now().toString(36) + Math.random().toString(36).slice(2), text, servings: servingsForMeal };
    const next = { ...mealPlan, [day]: [...(mealPlan[day] || []), meal] };
    persistPlan(next);
    setMealInputs((p) => ({ ...p, [day]: "" }));
  }

  function removeMeal(day, idx) {
    const next = { ...mealPlan, [day]: mealPlan[day].filter((_, i) => i !== idx) };
    persistPlan(next);
  }

  const sorted = [...items].sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry));
  const reminders = sorted.filter((i) => daysUntil(i.expiry) <= 3);
  const expiringSoon = sorted.filter((i) => daysUntil(i.expiry) <= 5);
  const totalMeals = DAYS.reduce((n, d) => n + (mealPlan[d]?.length || 0), 0);
  const todayEntries = logByDate[todayKey] || [];
  const todayCalories = todayEntries.reduce((sum, e) => sum + (e.calories || 0), 0);

  async function fetchRecipes() {
    setRecipesState({ loading: true, error: null, data: null });
    try {
      const list = expiringSoon.map((i) => `${i.quantity} ${i.unit} ${i.name}`).join(", ");
      const prompt = `These pantry ingredients are about to expire: ${list}. Suggest 3 simple, realistic recipes that primarily use them, to help avoid food waste. Scale every recipe to serve ${servings} people.${dietaryClause(
        dietary
      )} For each recipe give a full ingredient list with quantities sized for ${servings} servings (mark which ones come from the expiring pantry items above with fromPantry:true, and any additional ingredients the cook would need with fromPantry:false), separate step-by-step method instructions, and estimated nutrition PER SERVING (calories as a plain number, protein/carbs/fat as short strings like "18g"). Respond with ONLY valid JSON matching this exact shape, no markdown fences, no extra text: {"recipes":[{"title":"","time":"","description":"","ingredients":[{"name":"","quantity":"","fromPantry":true}],"instructions":["",""],"nutrition":{"calories":0,"protein":"","carbs":"","fat":""}}]}`;
      const text = await callClaude(
        prompt,
        "You are a home-cooking assistant that helps reduce food waste. You always respond with strictly valid JSON and nothing else."
      );
      const parsed = safeJsonParse(text);
      setRecipesState({ loading: false, error: null, data: parsed.recipes || [] });
    } catch (e) {
      setRecipesState({ loading: false, error: "Couldn't get recipe ideas. Try again.", data: null });
    }
  }

  async function fetchShoppingList() {
    setShoppingState({ loading: true, error: null, data: null });
    setChecked({});
    try {
      const mealsByDay = {};
      DAYS.forEach((d) => {
        if (mealPlan[d]?.length) {
          mealsByDay[d] = mealPlan[d].map((m) => ({ meal: m.text, servings: m.servings }));
        }
      });
      const pantrySummary = items.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(", ") || "none";
      const prompt = `This week's planned meals by day, each with the number of people it needs to serve: ${JSON.stringify(
        mealsByDay
      )}. Items already in the pantry: ${pantrySummary}. Work out the ingredients and exact quantities needed to cook all these meals at their specified serving sizes, and subtract what's already in the pantry so the list only includes what still needs to be bought. Respond with ONLY valid JSON matching this exact shape, no markdown fences, no extra text: {"shoppingList":[{"category":"","items":[{"name":"","quantity":"","note":""}]}]}`;
      const text = await callClaude(
        prompt,
        "You are a meal-planning assistant that builds accurate, consolidated grocery shopping lists. You always respond with strictly valid JSON and nothing else."
      );
      const parsed = safeJsonParse(text);
      setShoppingState({ loading: false, error: null, data: parsed.shoppingList || [] });
    } catch (e) {
      setShoppingState({ loading: false, error: "Couldn't build the shopping list. Try again.", data: null });
    }
  }

  async function fetchWeeklyRecipes() {
    setWeeklyRecipesState({ loading: true, error: null, data: null });
    try {
      const mealsList = [];
      DAYS.forEach((d) => {
        (mealPlan[d] || []).forEach((m) => mealsList.push({ day: d, meal: m.text, servings: m.servings }));
      });
      const pantrySummary = items.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(", ") || "none";
      const prompt = `Here is a week's meal plan, one entry per planned meal with the day, meal name, and number of people it needs to serve: ${JSON.stringify(
        mealsList
      )}. Items already in the pantry: ${pantrySummary}.${dietaryClause(
        dietary
      )} Write a full recipe for each planned meal, scaled to its own serving size. For each recipe give a full ingredient list with quantities (mark ones already in the pantry above with fromPantry:true, others with fromPantry:false), separate step-by-step method instructions, and estimated nutrition PER SERVING (calories as a plain number, protein/carbs/fat as short strings like "18g"). Respond with ONLY valid JSON matching this exact shape, no markdown fences, no extra text: {"recipes":[{"day":"","title":"","time":"","servings":2,"description":"","ingredients":[{"name":"","quantity":"","fromPantry":true}],"instructions":["",""],"nutrition":{"calories":0,"protein":"","carbs":"","fat":""}}]}`;
      const text = await callClaude(
        prompt,
        "You are a home-cooking assistant that turns a weekly meal plan into full, easy-to-follow recipes. You always respond with strictly valid JSON and nothing else."
      );
      const parsed = safeJsonParse(text);
      setWeeklyRecipesState({ loading: false, error: null, data: parsed.recipes || [] });
    } catch (e) {
      setWeeklyRecipesState({ loading: false, error: "Couldn't get recipes for this week's meals. Try again.", data: null });
    }
  }

  const tabs = [
    { id: "pantry", label: "Pantry", icon: Package, hue: "green" },
    { id: "recipes", label: "Use it up", icon: ChefHat, hue: "purple" },
    { id: "planner", label: "This week", icon: CalendarDays, hue: "blue" },
    { id: "log", label: "Today's log", icon: Flame, hue: "orange" },
  ];

  function shoppingCategoryHue(category) {
    const found = Object.keys(CATEGORY_META).find((c) => c.toLowerCase() === (category || "").toLowerCase());
    return found ? CATEGORY_META[found].hue : "gray";
  }

  return (
    <div style={{ background: COLORS.bg, color: COLORS.ink, minHeight: "100%" }} className="w-full min-h-screen">
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Header banner */}
        <div
          style={{ background: `linear-gradient(120deg, ${COLORS.primaryDark} 0%, ${COLORS.teal} 60%, ${COLORS.blue} 130%)` }}
          className="rounded-2xl px-5 py-4 mb-5 flex items-center justify-between gap-3 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div style={{ background: "rgba(255,255,255,0.18)" }} className="rounded-xl p-1.5">
              <Logo size={36} />
            </div>
            <div>
              <h1 style={{ fontFamily: "Georgia, serif" }} className="text-2xl font-bold text-white tracking-wide">
                ScanSnack
              </h1>
              <p style={{ color: "rgba(255,255,255,0.85)" }} className="text-sm">
                Track what's fresh. Waste nothing. 🍅🥑🧀
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setShowDietary((v) => !v)}
              style={{ background: "rgba(255,255,255,0.16)", color: "#fff" }}
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full"
            >
              <Settings2 size={13} />
              Dietary needs
              {dietary.tags.length > 0 && (
                <span style={{ background: COLORS.orange }} className="text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {dietary.tags.length}
                </span>
              )}
            </button>
            <div
              style={{ background: "rgba(255,255,255,0.16)" }}
              className="hidden sm:flex flex-col items-end rounded-lg px-3 py-1.5 text-xs"
            >
              <span className="font-semibold text-white">
                {items.length} item{items.length === 1 ? "" : "s"}
              </span>
              <span style={{ color: reminders.length ? "#FFD7D2" : "rgba(255,255,255,0.85)" }}>
                {reminders.length} expiring soon
              </span>
            </div>
          </div>
        </div>

        {showDietary && (
          <div style={{ background: COLORS.paper, borderColor: COLORS.border }} className="border rounded-lg p-4 mb-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold" style={{ color: COLORS.ink }}>
                Dietary requirements
              </p>
              <button onClick={() => setShowDietary(false)} style={{ color: COLORS.sub }}>
                <X size={16} />
              </button>
            </div>
            <p style={{ color: COLORS.sub }} className="text-xs mb-2">
              Applied to every recipe ScanSnack generates for you.
            </p>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {DIETARY_TAGS.map((tag) => {
                const active = dietary.tags.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() => toggleDietaryTag(tag)}
                    style={{
                      background: active ? HUES.orange.solid : HUES.orange.bg,
                      color: active ? "#fff" : HUES.orange.text,
                    }}
                    className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full"
                  >
                    {active && <Check size={11} />}
                    {tag}
                  </button>
                );
              })}
            </div>
            <input
              placeholder="Other allergies or notes (e.g. no shellfish, low sodium)"
              value={dietary.notes}
              onChange={(e) => persistDietary({ ...dietary, notes: e.target.value })}
              style={{ borderColor: COLORS.border }}
              className="w-full border rounded-md px-2.5 py-1.5 text-sm"
            />
          </div>
        )}

        <div className="flex flex-wrap gap-2 mb-5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            const h = HUES[t.hue];
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  color: active ? "#fff" : h.text,
                  background: active ? h.solid : h.bg,
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-full transition-colors"
              >
                <Icon size={15} />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === "pantry" && (
          <div>
            {reminders.length > 0 && (
              <div
                style={{ background: COLORS.redBg, borderColor: COLORS.red }}
                className="flex items-start gap-2 border rounded-lg px-3 py-2.5 mb-4 text-sm"
              >
                <AlertTriangle size={17} style={{ color: COLORS.redText, marginTop: 2, flexShrink: 0 }} />
                <span style={{ color: COLORS.redText }}>
                  <strong>{reminders.length}</strong> item{reminders.length === 1 ? "" : "s"} need
                  {reminders.length === 1 ? "s" : ""} using up in the next 3 days:{" "}
                  {reminders.map((i) => i.name).join(", ")}.
                </span>
              </div>
            )}

            {!showAdd ? (
              <button
                onClick={() => setShowAdd(true)}
                style={{ background: COLORS.primary, color: "#fff" }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold mb-5 hover:opacity-90 shadow-sm"
              >
                <Camera size={16} />
                Scan / add item
              </button>
            ) : (
              <div
                style={{ background: COLORS.paper, borderColor: COLORS.border }}
                className="border rounded-lg p-4 mb-5 shadow-sm"
              >
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold" style={{ color: COLORS.primaryDark }}>
                    Add a pantry item
                  </p>
                  <button onClick={() => setShowAdd(false)} style={{ color: COLORS.sub }}>
                    <X size={16} />
                  </button>
                </div>
                <p style={{ color: COLORS.sub }} className="text-xs mb-3">
                  Camera scanning isn't available in this preview — enter the product and expiry date below.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                  <input
                    placeholder="Product name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    style={{ borderColor: COLORS.border }}
                    className="col-span-2 sm:col-span-2 border rounded-md px-2 py-1.5 text-sm"
                  />
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    style={{ borderColor: COLORS.border }}
                    className="border rounded-md px-2 py-1.5 text-sm col-span-2 sm:col-span-1"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c}>
                        {catMeta(c).emoji} {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={form.expiry}
                    onChange={(e) => setForm({ ...form, expiry: e.target.value })}
                    style={{ borderColor: COLORS.border }}
                    className="border rounded-md px-2 py-1.5 text-sm col-span-2 sm:col-span-1"
                  />
                  <input
                    placeholder="Qty"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    style={{ borderColor: COLORS.border }}
                    className="border rounded-md px-2 py-1.5 text-sm"
                  />
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    style={{ borderColor: COLORS.border }}
                    className="border rounded-md px-2 py-1.5 text-sm"
                  >
                    {UNITS.map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={handleAddItem}
                  disabled={!form.name.trim() || !form.expiry}
                  style={{
                    background: !form.name.trim() || !form.expiry ? COLORS.border : COLORS.primary,
                    color: !form.name.trim() || !form.expiry ? COLORS.sub : "#fff",
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-semibold"
                >
                  <Plus size={15} />
                  Add to pantry
                </button>
              </div>
            )}

            {loading ? (
              <p style={{ color: COLORS.sub }} className="text-sm">
                Loading...
              </p>
            ) : sorted.length === 0 ? (
              <div style={{ borderColor: COLORS.border, color: COLORS.sub }} className="border border-dashed rounded-lg p-8 text-center text-sm">
                Your pantry is empty. Add your first item above.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {sorted.map((item) => {
                  const meta = catMeta(item.category);
                  const h = HUES[meta.hue];
                  return (
                    <div
                      key={item.id}
                      style={{ background: COLORS.paper, borderColor: COLORS.border }}
                      className="flex items-center justify-between gap-3 border rounded-lg px-3 py-2.5 shadow-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          style={{ background: h.bg }}
                          className="flex items-center justify-center rounded-full w-9 h-9 text-lg flex-shrink-0"
                        >
                          {meta.emoji}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{item.name}</p>
                          <p style={{ color: COLORS.sub }} className="text-xs">
                            {item.quantity} {item.unit} &middot; {item.category}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Stamp days={daysUntil(item.expiry)} />
                        <button onClick={() => removeItem(item.id)} style={{ color: COLORS.sub }} title="Remove">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === "recipes" && (
          <div>
            {expiringSoon.length === 0 ? (
              <div style={{ borderColor: COLORS.border, color: COLORS.sub }} className="border border-dashed rounded-lg p-8 text-center text-sm">
                Nothing expiring soon — nice work! Add pantry items with expiry dates to get recipe ideas here.
              </div>
            ) : (
              <>
                <div
                  style={{ background: HUES.purple.bg, borderColor: COLORS.purple }}
                  className="border rounded-lg p-3 mb-4"
                >
                  <p style={{ color: HUES.purple.text }} className="text-xs mb-2 font-medium">
                    Ingredients to use up soon:
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {expiringSoon.map((i) => (
                      <CategoryBadge key={i.id} category={i.category} />
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <button
                      onClick={fetchRecipes}
                      disabled={recipesState.loading}
                      style={{ background: COLORS.purple, color: "#fff" }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-semibold hover:opacity-90 disabled:opacity-60 shadow-sm"
                    >
                      {recipesState.loading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                      {recipesState.loading ? "Thinking..." : "Get recipe ideas"}
                    </button>
                    <div className="flex items-center gap-2 bg-white rounded-full pl-3 pr-1.5 py-1" style={{ border: `1px solid ${COLORS.purple}` }}>
                      <Users size={14} style={{ color: HUES.purple.text }} />
                      <span style={{ color: HUES.purple.text }} className="text-xs font-medium">
                        Cooking for
                      </span>
                      <button
                        onClick={() => updateServings(servings - 1)}
                        style={{ background: HUES.purple.bg, color: HUES.purple.text }}
                        className="w-6 h-6 rounded-full flex items-center justify-center"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-sm font-bold w-4 text-center" style={{ color: COLORS.ink }}>
                        {servings}
                      </span>
                      <button
                        onClick={() => updateServings(servings + 1)}
                        style={{ background: COLORS.purple, color: "#fff" }}
                        className="w-6 h-6 rounded-full flex items-center justify-center"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                </div>

                {recipesState.error && (
                  <p style={{ color: COLORS.redText }} className="text-sm mb-3">
                    {recipesState.error}
                  </p>
                )}

                {recipesState.data && (
                  <div className="flex flex-col gap-4">
                    {recipesState.data.map((r, idx) => {
                      const hue = HUES[RECIPE_HUES[idx % RECIPE_HUES.length]];
                      const emoji = RECIPE_EMOJI[idx % RECIPE_EMOJI.length];
                      return (
                        <RecipeCard
                          key={idx}
                          recipe={r}
                          hue={hue}
                          emoji={emoji}
                          onLog={() => logRecipe(r, `recipes-${idx}`)}
                          logged={!!loggedKeys[`recipes-${idx}`]}
                        />
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tab === "planner" && (
          <div>
            <div className="grid sm:grid-cols-2 gap-3 mb-5">
              {DAYS.map((day, di) => {
                const hue = HUES[DAY_HUES[di % DAY_HUES.length]];
                return (
                  <div key={day} style={{ background: hue.bg, borderColor: hue.solid }} className="border rounded-lg p-3">
                    <p style={{ color: hue.text, fontFamily: "Georgia, serif" }} className="font-bold text-sm mb-2">
                      {day}
                    </p>
                    <div className="flex flex-col gap-1 mb-2">
                      {(mealPlan[day] || []).map((meal, idx) => (
                        <div key={meal.id || idx} className="flex items-center justify-between gap-2 text-sm bg-white/60 rounded px-2 py-1">
                          <span className="truncate">{meal.text}</span>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <span
                              style={{ background: hue.solid }}
                              className="flex items-center gap-0.5 text-white text-[11px] font-semibold px-1.5 py-0.5 rounded-full"
                            >
                              <Users size={10} />
                              {meal.servings}
                            </span>
                            <button onClick={() => removeMeal(day, idx)} style={{ color: COLORS.sub }}>
                              <X size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                      {(mealPlan[day] || []).length === 0 && (
                        <p style={{ color: COLORS.sub }} className="text-xs italic">
                          No meals planned
                        </p>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        placeholder="Add a meal"
                        value={mealInputs[day] || ""}
                        onChange={(e) => setMealInputs((p) => ({ ...p, [day]: e.target.value }))}
                        onKeyDown={(e) => e.key === "Enter" && addMeal(day)}
                        style={{ borderColor: hue.solid }}
                        className="flex-1 min-w-0 border rounded-md px-2 py-1 text-sm bg-white"
                      />
                      <div className="flex items-center gap-0.5 flex-shrink-0" title="People eating this meal">
                        <Users size={13} style={{ color: hue.text }} />
                        <input
                          type="number"
                          min="1"
                          max="20"
                          placeholder="2"
                          value={mealServingsInputs[day] ?? ""}
                          onChange={(e) => setMealServingsInputs((p) => ({ ...p, [day]: e.target.value }))}
                          onKeyDown={(e) => e.key === "Enter" && addMeal(day)}
                          style={{ borderColor: hue.solid }}
                          className="w-11 border rounded-md px-1 py-1 text-sm bg-white text-center"
                        />
                      </div>
                      <button onClick={() => addMeal(day)} style={{ background: hue.solid, color: "#fff" }} className="rounded-md px-2 flex-shrink-0">
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              <button
                onClick={fetchShoppingList}
                disabled={totalMeals === 0 || shoppingState.loading}
                style={{
                  background: totalMeals === 0 ? COLORS.border : COLORS.blue,
                  color: totalMeals === 0 ? COLORS.sub : "#fff",
                }}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-60 shadow-sm"
              >
                {shoppingState.loading ? <Loader2 size={16} className="animate-spin" /> : <ShoppingCart size={16} />}
                {shoppingState.loading ? "Building list..." : "Generate shopping list"}
              </button>
              <button
                onClick={fetchWeeklyRecipes}
                disabled={totalMeals === 0 || weeklyRecipesState.loading}
                style={{
                  background: totalMeals === 0 ? COLORS.border : COLORS.teal,
                  color: totalMeals === 0 ? COLORS.sub : "#fff",
                }}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-60 shadow-sm"
              >
                {weeklyRecipesState.loading ? <Loader2 size={16} className="animate-spin" /> : <ChefHat size={16} />}
                {weeklyRecipesState.loading ? "Writing recipes..." : "Get recipes for this week"}
              </button>
            </div>

            {totalMeals === 0 && (
              <p style={{ color: COLORS.sub }} className="text-sm mb-4">
                Add some meals to the week first.
              </p>
            )}

            {weeklyRecipesState.error && (
              <p style={{ color: COLORS.redText }} className="text-sm mb-3">
                {weeklyRecipesState.error}
              </p>
            )}

            {weeklyRecipesState.data && (
              <div className="flex flex-col gap-4 mb-6">
                {weeklyRecipesState.data.map((r, idx) => {
                  const hue = HUES[RECIPE_HUES[idx % RECIPE_HUES.length]];
                  const emoji = RECIPE_EMOJI[idx % RECIPE_EMOJI.length];
                  return (
                    <RecipeCard
                      key={idx}
                      recipe={r}
                      hue={hue}
                      emoji={emoji}
                      badge={r.day}
                      onLog={() => logRecipe(r, `weekly-${idx}`)}
                      logged={!!loggedKeys[`weekly-${idx}`]}
                    />
                  );
                })}
              </div>
            )}

            {shoppingState.error && (
              <p style={{ color: COLORS.redText }} className="text-sm mb-3">
                {shoppingState.error}
              </p>
            )}

            {shoppingState.data && (
              <div className="flex flex-col gap-3">
                {shoppingState.data.map((group, gi) => {
                  const hue = HUES[shoppingCategoryHue(group.category)];
                  const emoji = catMeta(
                    Object.keys(CATEGORY_META).find((c) => c.toLowerCase() === (group.category || "").toLowerCase()) || "Other"
                  ).emoji;
                  return (
                    <div key={gi} style={{ background: COLORS.paper, borderColor: COLORS.border }} className="border rounded-lg p-4 shadow-sm">
                      <p style={{ color: hue.text, fontFamily: "Georgia, serif" }} className="font-bold text-sm mb-2 flex items-center gap-1.5">
                        <span>{emoji}</span>
                        {group.category}
                      </p>
                      <div className="flex flex-col gap-1.5">
                        {(group.items || []).map((it, ii) => {
                          const key = `${gi}-${ii}`;
                          const isChecked = !!checked[key];
                          return (
                            <label key={ii} className="flex items-center gap-2 text-sm cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => setChecked((p) => ({ ...p, [key]: !p[key] }))}
                              />
                              <span style={{ textDecoration: isChecked ? "line-through" : "none", color: isChecked ? COLORS.sub : COLORS.ink }}>
                                {it.name} &mdash; {it.quantity}
                                {it.note ? ` (${it.note})` : ""}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === "log" && (
          <div>
            <div
              style={{ background: `linear-gradient(120deg, ${COLORS.orange} 0%, ${COLORS.pink} 130%)` }}
              className="rounded-xl px-5 py-4 mb-5 flex items-center justify-between shadow-sm"
            >
              <div>
                <p style={{ color: "rgba(255,255,255,0.85)" }} className="text-xs font-medium mb-0.5">
                  Today &middot;{" "}
                  {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
                </p>
                <p style={{ fontFamily: "Georgia, serif" }} className="text-3xl font-bold text-white">
                  {todayCalories} kcal
                </p>
              </div>
              <Flame size={40} style={{ color: "rgba(255,255,255,0.5)" }} />
            </div>

            <div style={{ background: COLORS.paper, borderColor: COLORS.border }} className="border rounded-lg p-4 mb-4 shadow-sm">
              <p className="text-sm font-semibold mb-3" style={{ color: COLORS.ink }}>
                Log a meal
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  placeholder="What did you eat?"
                  value={logInput.name}
                  onChange={(e) => setLogInput((p) => ({ ...p, name: e.target.value }))}
                  style={{ borderColor: COLORS.border }}
                  className="flex-1 min-w-0 border rounded-md px-2.5 py-1.5 text-sm"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Calories"
                  value={logInput.calories}
                  onChange={(e) => setLogInput((p) => ({ ...p, calories: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      addLogEntry(logInput.name, logInput.calories);
                      setLogInput({ name: "", calories: "" });
                    }
                  }}
                  style={{ borderColor: COLORS.border }}
                  className="w-full sm:w-28 border rounded-md px-2.5 py-1.5 text-sm"
                />
                <button
                  onClick={() => {
                    addLogEntry(logInput.name, logInput.calories);
                    setLogInput({ name: "", calories: "" });
                  }}
                  disabled={!logInput.name.trim() || !logInput.calories}
                  style={{
                    background: !logInput.name.trim() || !logInput.calories ? COLORS.border : COLORS.orange,
                    color: !logInput.name.trim() || !logInput.calories ? COLORS.sub : "#fff",
                  }}
                  className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-semibold flex-shrink-0"
                >
                  <Plus size={15} />
                  Add
                </button>
              </div>
              <p style={{ color: COLORS.sub }} className="text-xs mt-2">
                Tip: recipes generated in "Use it up" and "This week" have a "Log this meal" button that fills this in automatically.
              </p>
            </div>

            {todayEntries.length === 0 ? (
              <div style={{ borderColor: COLORS.border, color: COLORS.sub }} className="border border-dashed rounded-lg p-8 text-center text-sm">
                Nothing logged yet today. Add a meal above, or log one straight from a recipe.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {todayEntries.map((e) => (
                  <div
                    key={e.id}
                    style={{ background: COLORS.paper, borderColor: COLORS.border }}
                    className="flex items-center justify-between gap-3 border rounded-lg px-3 py-2.5 shadow-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div style={{ background: HUES.orange.bg }} className="flex items-center justify-center rounded-full w-9 h-9 flex-shrink-0">
                        <Flame size={16} style={{ color: HUES.orange.text }} />
                      </div>
                      <p className="text-sm font-semibold truncate">{e.name}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span style={{ color: HUES.orange.text }} className="text-sm font-bold">
                        {e.calories} kcal
                      </span>
                      <button onClick={() => removeLogEntry(e.id)} style={{ color: COLORS.sub }} title="Remove">
                        <Trash size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
