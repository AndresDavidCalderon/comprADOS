import FieldTitle from "./FieldTitle";
import VariantColorCircle from "../../VariantColorCircle";

// El backend define el precio como NUMERIC(12, 2): 12 dígitos en total con 2
// decimales, es decir, un máximo de 10 dígitos enteros (9.999.999.999,99).
const MAX_PRICE = 9_999_999_999.99;

const priceExceedsLimit = (rawValue) => {
  if (rawValue === "" || rawValue === null || rawValue === undefined) return false;
  const numericValue = typeof rawValue === "number"
    ? rawValue
    : Number(String(rawValue).replace(/\./g, ""));
  return Number.isFinite(numericValue) && numericValue > MAX_PRICE;
};

export default function VariantEditor({ values, actions }) {
  const {
    variants,
    selectedVariant,
    activeVariantIndex,
    variantKind,
    hasMultipleVariants,
    priceIsOwn,
    descriptionIsOwn,
    materialsAreOwn,
    effectiveDescription,
    variantMaterials,
    priceInput,
    materialInput,
  } = values;
  const {
    addVariant,
    addVariantColor,
    removeVariant,
    selectVariant,
    setVariantProperty,
    setVariantOverride,
    setVariantColor,
    setVariantName,
    handlePriceChange,
    setMaterialInput,
    handleMaterialKeyDown,
    addMaterial,
    removeMaterial,
  } = actions;
  const selectedColors = selectedVariant?.color_data?.length
    ? selectedVariant.color_data
    : ["#d9d9d9"];

  const removeVariantColor = (colorIndex) => {
    if (!Array.isArray(selectedVariant?.color_data) || selectedVariant.color_data.length <= 1) {
      return;
    }
    setVariantProperty("color_data", (colors) => colors.filter((_, index) => index !== colorIndex));
  };

  return (
    <section className="variant-editor-list" aria-label="Ajustes de variantes">
      <div className="variant-editor-list-heading">
        {hasMultipleVariants && <h3>Variantes</h3>}
        <button type="button" className="materials-add-btn" onClick={addVariant} title="Añade otra variante.">
          <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">add</span>
          Añadir variante
        </button>
      </div>

      {hasMultipleVariants && (
        <div className="variant-selector" aria-label="Selecciona una variante para editar">
          {variants.map((variant, index) => (
            <button
              key={variant.id ?? `new-${index}`}
              type="button"
              className={`variant-selector-option ${index === activeVariantIndex ? "is-selected" : ""} ${variantKind === "color" ? "is-color" : ""}`}
              onClick={() => selectVariant(index)}
              title={`Editar variante ${index + 1}`}
              aria-label={`Editar variante ${index + 1}`}
              aria-pressed={index === activeVariantIndex}
            >
              {variantKind === "color" ? (
                <VariantColorCircle colors={variant.color_data} />
              ) : (
                variantKind === "name" && typeof variant.name === "string" && variant.name !== ""
                  ? variant.name
                  : `Variante ${index + 1}`
              )}
            </button>
          ))}
        </div>
      )}

      {selectedVariant && (
        <div className="variant-editor">
          {hasMultipleVariants && (
            <div className="variant-editor-heading">
              <h4>Variante {activeVariantIndex + 1}</h4>
              <button
                type="button"
                className="icon-action-button"
                onClick={() => removeVariant(activeVariantIndex)}
                title={`Eliminar variante ${activeVariantIndex + 1}`}
                aria-label={`Eliminar variante ${activeVariantIndex + 1}`}
              >
                <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">delete</span>
              </button>
            </div>
          )}

          {variantKind === "name" && (
            <div className="variant-field">
              <label className="field-title" htmlFor={`variant-name-${activeVariantIndex}`}>Nombre de la variante</label>
              <input
                id={`variant-name-${activeVariantIndex}`}
                className="text-input"
                type="text"
                value={selectedVariant.name ?? ""}
                onChange={(event) => setVariantName(event.target.value)}
                title="Escribe el nombre de esta variante."
              />
            </div>
          )}

          {variantKind === "color" && (
            <div className="form-label" role="group" aria-label="Colores de la variante">
              <span className="field-title">
                <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">format_color_fill</span>
                Colores de la variante
              </span>
              <div className="variant-colors">
                {selectedColors.map((color, colorIndex) => (
                  <div
                    className={`color-input-row ${selectedColors.length > 1 ? "has-remove-color" : ""}`}
                    key={`color-${colorIndex}`}
                  >
                    <input
                      className="color-input"
                      type="color"
                      value={color}
                      onChange={(event) => setVariantColor(colorIndex, event.target.value)}
                      aria-label={`Color ${colorIndex + 1} de la variante`}
                      title={`Elige el color ${colorIndex + 1} de esta variante.`}
                    />
                    <span>{color}</span>
                    {selectedColors.length > 1 && (
                      <button
                        type="button"
                        className="color-remove-button"
                        onClick={() => removeVariantColor(colorIndex)}
                        aria-label={`Quitar color ${colorIndex + 1}`}
                        title={`Quitar color ${colorIndex + 1}`}
                      >
                        <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">delete</span>
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" className="materials-add-btn" onClick={addVariantColor} title="Añade otro color a esta variante.">
                  <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">add</span>
                  Añadir color
                </button>
              </div>
              {selectedVariant.name === null || selectedVariant.name === undefined ? (
                <button
                  type="button"
                  className="materials-add-btn"
                  onClick={() => setVariantName("")}
                  title="Añade un nombre a esta variante de color."
                >
                  Poner nombre
                </button>
              ) : (
                <div className="variant-field">
                  <label className="field-title" htmlFor={`variant-name-${activeVariantIndex}`}>Nombre de la variante</label>
                  <input
                    id={`variant-name-${activeVariantIndex}`}
                    className="text-input"
                    type="text"
                    value={selectedVariant.name}
                    onChange={(event) => setVariantName(event.target.value)}
                    title="Escribe el nombre de esta variante de color."
                  />
                </div>
              )}
            </div>
          )}

          <div className="variant-field">
            <FieldTitle icon="inventory_2" title="Cantidad disponible" required />
            <input
              className="text-input"
              type="number"
              min="0"
              value={selectedVariant.quantity}
              onChange={(event) => setVariantProperty("quantity", event.target.value)}
              onBlur={(event) => {
                if (event.target.value === "") setVariantProperty("quantity", 0);
              }}
              title="Indica la cantidad disponible de esta variante."
            />
          </div>

          <div className="variant-field">
            <FieldTitle
              icon="payments"
              title="Precio (COP)"
              onSetOverride={hasMultipleVariants ? (override) => setVariantOverride("price", override) : undefined}
              overriden={priceIsOwn}
              required
            />
            {priceIsOwn ? (
              <input
                className="text-input"
                type="number"
                min="0"
                step="1"
                value={selectedVariant.price_override}
                onChange={(event) => setVariantProperty("price", event.target.value === "" ? "" : Number(event.target.value))}
                title="Indica el precio de esta variante en pesos colombianos."
              />
            ) : (
              <input
                className="text-input"
                type="text"
                inputMode="decimal"
                value={priceInput}
                onChange={handlePriceChange}
                title="Indica el precio base en pesos colombianos."
              />
            )}
            {priceExceedsLimit(priceIsOwn ? selectedVariant.price_override : priceInput) && (
              <p className="field-error" role="alert">El precio es demasiado alto</p>
            )}
          </div>

          <div className="variant-field">
            <FieldTitle
              icon="description"
              title="Descripción"
              onSetOverride={hasMultipleVariants ? (override) => setVariantOverride("description", override) : undefined}
              overriden={descriptionIsOwn}
              required
            />
            <textarea
              className="textarea-input"
              rows="3"
              value={effectiveDescription}
              onChange={(event) => setVariantProperty("description", event.target.value)}
              title={descriptionIsOwn ? "Escribe la descripción de esta variante." : "Escribe la descripción base compartida por las variantes."}
            />
          </div>

          <div className="variant-field">
            <FieldTitle
              icon="garden_cart"
              title="Materiales"
              onSetOverride={hasMultipleVariants ? (override) => setVariantOverride("materials", override) : undefined}
              overriden={materialsAreOwn}
            />
            <div className="materials-list">
              {variantMaterials.map((material) => (
                <span className="selected-tag-chip" key={material}>
                  <span>{material}</span>
                  <button
                    type="button"
                    className="selected-tag-remove"
                    onClick={() => removeMaterial(material)}
                    aria-label={`Quitar ${material}`}
                    title={`Quitar el material ${material}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="materials-input-row">
              <input
                className="text-input materials-input"
                type="text"
                value={materialInput}
                onChange={(event) => setMaterialInput(event.target.value)}
                onKeyDown={handleMaterialKeyDown}
                placeholder="Agregar material"
                title="Escribe un material y presiona Enter o el botón Agregar."
              />
              <button type="button" className="materials-add-btn" onClick={addMaterial} title="Agrega este material a la variante.">
                <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">add</span>
              </button>
            </div>
          </div>

          {hasMultipleVariants && (
            <label className="showcase-choice" title="Usa esta variante como la imagen y opción de muestra del anuncio.">
              <input
                type="checkbox"
                checked={selectedVariant.is_showcase}
                onChange={(event) => setVariantProperty("is_showcase", event.target.checked)}
              />
              <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">{selectedVariant.is_showcase ? "check_box" : "check_box_outline_blank"}</span>
              Variante de muestra
            </label>
          )}
        </div>
      )}
    </section>
  );
}
