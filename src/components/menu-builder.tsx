"use client";

import {
  CheckCircle2,
  Clock,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { AdminRestaurantInfo } from "./admin-dashboard";

export type CategoryDTO = {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
};

export type VariantDTO = {
  id?: string;
  name: string;
  priceDelta: string;
  isAvailable: boolean;
};

export type MenuItemDTO = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  ingredients: string;
  allergens: string;
  tags: string;
  price: string;
  imageUrl: string | null;
  isAvailable: boolean;
  defaultPrepMins: number;
  sortOrder: number;
  variants: VariantDTO[];
};

async function resizeImageToWebpDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const maxWidth = 520;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unsupported"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/webp", 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function MenuBuilder({
  restaurant,
  initialCategories,
  initialItems,
}: {
  userName: string;
  restaurant: AdminRestaurantInfo;
  initialCategories: CategoryDTO[];
  initialItems: MenuItemDTO[];
  supportSession?: { impersonatorName: string };
}) {
  const [categories, setCategories] = useState<CategoryDTO[]>(initialCategories);
  const [items, setItems] = useState<MenuItemDTO[]>(initialItems);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("ALL");
  const [availabilityFilter, setAvailabilityFilter] = useState<
    "ALL" | "AVAILABLE" | "OUT_OF_STOCK"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Category creation
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);

  // Dish modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formCategoryId, setFormCategoryId] = useState("");
  const [formName, setFormName] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formPrepMins, setFormPrepMins] = useState("15");
  const [formDescription, setFormDescription] = useState("");
  const [formIngredients, setFormIngredients] = useState("");
  const [formAllergens, setFormAllergens] = useState("");
  const [formTags, setFormTags] = useState("");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [formVariants, setFormVariants] = useState<
    { name: string; priceDelta: string }[]
  >([]);
  const [savingItem, setSavingItem] = useState(false);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(c.id, c.name);
    }
    return map;
  }, [categories]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (
        selectedCategoryId !== "ALL" &&
        item.categoryId !== selectedCategoryId
      ) {
        return false;
      }
      if (availabilityFilter === "AVAILABLE" && !item.isAvailable) {
        return false;
      }
      if (availabilityFilter === "OUT_OF_STOCK" && item.isAvailable) {
        return false;
      }
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.ingredients.toLowerCase().includes(q) &&
        !item.tags.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, selectedCategoryId, availabilityFilter, searchQuery]);

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2) {
      setError("Category name must be at least 2 characters.");
      return;
    }
    setAddingCategory(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.category) {
        setError(data.error || "Could not create category.");
        return;
      }
      setCategories((prev) => [...prev, data.category]);
      setNewCategoryName("");
    } catch {
      setError("Network error while creating category. Please try again.");
    } finally {
      setAddingCategory(false);
    }
  }

  async function handleDeleteCategory(category: CategoryDTO) {
    const count = items.filter((i) => i.categoryId === category.id).length;
    const confirmed = window.confirm(
      count > 0
        ? `Delete "${category.name}" and its ${count} menu item(s)?`
        : `Delete category "${category.name}"?`,
    );
    if (!confirmed) return;

    const res = await fetch(`/api/admin/categories/${category.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== category.id));
      setItems((prev) => prev.filter((i) => i.categoryId !== category.id));
      if (selectedCategoryId === category.id) {
        setSelectedCategoryId("ALL");
      }
    }
  }

  function openNewDishModal() {
    if (categories.length === 0) {
      setError("Please create at least one category before adding a dish.");
      return;
    }
    setError(null);
    setEditingItemId(null);
    setFormCategoryId(
      selectedCategoryId !== "ALL" ? selectedCategoryId : categories[0].id,
    );
    setFormName("");
    setFormPrice("");
    setFormPrepMins("15");
    setFormDescription("");
    setFormIngredients("");
    setFormAllergens("");
    setFormTags("");
    setFormImageUrl("");
    setFormVariants([]);
    setModalOpen(true);
  }

  function openEditDishModal(item: MenuItemDTO) {
    setError(null);
    setEditingItemId(item.id);
    setFormCategoryId(item.categoryId);
    setFormName(item.name);
    setFormPrice(String(Number(item.price)));
    setFormPrepMins(String(item.defaultPrepMins));
    setFormDescription(item.description);
    setFormIngredients(item.ingredients);
    setFormAllergens(item.allergens);
    setFormTags(item.tags);
    setFormImageUrl(item.imageUrl || "");
    setFormVariants(
      item.variants.map((v) => ({
        name: v.name,
        priceDelta: String(Number(v.priceDelta)),
      })),
    );
    setModalOpen(true);
  }

  async function handleImageFileUpload(
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToWebpDataUrl(file);
      setFormImageUrl(dataUrl);
    } catch {
      setError("Failed to process image file. Try another image or paste a URL.");
    }
  }

  async function handleSaveDish(e: React.FormEvent) {
    e.preventDefault();
    setSavingItem(true);
    setError(null);

    const payload = {
      categoryId: formCategoryId,
      name: formName,
      price: Number(formPrice),
      defaultPrepMins: Number(formPrepMins) || 15,
      description: formDescription,
      ingredients: formIngredients,
      allergens: formAllergens,
      tags: formTags,
      imageUrl: formImageUrl.trim() || null,
      variants: formVariants
        .filter((v) => v.name.trim())
        .map((v) => ({
          name: v.name.trim(),
          priceDelta: Number(v.priceDelta) || 0,
        })),
    };

    try {
      const url = editingItemId
        ? `/api/admin/menu-items/${editingItemId}`
        : "/api/admin/menu-items";
      const method = editingItemId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save dish.");
        return;
      }

      if (editingItemId) {
        setItems((prev) =>
          prev.map((i) => (i.id === editingItemId ? data.item : i)),
        );
      } else {
        setItems((prev) => [...prev, data.item]);
      }
      setModalOpen(false);
    } finally {
      setSavingItem(false);
    }
  }

  async function toggleAvailability(item: MenuItemDTO) {
    const res = await fetch(`/api/admin/menu-items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !item.isAvailable }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems((prev) => prev.map((i) => (i.id === item.id ? data.item : i)));
    }
  }

  async function handleDeleteItem(item: MenuItemDTO) {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    const res = await fetch(`/api/admin/menu-items/${item.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== item.id));
    }
  }

  return (
    <div
      className="min-h-screen bg-transparent"
      style={
        {
          "--restaurant-accent": restaurant.accentColor,
          "--accent-primary": restaurant.accentColor,
        } as React.CSSProperties
      }
    >
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8 pb-24 md:pb-10 md:pl-28">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[#1C211E]">
              Menu Builder
            </h2>
            <p className="text-xs text-[#5F665E]">
              Manage categories, dish ingredients, variants, and real-time stock
            </p>
          </div>
          <button
            type="button"
            onClick={openNewDishModal}
            className="btn-tactile-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            Add Dish
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="surface-card rounded-2xl p-5 lg:col-span-4">
            <h3 className="text-sm font-semibold text-[#1C211E]">Categories</h3>
            <form onSubmit={handleAddCategory} className="mt-3 flex gap-2">
              <input
                type="text"
                minLength={2}
                maxLength={50}
                required
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g. Starters, Biryani"
                className="w-full rounded-lg border border-[#E1DED4] bg-[#F6F5F1] px-3 py-2 text-sm text-[#1C211E] outline-none focus:border-[#2F5D46]"
              />
              <button
                type="submit"
                disabled={addingCategory}
                style={{ backgroundColor: restaurant.accentColor }}
                className="btn-lift shrink-0 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold text-[#F6F5F1] hover:brightness-95 disabled:opacity-50"
              >
                {addingCategory ? "Adding..." : "Add"}
              </button>
            </form>

            <div className="mt-4 space-y-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategoryId("ALL")}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                  selectedCategoryId === "ALL"
                    ? "bg-orange-50 text-orange-700"
                    : "text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <span>All Categories</span>
                <span className="text-xs text-zinc-500">{items.length}</span>
              </button>

              {categories.map((cat) => {
                const count = items.filter((i) => i.categoryId === cat.id).length;
                return (
                  <div
                    key={cat.id}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm transition ${
                      selectedCategoryId === cat.id
                        ? "bg-orange-50 text-orange-700"
                        : "text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className="flex flex-1 items-center justify-between text-left font-medium"
                    >
                      <span>{cat.name}</span>
                      <span className="mr-2 text-xs text-zinc-400">{count}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      aria-label={`Delete ${cat.name}`}
                      className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </aside>

          <section className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dishes, ingredients, or tags..."
                  className="w-full rounded-lg border border-zinc-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-orange-500"
                />
              </div>

              <select
                value={availabilityFilter}
                onChange={(e) =>
                  setAvailabilityFilter(
                    e.target.value as "ALL" | "AVAILABLE" | "OUT_OF_STOCK",
                  )
                }
                className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700"
              >
                <option value="ALL">All Stock Status</option>
                <option value="AVAILABLE">Available Only</option>
                <option value="OUT_OF_STOCK">Out of Stock</option>
              </select>
            </div>

            {filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
                <UtensilsCrossed className="mx-auto h-8 w-8 text-zinc-400" />
                <p className="mt-3 text-sm font-semibold text-zinc-900">
                  No menu items found
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Create a category and click &ldquo;Add Dish&rdquo; to populate your
                  digital menu.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-4 transition sm:flex-row sm:items-center ${
                      item.isAvailable
                        ? "border-zinc-200"
                        : "border-zinc-200 bg-zinc-50/70 opacity-85"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-20 w-20 shrink-0 rounded-xl border border-zinc-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-orange-50 text-orange-600">
                          <UtensilsCrossed className="h-6 w-6" />
                        </div>
                      )}

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-base font-bold text-zinc-900">
                            {item.name}
                          </h4>
                          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                            {categoryMap.get(item.categoryId) || "Menu"}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                            <Clock className="h-3 w-3" />
                            {item.defaultPrepMins}m
                          </span>
                        </div>

                        {item.description && (
                          <p className="text-xs text-zinc-600">
                            {item.description}
                          </p>
                        )}

                        {item.ingredients && (
                          <p className="text-xs text-zinc-500">
                            <span className="font-semibold text-zinc-700">
                              Ingredients:
                            </span>{" "}
                            {item.ingredients}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-sm font-bold text-orange-600">
                            ৳{Number(item.price).toFixed(0)}
                          </span>
                          {item.variants.map((v, idx) => (
                            <span
                              key={v.id || idx}
                              className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-700"
                            >
                              {v.name}{" "}
                              {Number(v.priceDelta) > 0
                                ? `+৳${Number(v.priceDelta).toFixed(0)}`
                                : ""}
                            </span>
                          ))}
                          {item.tags &&
                            item.tags
                              .split(",")
                              .map((t) => t.trim())
                              .filter(Boolean)
                              .map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800"
                                >
                                  {tag}
                                </span>
                              ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                      <button
                        type="button"
                        onClick={() => toggleAvailability(item)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          item.isAvailable
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        }`}
                      >
                        {item.isAvailable ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Available
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3.5 w-3.5" />
                            Out of Stock
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditDishModal(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item)}
                          aria-label={`Delete ${item.name}`}
                          className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-lg font-bold text-zinc-900">
                {editingItemId ? "Edit Dish" : "Add New Dish"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Category
                  </label>
                  <select
                    required
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Dish Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Kacchi Biryani"
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Base Price (৳ BDT)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    step="1"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="380"
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Default Prep Time (mins)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={formPrepMins}
                    onChange={(e) => setFormPrepMins(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Short appetizing description for customers..."
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Ingredients (কি দিয়ে তৈরি)
                </label>
                <textarea
                  rows={2}
                  value={formIngredients}
                  onChange={(e) => setFormIngredients(e.target.value)}
                  placeholder="e.g. Chinigura rice, marinated mutton, saffron, ghee, potato, boiled egg"
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Allergens
                  </label>
                  <input
                    type="text"
                    value={formAllergens}
                    onChange={(e) => setFormAllergens(e.target.value)}
                    placeholder="Dairy, Nuts, Gluten"
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={formTags}
                    onChange={(e) => setFormTags(e.target.value)}
                    placeholder="Spicy, Chef Special, Halal"
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Dish Photo (Paste URL or Upload)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    placeholder="https://... or upload image"
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100">
                    <ImagePlus className="h-4 w-4" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-800">
                    Size / Portion Variants (Optional)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFormVariants((prev) => [
                        ...prev,
                        { name: "", priceDelta: "0" },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Variant
                  </button>
                </div>

                {formVariants.length > 0 && (
                  <div className="mt-2.5 space-y-2">
                    {formVariants.map((variant, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={variant.name}
                          onChange={(e) =>
                            setFormVariants((prev) =>
                              prev.map((v, i) =>
                                i === idx ? { ...v, name: e.target.value } : v,
                              ),
                            )
                          }
                          placeholder="e.g. Half / Full"
                          className="flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                        />
                        <input
                          type="number"
                          min={0}
                          value={variant.priceDelta}
                          onChange={(e) =>
                            setFormVariants((prev) =>
                              prev.map((v, i) =>
                                i === idx
                                  ? { ...v, priceDelta: e.target.value }
                                  : v,
                              ),
                            )
                          }
                          placeholder="+৳ Extra"
                          className="w-24 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFormVariants((prev) =>
                              prev.filter((_, i) => i !== idx),
                            )
                          }
                          className="rounded p-1 text-zinc-400 hover:text-rose-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingItem}
                  className="rounded-xl bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
                >
                  {savingItem ? "Saving..." : "Save Dish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
