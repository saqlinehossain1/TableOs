"use client";

import {
  ExternalLink,
  MessageSquareHeart,
  Search,
  Star,
} from "lucide-react";
import { useMemo, useState } from "react";
import type {
  AdminRestaurantInfo,
  AdminReviewItem,
} from "@/components/admin-dashboard";
import { BlurFade } from "@/components/motion-primitives";
import { MagicCard, NumberTicker } from "@/components/ui/magic-ui";

export function ReviewsDashboard({
  restaurant,
  reviews,
}: {
  userName: string;
  restaurant: AdminRestaurantInfo;
  reviews: AdminReviewItem[];
  supportSession?: { impersonatorName: string };
}) {
  const [ratingFilter, setRatingFilter] = useState<"ALL" | "5" | "4" | "LOW">(
    "ALL",
  );
  const [searchQuery, setSearchQuery] = useState("");

  const stats = useMemo(() => {
    const total = reviews.length;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const fiveStar = reviews.filter((r) => r.rating === 5).length;
    const withComment = reviews.filter((r) => r.comment.trim().length > 0).length;
    return {
      total,
      average: total > 0 ? (sum / total).toFixed(1) : "0.0",
      fiveStar,
      withComment,
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reviews.filter((r) => {
      if (ratingFilter === "5" && r.rating !== 5) return false;
      if (ratingFilter === "4" && r.rating !== 4) return false;
      if (ratingFilter === "LOW" && r.rating > 3) return false;
      if (
        q &&
        !r.comment.toLowerCase().includes(q) &&
        !r.tableLabel.toLowerCase().includes(q) &&
        !(r.customerName || "").toLowerCase().includes(q) &&
        !(r.customerPhone || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [reviews, ratingFilter, searchQuery]);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-6 py-8 pb-24 md:pb-10 md:pl-28">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[#1C211E]">
              Guest Reviews &amp; Feedback
            </h2>
            <p className="text-xs text-[#5F665E]">
              Verified table-session ratings and private write-only guest
              contacts
            </p>
          </div>
          {restaurant.googleReviewUrl && (
            <a
              href={restaurant.googleReviewUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-lift inline-flex items-center gap-1.5 rounded-[10px] border border-[#E1DED4] bg-[#FBFAF7] px-3.5 py-2 text-xs font-semibold text-[#1C211E]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Google Review Link
            </a>
          )}
        </div>

        {/* Review Summary KPIs */}
        <BlurFade>
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <MagicCard className="rounded-2xl p-5">
              <p className="text-xs font-medium text-[#5F665E]">
                Average Rating
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <p className="font-display text-3xl font-semibold tabular-nums text-[#1C211E]">
                  {stats.average}
                </p>
                <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
              </div>
              <p className="mt-1 text-xs text-[#5F665E]">Out of 5.0 stars</p>
            </MagicCard>

            <MagicCard className="rounded-2xl p-5">
              <p className="text-xs font-medium text-[#5F665E]">
                Total Reviews
              </p>
              <p className="font-display mt-2 text-3xl font-semibold tabular-nums text-[#1C211E]">
                <NumberTicker value={stats.total} />
              </p>
              <p className="mt-1 text-xs text-[#5F665E]">
                Verified dining sessions
              </p>
            </MagicCard>

            <MagicCard className="rounded-2xl p-5">
              <p className="text-xs font-medium text-[#5F665E]">
                5-Star Ratings
              </p>
              <p
                className="font-display mt-2 text-3xl font-semibold tabular-nums"
                style={{ color: restaurant.accentColor }}
              >
                <NumberTicker value={stats.fiveStar} />
              </p>
              <p className="mt-1 text-xs text-[#5F665E]">
                Top guest satisfaction
              </p>
            </MagicCard>

            <MagicCard className="rounded-2xl p-5">
              <p className="text-xs font-medium text-[#5F665E]">
                Written Feedback
              </p>
              <p className="font-display mt-2 text-3xl font-semibold tabular-nums text-[#1C211E]">
                <NumberTicker value={stats.withComment} />
              </p>
              <p className="mt-1 text-xs text-[#5F665E]">
                Reviews with comments
              </p>
            </MagicCard>
          </section>
        </BlurFade>

        {/* Filter & Reviews Grid */}
        <section className="surface-card rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1DED4] pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "ALL", label: "All Reviews" },
                  { id: "5", label: "5 Stars" },
                  { id: "4", label: "4 Stars" },
                  { id: "LOW", label: "3 Stars & Below" },
                ] as const
              ).map((tab) => {
                const active = ratingFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRatingFilter(tab.id)}
                    style={
                      active
                        ? {
                            backgroundColor: restaurant.accentColor,
                            color: "#F6F5F1",
                          }
                        : undefined
                    }
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "shadow-xs"
                        : "border border-[#E1DED4] bg-[#F6F5F1] text-[#5F665E] hover:text-[#1C211E]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#5F665E]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search feedback, table, guest..."
                className="w-full rounded-xl border border-[#E1DED4] bg-[#F6F5F1] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#2F5D46]"
              />
            </div>
          </div>

          {filteredReviews.length === 0 ? (
            <div className="py-12 text-center">
              <MessageSquareHeart className="mx-auto h-8 w-8 text-[#5F665E]/60" />
              <p className="mt-2 text-xs font-medium text-[#5F665E]">
                No guest reviews match the current filter.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredReviews.map((review) => (
                <article
                  key={review.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E1DED4] bg-[#F6F5F1] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg border border-[#E1DED4] bg-[#FBFAF7] px-2.5 py-0.5 text-xs font-semibold text-[#1C211E]">
                        {review.tableLabel}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < review.rating
                                ? "fill-amber-400 text-amber-500"
                                : "text-zinc-300"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {review.comment ? (
                      <p className="mt-3 text-xs leading-relaxed text-[#1C211E]">
                        &ldquo;{review.comment}&rdquo;
                      </p>
                    ) : (
                      <p className="mt-3 text-xs italic text-[#5F665E]">
                        Rated without written comment.
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#E1DED4] pt-2.5 text-[11px] text-[#5F665E]">
                    <span className="truncate font-medium">
                      {[review.customerName, review.customerPhone]
                        .filter(Boolean)
                        .join(" · ") || "Anonymous Guest"}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
  );
}
