import './CartDrawer.css'
import VariantColorCircle from '../VariantColorCircle'

const formatCurrency = (value) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value)

const getItemImage = (item) => item.photos?.[0] || item.image || ''

const getVariantDisplay = (item) => {
  if (item.variant_id == null || !Array.isArray(item.variants) || item.variants.length < 2) return null

  const variantIndex = item.variants.findIndex(
    (variant) => String(variant.id) === String(item.variant_id),
  )
  const variant = variantIndex >= 0 ? item.variants[variantIndex] : item
  const name = typeof variant.name === 'string' ? variant.name.trim() : ''
  const colors = item.variant_kind === 'color' ? variant.color_data ?? [] : []

  return {
    name,
    colors,
    fallbackLabel: name || colors.length > 0
      ? ''
      : variantIndex >= 0 ? `Variante ${variantIndex + 1}` : 'Variante',
  }
}

export default function CartDrawer({
  isOpen,
  items,
  onClose,
  onIncrement,
  onDecrement,
  onCheckout,
  formEnabled = true,
  onWhatsApp,
}) {
  if (!isOpen) {
    return null
  }

  const total = items.reduce((acc, item) => acc + item.price * item.quantityOnCart, 0)
  return (
    <>
    <div className="cart-layer" role="dialog" aria-modal="true" aria-label="Carrito de compras">
      <button
        type="button"
        className="cart-overlay"
        onClick={onClose}
        aria-label="Cerrar carrito"
      ></button>

      <aside className="cart-drawer">
        <header className="cart-header">
          <h2>Tu carrito</h2>
          <button type="button" onClick={onClose} className="close-cart" aria-label="Cerrar carrito">
            ×
          </button>
        </header>

        <div className="cart-list">
          {items.length === 0 ? (
            <p className="empty-cart">Tu carrito esta vacio.</p>
          ) : (
            items.map((item) => {
              const variantDisplay = getVariantDisplay(item)
              return (
              <article className="cart-item" key={item.variant_id ?? item.id}>
                <img src={getItemImage(item)} alt={item.name} className="cart-item-image" />
                <div className="cart-item-main">
                  <h3>{item.name}</h3>
                  {variantDisplay && (
                    <p className="cart-item-variant">
                      {variantDisplay.name && <span>{variantDisplay.name}</span>}
                      {variantDisplay.name && variantDisplay.colors.length > 0 && <span aria-hidden="true">·</span>}
                      {variantDisplay.colors.length > 0 && (
                        <>
                          <span>Colores:</span>
                          <span
                            className="cart-item-color-swatch"
                            role="img"
                            aria-label={`Colores: ${variantDisplay.colors.join(', ')}`}
                          >
                            <VariantColorCircle colors={variantDisplay.colors} />
                          </span>
                        </>
                      )}
                      {variantDisplay.fallbackLabel && <span>{variantDisplay.fallbackLabel}</span>}
                    </p>
                  )}
                  <p className="cart-item-price">{formatCurrency(item.price)}</p>
                </div>
                <div className="quantity-controls" aria-label={`Cantidad de ${item.name}`}>
                  <button type="button" onClick={() => onDecrement(item.variant_id ?? item.id)}>
                    -
                  </button>
                  <span>{item.quantityOnCart}</span>
                  <button type="button" onClick={() => onIncrement(item.variant_id ?? item.id)}
                    disabled={item.quantityOnCart >= item.quantity}
                    >
                    +
                  </button>
                </div>
              </article>
              )
            })
          )}
        </div>

        <footer className="cart-footer">
          <p className="cart-total">Total: {formatCurrency(total)}</p>
          <button
            type="button"
            className="checkout-btn"
            disabled={items.length === 0}
            onClick={() => formEnabled ? onCheckout?.() : onWhatsApp?.()}
          >
            {formEnabled ? 'Continuar' : 'Continuar en WhatsApp'}
          </button>
        </footer>
      </aside>
    </div>
  </> 
  )
}
