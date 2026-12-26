export default function PhotoListEditor({
  name,
  variantPhotos,
  hasMultipleVariants,
  isUploadingPhotos,
  onUploadPhotos,
  setVariantProperty,
}) {
  const removePhoto = (photoIndex) => {
    setVariantProperty("photos", (current) => (current ?? []).filter((_, index) => index !== photoIndex));
  };

  const setPrimaryPhoto = (photoIndex) => {
    setVariantProperty("photos", (current) => {
      const photos = [...(current ?? [])];
      photos.unshift(...photos.splice(photoIndex, 1));
      return photos;
    });
  };

  const moveSecondaryPhoto = (photoIndex, direction) => {
    setVariantProperty("photos", (current) => {
      const photos = [...(current ?? [])];
      const currentIndex = photoIndex + 1;
      const nextIndex = currentIndex + direction;
      if (nextIndex < 1 || nextIndex >= photos.length) return photos;
      [photos[currentIndex], photos[nextIndex]] = [photos[nextIndex], photos[currentIndex]];
      return photos;
    });
  };

  const handlePhotoDrop = (event) => {
    event.preventDefault();
    if (variantPhotos.length > 0 || isUploadingPhotos) return;

    const imageFiles = Array.from(event.dataTransfer.files)
      .filter((file) => file.type.startsWith("image/"));
    if (imageFiles.length === 0) {
      alert("Solo se pueden agregar archivos de imagen.");
      return;
    }
    onUploadPhotos(imageFiles);
  };

  return (
    <div>
      <div className="image-heading-row">
        <h2 className="image-section-title">
          {hasMultipleVariants && <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">alt_route</span>}
          Imagen de referencia
        </h2>
        <label
          className={`image-upload-button ${isUploadingPhotos ? "is-uploading" : ""}`}
          title={isUploadingPhotos ? "Espera mientras se suben las imágenes." : "Agrega fotos a la variante seleccionada."}
        >
          <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">
            {isUploadingPhotos ? "progress_activity" : "add"}
          </span>
          {isUploadingPhotos ? (
            <span role="status" aria-live="polite">Subiendo imágenes...</span>
          ) : (
            <span>Agregar fotos</span>
          )}
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => onUploadPhotos(event.currentTarget.files, event.currentTarget)}
            aria-label="Agregar fotos a la variante seleccionada"
            disabled={isUploadingPhotos}
          />
        </label>
      </div>
      <div
        className="reference-image-frame"
        onDragOver={(event) => event.preventDefault()}
        onDrop={handlePhotoDrop}
      >
        {variantPhotos.length > 0 ? (
          <>
            <img className="reference-img" src={variantPhotos[0]} alt={`Imagen principal de ${name || "la pieza"}`} />
            <button
              type="button"
              className="photo-remove-button primary-photo-remove"
              onClick={() => removePhoto(0)}
              title="Quitar la imagen de referencia"
              aria-label="Quitar la imagen de referencia"
            >
              <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">delete</span>
            </button>
          </>
        ) : (
          <p className="empty-image-message">
            Arrastra una foto aquí o agrégala con el botón «Agregar fotos».
          </p>
        )}
      </div>
      <div className="other-images-heading">
        <h3 className="image-section-title">
          {hasMultipleVariants && <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">alt_route</span>}
          Otras imágenes
        </h3>
      </div>
      <div className="reference-thumbnails">
        {variantPhotos.slice(1).map((photo, photoIndex) => (
          <div className="reference-thumbnail-wrap" key={`${photo}-${photoIndex + 1}`}>
            <button
              type="button"
              className="reference-thumbnail"
              onClick={() => setPrimaryPhoto(photoIndex + 1)}
              title="Usar esta foto como imagen de referencia"
              aria-label={`Usar foto ${photoIndex + 2} como imagen de referencia`}
            >
              <img src={photo} alt={`Foto ${photoIndex + 2} de ${name || "la pieza"}`} />
            </button>
            {variantPhotos.length > 2 && (
              <>
                <button
                  type="button"
                  className="thumbnail-reorder-button thumbnail-reorder-left"
                  onClick={() => moveSecondaryPhoto(photoIndex, -1)}
                  disabled={photoIndex === 0}
                  title={`Mover foto ${photoIndex + 2} a la izquierda`}
                  aria-label={`Mover foto ${photoIndex + 2} a la izquierda`}
                >
                  <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">chevron_left</span>
                </button>
                <button
                  type="button"
                  className="thumbnail-reorder-button thumbnail-reorder-right"
                  onClick={() => moveSecondaryPhoto(photoIndex, 1)}
                  disabled={photoIndex === variantPhotos.length - 2}
                  title={`Mover foto ${photoIndex + 2} a la derecha`}
                  aria-label={`Mover foto ${photoIndex + 2} a la derecha`}
                >
                  <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">chevron_right</span>
                </button>
              </>
            )}
            <button
              type="button"
              className="photo-remove-button thumbnail-photo-remove"
              onClick={() => removePhoto(photoIndex + 1)}
              title={`Quitar foto ${photoIndex + 2}`}
              aria-label={`Quitar foto ${photoIndex + 2}`}
            >
              <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">close</span>
            </button>
          </div>
        ))}
        {variantPhotos.length === 0 && (
          <p className="empty-thumbnails-message">Las fotos de esta variante aparecerán aquí.</p>
        )}
      </div>
    </div>
  );
}