export function Loading({ text = "Loading..." }) {
  return (
    <div className="w-full flex items-center justify-center py-12">
      <img
        src="/images/feud-logo-animation.gif"
        alt={text}
        className="h-20 w-20 object-contain"
      />
      <span className="sr-only">{text}</span>
    </div>
  );
}
