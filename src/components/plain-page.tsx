import type { ReactNode } from "react";

/** One message in both languages, for a page that has nothing else to show. */
export function PlainPage({
  title,
  text,
  titleBn,
  textBn,
  children,
}: {
  title: string;
  text: string;
  titleBn: string;
  textBn: string;
  children?: ReactNode;
}) {
  return (
    <div className="app-screen">
      <main className="mx-auto max-w-xl space-y-8 px-4 py-12">
        <div className="space-y-2">
          <h1 className="type-title">{title}</h1>
          <p>{text}</p>
        </div>
        <div lang="bn" className="space-y-2">
          <p className="type-title">{titleBn}</p>
          <p>{textBn}</p>
        </div>
        {children}
      </main>
    </div>
  );
}
