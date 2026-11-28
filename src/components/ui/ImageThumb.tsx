/** A still thumbnail. The dark ground and the space inside it live here, so every instance matches. */
export default function ImageThumb({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="image-thumb">
      <img src={src} alt={alt} />
    </div>
  );
}
