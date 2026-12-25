import { FadeOut } from "@/components/layout/page-transition";

/** Появляется сразу после нажатия, пока база отвечает. */
export default function PageLoading() {
  const block = "animate-pulse rounded-panel bg-[#d5e0e2]";
  return (
    <FadeOut>
      <div role="status" className="flex flex-col gap-6">
        <span className="sr-only">Загружаем…</span>
        <div className={`${block} h-10 w-56`} />
        <div className={`${block} h-32`} />
        <div className={`${block} h-72`} />
      </div>
    </FadeOut>
  );
}
