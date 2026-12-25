import Link from "next/link";
import { BoardPreview } from "@/components/layout/board-preview";
import { Logo } from "@/components/layout/logo";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid flex-1 lg:grid-cols-[1.2fr_1fr]">
      <div className="flex flex-col gap-8 bg-cherry-deep p-5 text-white sm:p-8 lg:p-12">
        <Link href="/" className="self-start">
          <Logo light />
        </Link>
        <div className="my-auto hidden flex-col gap-8 sm:flex">
          <p className="max-w-md text-3xl font-semibold leading-tight lg:text-4xl">
            Кто приехал, кто уезжает и какой номер свободен
          </p>
          <BoardPreview />
        </div>
      </div>
      <main className="flex flex-col justify-center gap-8 px-5 py-10 sm:px-10">
        <div className="mx-auto flex w-full max-w-md flex-col gap-8">
          {children}
        </div>
      </main>
    </div>
  );
}
