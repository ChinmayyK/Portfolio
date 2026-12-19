import Image from "next/image";
import type { Project } from "@/content/projects";

export default function Artwork({ slug, eager = false }: { slug: Project["slug"]; eager?: boolean }) {
  return (
    <span className={`art art-${slug}`} aria-hidden="true">
      <Image src={`/img/art-${slug}.webp`} alt="" width={626} height={626}
        loading={eager ? "eager" : "lazy"} />
    </span>
  );
}
