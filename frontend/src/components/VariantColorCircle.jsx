import "./VariantColorCircle.css";

export default function VariantColorCircle({ colors = [], className = "" }) {
  const visibleColors = Array.isArray(colors) && colors.length > 0 ? colors : ["#d9d9d9"];
  const colorStops = visibleColors
    .map((color, index) => {
      const start = (index / visibleColors.length) * 100;
      const end = ((index + 1) / visibleColors.length) * 100;
      return `${color} ${start}% ${end}%`;
    })
    .join(", ");

  return (
    <span
      className={`variant-color-circle ${className}`.trim()}
      style={{ backgroundImage: `conic-gradient(${colorStops})` }}
      aria-hidden="true"
    />
  );
}
