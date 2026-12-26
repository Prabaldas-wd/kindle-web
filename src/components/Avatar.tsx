export function Avatar({ src, name, size = 48 }: { src: string | null; name: string; size?: number }) {
  const style = { width: size, height: size }
  return src
    ? <img className="avatar" style={style} src={src} alt={name} />
    : <span className="avatar blank" style={style}>{name.slice(0, 1).toUpperCase()}</span>
}
