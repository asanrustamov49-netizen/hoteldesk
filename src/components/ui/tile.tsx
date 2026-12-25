import { Icon, type IconName } from "./icon";

const tones = {
  cherry: "bg-tint text-cherry",
  lake: "bg-lake-tint text-lake",
  sun: "bg-sun-tint text-sun",
  coral: "bg-coral-tint text-coral",
  leaf: "bg-leaf-tint text-leaf",
};

export type Tone = keyof typeof tones;

/** Цветной квадрат со значком: разделы и дела отличаются с первого взгляда. */
export function Tile({ icon, tone, big }: { icon: IconName; tone: Tone; big?: boolean }) {
  return (
    <span
      className={`grid shrink-0 place-items-center ${big ? "size-12 rounded-2xl" : "size-8 rounded-lg"} ${tones[tone]}`}
    >
      <Icon name={icon} className={big ? "size-6" : "size-4.5"} />
    </span>
  );
}
