import { useState,useEffect,useContext } from "react"
import "./AdvertsManager.css"
import CreateAdvert from "./CreateAdvert";
import AdvertCard from "./AdvertCard";
import "@/buttons.css"
import ApiContext from "@/context/ApiContext";
import { readAdvertDraft } from "@/utils/advertDraft";

export default function AdvertsManager() {
    const [currentPage, setCurrentPage] = useState('list')
    const [advertList, setAdvertList] = useState([])
    const [editingProduct, setEditingProduct] = useState(null)
    const [initialDraft, setInitialDraft] = useState(null)
    const [draft, setDraft] = useState(() => readAdvertDraft())
    const [loadError, setLoadError] = useState(false)
    const [loading, setLoading] = useState(true)
    const { apiUrl } = useContext(ApiContext);

    const fetchAdverts = async () => {
        setLoading(true)
        try {
            const response = await fetch(`${apiUrl}/productos/`)
            if (!response.ok) {
                throw new Error("No se pudieron cargar los anuncios")
            }
            setAdvertList(await response.json())
            setLoadError(false)
        } catch {
            setLoadError(true)
            setAdvertList([])
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        let active = true
        const loadInitial = async () => {
            try {
                const response = await fetch(`${apiUrl}/productos/`)
                if (!response.ok) {
                    throw new Error("No se pudieron cargar los anuncios")
                }
                const data = await response.json()
                if (!active) return
                setAdvertList(data)
                setLoadError(false)
            } catch {
                if (!active) return
                setLoadError(true)
                setAdvertList([])
            } finally {
                if (active) setLoading(false)
            }
        }
        loadInitial()
        return () => { active = false }
    }, [])


    const deleteAdvert = async (advert) => {
        if (!window.confirm(`¿Eliminar el anuncio "${advert.name}"? Esta acción no se puede deshacer.`)) {
            return
        }

        try {
            const response = await fetch(`${apiUrl}/productos/${advert.id}`, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ token: localStorage.getItem("token") })
            })
            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.detail || "No se pudo eliminar el anuncio.")
            }
            fetchAdverts()
        } catch (error) {
            alert(error.message || "No se pudo eliminar el anuncio.")
        }
    }

    const startEdit = (advert) => {
        setEditingProduct(advert)
        setInitialDraft(null)
        setCurrentPage('create')
    }

    const switchShow = (advertId, show) => {
        const advert = advertList.find(a => a.id === advertId)
        const payload = { producto: { is_hidden: !show }, token: localStorage.getItem('token') }
        if (show && advert && advert.quantity <= 0) {
            payload.quantity = 1
        }

        fetch(`${apiUrl}/productos/${advertId}?token=${localStorage.getItem('token')}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        })
        .then(() => fetchAdverts())
    }

    const afterPublish = () => {
        setInitialDraft(null)
        setDraft(readAdvertDraft())
        setCurrentPage('list')
        fetchAdverts()
    }

    const startNewAdvert = () => {
        setEditingProduct(null)
        setInitialDraft(null)
        setCurrentPage('create')
    }

    const editDraft = () => {
        const storedDraft = readAdvertDraft()
        if (!storedDraft) {
            setDraft(null)
            return
        }
        // Drafts are only ever kept for new adverts, never for edits of a
        // published one, so there is no existing product to re-link.
        setEditingProduct(null)
        setInitialDraft(storedDraft)
        setCurrentPage('create')
    }

    const backToList = () => {
        setInitialDraft(null)
        setDraft(readAdvertDraft())
        setCurrentPage('list')
    }

    const VisibleAdverts = advertList.filter(advert => !advert.is_hidden && advert.quantity > 0)
    const nonVisibleAdverts = advertList.filter(advert => advert.is_hidden || advert.quantity <= 0)
    const page = () => {
        switch (currentPage) {
            case 'list':
                return (
                    <div>
                        <h1>Anuncios</h1>
                        <div className="advert-actions">
                            <button onClick={startNewAdvert} className="btn btn-primary advert-action-btn">
                                <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">add</span>
                                Publicar nuevo anuncio
                            </button>
                            {draft && (
                                <button onClick={editDraft} className="btn btn-primary advert-action-btn">
                                    <span className="material-symbols-outlined notranslate" translate="no" aria-hidden="true">edit_square</span>
                                    Editar borrador
                                </button>
                            )}
                        </div>
                        {loading ? (
                            <p className="advert-list-state">Cargando anuncios...</p>
                        ) : loadError ? (
                            <p className="advert-list-state advert-list-error">
                                Ocurrió un error detrás de escenas. No se pudieron cargar los anuncios.
                            </p>
                        ) : (
                            <>
                                <h2>Visibles</h2>
                                <div className="managed-product-list">
                                    {VisibleAdverts.map(advert => (
                                        <AdvertCard 
                                            key={advert.id} 
                                            advert={advert} 
                                            onHide={() => switchShow(advert.id, false)} 
                                            onShow={() => switchShow(advert.id, true)} 
                                            onEdit={() => startEdit(advert)} 
                                            onDelete={() => deleteAdvert(advert)}
                                        />
                                    ))}
                                    {VisibleAdverts.length === 0 && <p>No hay anuncios visibles</p>}
                                </div>
                                <h2>Ocultos</h2>
                                <div className="managed-product-list">
                                    {nonVisibleAdverts.map(advert => (
                                        <AdvertCard 
                                            key={advert.id} 
                                            advert={advert} 
                                            onHide={() => switchShow(advert.id, false)} 
                                            onShow={() => switchShow(advert.id, true)} 
                                            onEdit={() => startEdit(advert)} 
                                            onDelete={() => deleteAdvert(advert)}
                                        />
                                    ))}
                                    {nonVisibleAdverts.length === 0 && <p>No hay anuncios ocultos o sin disponibilidad</p>}
                                </div>
                            </>
                        )}
                    </div>
                    )
            case 'create':
                return (
                    <div>
                        <button className="btn-contrast" onClick={backToList}>Volver a la lista</button>
                        <CreateAdvert onPublish={() => afterPublish()} editingProduct={editingProduct} initialDraft={initialDraft} switchShow={switchShow} />
                    </div>
                )
            default:
                return null
        }
    }
    return <div className="product-manager">{page()}</div>
}