import { useState,useEffect,useContext } from "react"
import "./AdvertsManager.css"
import CreateAdvert from "./CreateAdvert";
import AdvertCard from "./AdvertCard";
import "@/buttons.css"
import ApiContext from "@/context/ApiContext";

export default function AdvertsManager() {
    const [currentPage, setCurrentPage] = useState('list')
    const [advertList, setAdvertList] = useState([])
    const [editingProduct, setEditingProduct] = useState(null)
    const { apiUrl } = useContext(ApiContext);

    const fetchAdverts = () => {
        fetch(`${apiUrl}/productos/`)
        .then(response => response.json())
        .then(data => setAdvertList(data))
    }

    useEffect(() => {
        fetchAdverts()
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
        setCurrentPage('list')
        fetchAdverts()
    }

    const afterPublish = () => {
        setCurrentPage('list')
        fetchAdverts()
    }

    const VisibleAdverts = advertList.filter(advert => !advert.is_hidden && advert.quantity > 0)
    const nonVisibleAdverts = advertList.filter(advert => advert.is_hidden || advert.quantity <= 0)
    const page = () => {
        switch (currentPage) {
            case 'list':
                return (
                    <div>
                        <h1>Anuncios</h1>
                        <button onClick={() => {setCurrentPage('create'); setEditingProduct(null)}} className="btn btn-primary">Publicar nuevo anuncio</button>
                        <h2>Visibles</h2>
                        <div className="advert-list">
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
                        <div className="advert-list">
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
                    </div>
                    )
            case 'create':
                return (
                    <div>
                        <button className="btn-contrast" onClick={() => setCurrentPage('list')}>Volver a la lista</button>
                        <CreateAdvert onPublish={() => afterPublish()} editingProduct={editingProduct} switchShow={switchShow} />
                    </div>
                )
            default:
                return null
        }
    }
    return <div className="adverts-manager">{page()}</div>
}