import Image from "next/image";

export function BrandMark({ priority = false }: { priority?: boolean }) {
  return (
    <span className="brand-mark" aria-hidden="true">
      <Image src="/locava-mark.png" alt="" width={48} height={48} priority={priority} sizes="48px" />
    </span>
  );
}
