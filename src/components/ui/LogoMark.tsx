/** Brand mark: a ring around a small three-node network. Decorative. */
export default function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" role="img">
      <circle className="logo-mark__ring" cx="12" cy="12" r="10.5" />
      <path className="logo-mark__link" d="M12 7.5 L8 15 L16 15 Z" />
      <circle className="node--berry" cx="12" cy="7.5" r="1.7" />
      <circle className="node--filled" cx="8" cy="15" r="1.4" />
      <circle className="node--filled" cx="16" cy="15" r="1.4" />
    </svg>
  );
}
