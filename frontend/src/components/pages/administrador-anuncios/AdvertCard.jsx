import "./AdvertCard.css"

export default function AdvertCard({ advert, onEdit, onHide, onShow, onDelete }) {
    return (
        <div className="managed-product-card">
            <div>
                <h3 className="managed-product-title">{advert.name}</h3>
                <h4>${advert.price.toLocaleString('es-CO')}</h4>
                <h4>{advert.quantity} disponibles</h4>
            </div>
            <img
                className="managed-product-image"
                src={advert.photos[0] ? advert.photos[0] : ""}
                alt={advert.name} />
            <div className="managed-product-actions">
                <button type="button" className="btn btn-primary managed-product-action-btn" onClick={onEdit}>
                    Editar
                </button>{
                advert.is_hidden ? (
                    <button type="button" className="btn btn-primary managed-product-action-btn managed-product-show-btn" onClick={onShow}>
                        Mostrar
                    </button>
                ) : (
                    <button type="button" className="btn btn-primary managed-product-action-btn managed-product-hide-btn" onClick={onHide}>
                        Ocultar
                    </button>
                )
                }
                <button type="button" className="btn btn-primary managed-product-action-btn managed-product-delete-btn" onClick={onDelete}>
                    Eliminar
                </button>
            </div>
        </div>
    )
}