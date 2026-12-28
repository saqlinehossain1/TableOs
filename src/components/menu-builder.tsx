"use client";

import { Plus, Trash2, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { useAdmin } from "@/components/admin-shell";
import { DishSheet } from "@/components/menu-dish-sheet";
import { ConfirmSheet, Field, PageTitle, useSend } from "@/components/ui/admin-parts";
import { Notice, Sheet } from "@/components/ui/app-kit";
import { ButtonSpinner } from "@/components/ui/loaders";
import { BusyButton } from "@/components/ui/staff-parts";
import { formatTaka } from "@/lib/money";
import { cn } from "@/lib/utils";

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

const ALL = "ALL";
const OUT = "OUT";
/** More categories than this fill a phone screen, so they become a list. */
const MAX_CHIPS = 8;

type Open =
  | { sheet: "dish"; item: MenuItemDTO | null }
  | { sheet: "deleteDish"; item: MenuItemDTO }
  | { sheet: "categories" }
  | { sheet: "deleteCategory"; category: CategoryDTO };

export function MenuBuilder({
  initialCategories,
  initialItems,
}: {
  initialCategories: CategoryDTO[];
  initialItems: MenuItemDTO[];
}) {
  const { t, say } = useAdmin();
  const words = t.menu;
  const send = useSend();
  const [categories, setCategories] = useState(initialCategories);
  const [items, setItems] = useState(initialItems);
  const [filter, setFilter] = useState(ALL);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Open | null>(null);
  const [saving, setSaving] = useState<string[]>([]);

  const query = search.trim().toLowerCase();
  const soldOut = items.filter((item) => !item.isAvailable);
  const inFilter = items.filter(
    (item) =>
      filter === ALL ||
      (filter === OUT ? !item.isAvailable : item.categoryId === filter),
  );
  const shown = inFilter.filter((item) =>
    [item.name, item.ingredients, item.tags].some((text) =>
      text.toLowerCase().includes(query),
    ),
  );
  const groups = categories
    .map((category) => ({
      category,
      dishes: shown.filter((item) => item.categoryId === category.id),
    }))
    .filter((group) => group.dishes.length > 0);

  async function toggle(item: MenuItemDTO) {
    setSaving((ids) => [...ids, item.id]);
    const result = await send<{ item: MenuItemDTO }>(
      "PATCH",
      `/api/admin/menu-items/${item.id}`,
      { isAvailable: !item.isAvailable },
    );
    setSaving((ids) => ids.filter((id) => id !== item.id));
    if (!result.data) return say(result.error, false);
    const next = result.data.item;
    setItems((all) => all.map((other) => (other.id === next.id ? next : other)));
    say(next.isAvailable ? words.isBack(next.name) : words.markedOut(next.name));
  }

  const countIn = (categoryId: string) =>
    items.filter((item) => item.categoryId === categoryId).length;

  const chip = (id: string, label: string, count: number) => (
    <button
      key={id}
      type="button"
      aria-pressed={filter === id}
      onClick={() => setFilter(id)}
      className="ui-choice max-w-full"
    >
      {label} ({count})
    </button>
  );

  return (
    <>
      <PageTitle title={t.nav.menu} note={items.length > 0 && words.dishes(items.length)}>
        <button
          type="button"
          onClick={() => setOpen({ sheet: "categories" })}
          className={cn("ui-button", categories.length === 0 && "is-primary")}
        >
          {words.categories}
        </button>
        {categories.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen({ sheet: "dish", item: null })}
            className="ui-button is-primary"
          >
            <Plus aria-hidden className="h-5 w-5" />
            {words.add}
          </button>
        )}
      </PageTitle>

      {items.length === 0 ? (
        <p className="mt-6 max-w-prose">
          {categories.length === 0 ? words.empty : words.emptyDishes}
        </p>
      ) : (
        <>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={words.search}
            placeholder={words.search}
            className="ui-input mt-5 max-w-md"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {chip(ALL, t.all, items.length)}
            {(soldOut.length > 0 || filter === OUT) &&
              chip(OUT, words.soldOut, soldOut.length)}
            {categories.length > MAX_CHIPS ? (
              <select
                aria-label={words.categories}
                value={filter === ALL || filter === OUT ? "" : filter}
                onChange={(event) => setFilter(event.target.value || ALL)}
                className="ui-input min-w-0 flex-[1_1_10rem] sm:max-w-xs"
              >
                <option value="">{words.categories}</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name} ({countIn(category.id)})
                  </option>
                ))}
              </select>
            ) : (
              categories.map((category) =>
                chip(category.id, category.name, countIn(category.id)),
              )
            )}
          </div>

          {groups.length === 0 ? (
            <p className="mt-6">{query ? t.noMatch : words.emptyDishes}</p>
          ) : (
            groups.map(({ category, dishes }) => (
              <section key={category.id} aria-label={category.name} className="mt-6">
                <h2 className="font-semibold">{category.name}</h2>
                <ul className="mt-2 overflow-hidden rounded-[14px] border border-(--border-subtle) bg-(--surface)">
                  {dishes.map((item) => (
                    <DishRow
                      key={item.id}
                      item={item}
                      busy={saving.includes(item.id)}
                      onToggle={() => toggle(item)}
                      onEdit={() => setOpen({ sheet: "dish", item })}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </>
      )}

      {open?.sheet === "dish" && (
        <DishSheet
          item={open.item}
          categories={categories}
          startCategory={
            categories.some((category) => category.id === filter)
              ? filter
              : (categories[0]?.id ?? "")
          }
          onClose={() => setOpen(null)}
          onDelete={(item) => setOpen({ sheet: "deleteDish", item })}
          onSaved={(saved, isNew) => {
            setItems((all) =>
              isNew
                ? [...all, saved]
                : all.map((item) => (item.id === saved.id ? saved : item)),
            );
            setOpen(null);
            say(words.saved(saved.name));
          }}
        />
      )}
      {open?.sheet === "deleteDish" && (
        <ConfirmSheet
          title={words.deleteDish(open.item.name)}
          yes={t.delete}
          onClose={() => setOpen(null)}
          onYes={async () => {
            const result = await send("DELETE", `/api/admin/menu-items/${open.item.id}`);
            if (!result.data) return result.error ?? null;
            setItems((all) => all.filter((item) => item.id !== open.item.id));
            setOpen(null);
            say(words.deleted(open.item.name));
            return null;
          }}
        >
          <p>{words.deleteDishText}</p>
        </ConfirmSheet>
      )}
      {open?.sheet === "categories" && (
        <CategoriesSheet
          categories={categories}
          count={countIn}
          onAdded={(category) => setCategories((all) => [...all, category])}
          onDelete={(category) => setOpen({ sheet: "deleteCategory", category })}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.sheet === "deleteCategory" && (
        <ConfirmSheet
          title={words.deleteCategory(open.category.name)}
          yes={t.delete}
          onClose={() => setOpen({ sheet: "categories" })}
          onYes={async () => {
            const { id, name } = open.category;
            const result = await send("DELETE", `/api/admin/categories/${id}`);
            if (!result.data) return result.error ?? null;
            setCategories((all) => all.filter((category) => category.id !== id));
            setItems((all) => all.filter((item) => item.categoryId !== id));
            if (filter === id) setFilter(ALL);
            setOpen(null);
            say(words.deleted(name));
            return null;
          }}
        >
          <p>
            {words.deleteCategoryText(countIn(open.category.id))}
          </p>
        </ConfirmSheet>
      )}
    </>
  );
}

function DishRow({
  item,
  busy,
  onToggle,
  onEdit,
}: {
  item: MenuItemDTO;
  busy: boolean;
  onToggle: () => void;
  onEdit: () => void;
}) {
  const { t } = useAdmin();
  const words = t.menu;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-(--border-subtle) p-3 leading-snug first:border-0 sm:p-4">
      <div className="flex min-w-0 flex-[1_1_16rem] items-center gap-3">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt=""
            loading="lazy"
            className={cn(
              "h-14 w-14 shrink-0 rounded-[10px] object-cover",
              !item.isAvailable && "opacity-50",
            )}
          />
        ) : (
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[10px] bg-(--surface-low) text-(--text-muted)">
            <UtensilsCrossed aria-hidden className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0">
          <p>{item.name}</p>
          <p className="tabular-nums text-(--text-muted)">
            {formatTaka(Number(item.price))}
            {item.variants.length > 0 && `, ${words.sizes(item.variants.length)}`}
            {!item.isAvailable && (
              <span className="font-semibold text-(--danger-text)">, {words.soldOut}</span>
            )}
          </p>
        </div>
      </div>
      <div className="flex flex-1 gap-2 *:flex-1 sm:flex-none sm:*:flex-none">
        <BusyButton busy={busy} onClick={onToggle} className="px-3!">
          {item.isAvailable ? words.markOut : words.putBack}
          <span className="sr-only">, {item.name}</span>
        </BusyButton>
        <button type="button" onClick={onEdit} className="ui-button px-3!">
          {t.edit}
          <span className="sr-only">, {item.name}</span>
        </button>
      </div>
    </li>
  );
}

function CategoriesSheet({
  categories,
  count,
  onAdded,
  onDelete,
  onClose,
}: {
  categories: CategoryDTO[];
  count: (id: string) => number;
  onAdded: (category: CategoryDTO) => void;
  onDelete: (category: CategoryDTO) => void;
  onClose: () => void;
}) {
  const { t, common } = useAdmin();
  const words = t.menu;
  const send = useSend();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <Sheet
      title={words.categories}
      closeLabel={common.close}
      onClose={onClose}
      footer={
        result && (
          <Notice tone={result.ok ? "ok" : "danger"}>{result.text}</Notice>
        )
      }
    >
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy) return;
          setBusy(true);
          const sent = await send<{ category: CategoryDTO }>(
            "POST",
            "/api/admin/categories",
            { name: name.trim() },
          );
          setBusy(false);
          if (!sent.data) return setResult({ ok: false, text: sent.error });
          onAdded(sent.data.category);
          setName("");
          setResult({ ok: true, text: words.categoryAdded(sent.data.category.name) });
        }}
        className="flex flex-wrap items-end gap-2"
      >
        <Field label={words.categoryName} className="flex-[1_1_12rem]">
          <input
            required
            minLength={2}
            maxLength={50}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={words.categoryHint}
            className="ui-input"
          />
        </Field>
        <button type="submit" disabled={busy} className="ui-button is-primary">
          {busy && <ButtonSpinner />}
          {t.add}
        </button>
      </form>
      {categories.length > 0 && (
        <ul className="mt-4">
          {categories.map((category) => (
            <li
              key={category.id}
              className="flex items-center justify-between gap-3 border-t border-(--border-subtle) py-2 leading-snug"
            >
              <div className="min-w-0">
                <p>{category.name}</p>
                <p className="type-small text-(--text-muted)">
                  {words.dishes(count(category.id))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDelete(category)}
                aria-label={`${t.delete}, ${category.name}`}
                title={t.delete}
                className="ui-button is-icon"
              >
                <Trash2 aria-hidden className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
