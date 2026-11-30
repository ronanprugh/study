/* Card images are arbitrary https:// or data: URLs chosen by the user, so a
   plain <img> is used rather than next/image (which needs allow-listed
   remote hosts). */
/* eslint-disable @next/next/no-img-element */

type Props = {
  text: string;
  image?: string | null;
  /** Classes for the <img>, mainly to cap its height in each context. */
  imageClassName?: string;
  textClassName?: string;
  className?: string;
};

/** One side of a card: an optional image above optional text. */
export function CardFace({
  text,
  image,
  imageClassName = "max-h-40",
  textClassName = "",
  className = "",
}: Props) {
  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {image ? (
        <img
          src={image}
          alt={text || "Card image"}
          loading="lazy"
          referrerPolicy="no-referrer"
          draggable={false}
          className={`w-auto max-w-full rounded-lg object-contain ${imageClassName}`}
        />
      ) : null}
      {text ? (
        <span className={`whitespace-pre-wrap ${textClassName}`}>{text}</span>
      ) : null}
    </div>
  );
}
