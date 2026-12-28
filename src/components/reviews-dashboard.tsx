"use client";

import { ExternalLink, Star } from "lucide-react";
import { useState } from "react";
import type { AdminRestaurantInfo, AdminReviewItem } from "@/components/admin-dashboard";
import { useAdmin } from "@/components/admin-shell";
import { PageTitle } from "@/components/ui/admin-parts";
import { cn } from "@/lib/utils";

const FILTERS = {
  all: () => true,
  five: (review: AdminReviewItem) => review.rating === 5,
  four: (review: AdminReviewItem) => review.rating === 4,
  low: (review: AdminReviewItem) => review.rating <= 3,
};
type Filter = keyof typeof FILTERS;

export function ReviewsDashboard({
  restaurant,
  reviews,
}: {
  restaurant: AdminRestaurantInfo;
  reviews: AdminReviewItem[];
}) {
  const { t, when } = useAdmin();
  const words = t.reviews;
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  const average = (
    reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
  ).toFixed(1);
  const query = search.trim().toLowerCase();
  const shown = reviews
    .filter(FILTERS[filter])
    .filter((review) =>
      [review.comment, review.tableLabel, review.customerName, review.customerPhone].some(
        (text) => (text ?? "").toLowerCase().includes(query),
      ),
    );

  return (
    <>
      <PageTitle
        title={t.nav.reviews}
        note={
          reviews.length > 0
            ? `${words.average(average)}, ${words.count(reviews.length)}`
            : undefined
        }
      >
        {restaurant.googleReviewUrl && (
          <a
            href={restaurant.googleReviewUrl}
            target="_blank"
            rel="noreferrer"
            className="ui-button"
          >
            <ExternalLink aria-hidden className="h-5 w-5" />
            {words.google}
          </a>
        )}
      </PageTitle>

      {reviews.length === 0 ? (
        <p className="mt-6">{words.empty}</p>
      ) : (
        <>
          {reviews.length === 100 && (
            <p className="type-small text-(--text-muted)">{words.latest}</p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {(Object.keys(FILTERS) as Filter[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className="ui-choice"
              >
                {id === "all" ? t.all : words[id]} ({reviews.filter(FILTERS[id]).length})
              </button>
            ))}
          </div>
          {reviews.length > 8 && (
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label={words.search}
              placeholder={words.search}
              className="ui-input mt-3 max-w-md"
            />
          )}

          {shown.length === 0 ? (
            <p className="mt-6">{t.noMatch}</p>
          ) : (
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {shown.map((review) => (
                <li
                  key={review.id}
                  className="flex min-w-0 flex-col rounded-[14px] border border-(--border-subtle) bg-(--surface) p-4 leading-snug"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Stars rating={review.rating} label={words.stars(review.rating)} />
                    <p className="type-small tabular-nums text-(--text-muted)">
                      {when(review.createdAt)}
                    </p>
                  </div>
                  <p
                    className={cn(
                      "mt-2 flex-1 wrap-anywhere",
                      !review.comment && "text-(--text-muted)",
                    )}
                  >
                    {review.comment || words.noComment}
                  </p>
                  <p className="type-small mt-2 flex flex-wrap items-center gap-x-3 text-(--text-muted)">
                    <span>
                      {review.customerName || words.guest}, {review.tableLabel}
                    </span>
                    {review.customerPhone && (
                      <a
                        href={`tel:${review.customerPhone}`}
                        className="inline-flex min-h-11 items-center text-(--accent-text) underline underline-offset-4"
                      >
                        {review.customerPhone}
                      </a>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <span role="img" aria-label={label} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            "h-5 w-5 text-(--warn-text)",
            star <= rating ? "fill-current" : "opacity-40",
          )}
        />
      ))}
    </span>
  );
}
