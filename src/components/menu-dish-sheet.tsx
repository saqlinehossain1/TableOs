"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { useAdmin } from "@/components/admin-shell";
import type { CategoryDTO, MenuItemDTO } from "@/components/menu-builder";
import { Field, FormSheet, useSend } from "@/components/ui/admin-parts";
import { Notice } from "@/components/ui/app-kit";
import { photoToWebp } from "@/lib/image-files";

const MAX_SIZES = 10;

/** Adds a dish, or changes one. The everyday fields come first. */
export function DishSheet({
  item,
  categories,
  startCategory,
  onClose,
  onDelete,
  onSaved,
}: {
  item: MenuItemDTO | null;
  categories: CategoryDTO[];
  startCategory: string;
  onClose: () => void;
  onDelete: (item: MenuItemDTO) => void;
  onSaved: (item: MenuItemDTO, isNew: boolean) => void;
}) {
  const { t } = useAdmin();
  const words = t.menu;
  const send = useSend();
  const [initial] = useState(() => ({
    categoryId: item?.categoryId ?? startCategory,
    name: item?.name ?? "",
    price: item ? String(Number(item.price)) : "",
    minutes: String(item?.defaultPrepMins ?? 15),
    description: item?.description ?? "",
    ingredients: item?.ingredients ?? "",
    allergens: item?.allergens ?? "",
    tags: item?.tags ?? "",
    imageUrl: item?.imageUrl ?? "",
    sizes: (item?.variants ?? []).map((size, index) => ({
      key: index,
      name: size.name,
      extra: String(Number(size.priceDelta)),
      isAvailable: size.isAvailable,
    })),
  }));
  const [form, setForm] = useState(initial);
  const [photoFailed, setPhotoFailed] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((old) => ({ ...old, ...patch }));
  const setSize = (key: number, patch: Partial<(typeof form.sizes)[number]>) =>
    set({
      sizes: form.sizes.map((size) => (size.key === key ? { ...size, ...patch } : size)),
    });
  const uploaded = form.imageUrl.startsWith("data:");

  async function submit(): Promise<string | null> {
    const body = {
      categoryId: form.categoryId,
      name: form.name.trim(),
      price: Number(form.price),
      defaultPrepMins: Number(form.minutes) || 15,
      description: form.description,
      ingredients: form.ingredients,
      allergens: form.allergens,
      tags: form.tags,
      imageUrl: form.imageUrl.trim() || null,
      variants: form.sizes.map((size) => ({
        name: size.name.trim(),
        priceDelta: Number(size.extra) || 0,
        // The server writes sizes anew, so a sold-out one must be sent as such.
        isAvailable: size.isAvailable,
      })),
    };
    const result = item
      ? await send<{ item: MenuItemDTO }>("PATCH", `/api/admin/menu-items/${item.id}`, body)
      : await send<{ item: MenuItemDTO }>("POST", "/api/admin/menu-items", body);
    if (!result.data) return result.error;
    onSaved(result.data.item, !item);
    return null;
  }

  return (
    <FormSheet
      title={item ? item.name : words.newTitle}
      submitLabel={item ? t.save : words.add}
      dirty={JSON.stringify(form) !== JSON.stringify(initial)}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label={words.name}>
        <input
          required
          minLength={2}
          maxLength={80}
          value={form.name}
          onChange={(event) => set({ name: event.target.value })}
          className="ui-input"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={words.price}>
          <input
            required
            type="number"
            inputMode="decimal"
            min={1}
            max={500000}
            step="any"
            value={form.price}
            onChange={(event) => set({ price: event.target.value })}
            className="ui-input tabular-nums"
          />
        </Field>
        <Field label={words.cookTime}>
          <input
            required
            type="number"
            inputMode="numeric"
            min={1}
            max={180}
            value={form.minutes}
            onChange={(event) => set({ minutes: event.target.value })}
            className="ui-input tabular-nums"
          />
        </Field>
      </div>
      <Field label={words.category}>
        <select
          required
          value={form.categoryId}
          onChange={(event) => set({ categoryId: event.target.value })}
          className="ui-input"
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </Field>

      <div>
        <p className="mb-1 font-semibold">{words.photo}</p>
        <div className="flex flex-wrap items-center gap-3">
          {form.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={form.imageUrl}
              alt=""
              className="h-20 w-20 shrink-0 rounded-[10px] bg-(--surface-low) object-cover"
            />
          )}
          <label className="ui-button cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
            {form.imageUrl ? words.changePhoto : words.choosePhoto}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                try {
                  const imageUrl = await photoToWebp(file);
                  setPhotoFailed(false);
                  set({ imageUrl });
                } catch {
                  setPhotoFailed(true);
                }
              }}
            />
          </label>
          {form.imageUrl && (
            <button
              type="button"
              onClick={() => set({ imageUrl: "" })}
              className="ui-button"
            >
              {t.remove}
            </button>
          )}
        </div>
        {photoFailed && (
          <Notice tone="danger" className="mt-3">
            {words.photoFailed}
          </Notice>
        )}
        {!uploaded && (
          <Field label={words.photoLink} className="mt-3">
            <input
              value={form.imageUrl}
              onChange={(event) => set({ imageUrl: event.target.value })}
              inputMode="url"
              placeholder="https://"
              className="ui-input"
            />
          </Field>
        )}
      </div>

      <Field label={words.description}>
        <textarea
          rows={3}
          maxLength={400}
          value={form.description}
          onChange={(event) => set({ description: event.target.value })}
          className="ui-input"
        />
      </Field>

      <fieldset>
        <legend className="font-semibold">{words.sizesTitle}</legend>
        <p className="type-small text-(--text-muted)">{words.sizesHint}</p>
        <ul className="mt-2 space-y-2">
          {form.sizes.map((size) => (
            <li key={size.key} className="flex items-center gap-2">
              <input
                required
                maxLength={40}
                aria-label={words.sizeName}
                placeholder={words.sizeName}
                value={size.name}
                onChange={(event) => setSize(size.key, { name: event.target.value })}
                className="ui-input min-w-0 flex-1"
              />
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={100000}
                step="any"
                aria-label={words.sizeExtra}
                placeholder={words.sizeExtra}
                value={size.extra}
                onChange={(event) => setSize(size.key, { extra: event.target.value })}
                className="ui-input w-28! shrink-0 tabular-nums"
              />
              <button
                type="button"
                aria-label={`${words.removeSize}, ${size.name}`}
                onClick={() =>
                  set({ sizes: form.sizes.filter((other) => other.key !== size.key) })
                }
                className="ui-button is-icon"
              >
                <X aria-hidden className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>
        {form.sizes.length < MAX_SIZES && (
          <button
            type="button"
            onClick={() =>
              set({
                sizes: [
                  ...form.sizes,
                  {
                    key: Math.max(-1, ...form.sizes.map((size) => size.key)) + 1,
                    name: "",
                    extra: "",
                    isAvailable: true,
                  },
                ],
              })
            }
            className="ui-button mt-2"
          >
            <Plus aria-hidden className="h-5 w-5" />
            {words.addSize}
          </button>
        )}
      </fieldset>

      <details>
        <summary className="min-h-11 cursor-pointer content-center font-semibold">
          {words.more}
        </summary>
        <div className="space-y-5 pt-2">
          <Field label={words.ingredients} hint={words.commaHint}>
            <textarea
              rows={2}
              maxLength={400}
              value={form.ingredients}
              onChange={(event) => set({ ingredients: event.target.value })}
              className="ui-input"
            />
          </Field>
          <Field label={words.allergens} hint={words.commaHint}>
            <input
              maxLength={150}
              value={form.allergens}
              onChange={(event) => set({ allergens: event.target.value })}
              className="ui-input"
            />
          </Field>
          <Field label={words.tags} hint={words.commaHint}>
            <input
              maxLength={150}
              value={form.tags}
              onChange={(event) => set({ tags: event.target.value })}
              className="ui-input"
            />
          </Field>
        </div>
      </details>

      {item && (
        <button
          type="button"
          onClick={() => onDelete(item)}
          className="ui-button w-full text-(--danger-text)!"
        >
          {t.delete}
        </button>
      )}
    </FormSheet>
  );
}
