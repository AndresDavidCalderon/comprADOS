import "./welcome.css";
import Collares from '../../collares/Collares'
import Manillas from '../../manillas/Manillas'
import Aretes from '../../aretes/Aretes'
import { productCatalog } from '@/data/products'
import { useState, useEffect, useRef } from 'react'
import searchIcon from "@/assets/search.svg"
import hamburguer from "@/assets/hamburguer.svg"
import david1 from "@/assets/showreel/david1.jpg"
import david2 from "@/assets/showreel/david2.jpg"
import david3 from "@/assets/showreel/david3.jpg"
import laura from "@/assets/showreel/laura.jpg"

const showreelImages = [david1, david2, david3]
const REEL_INTERVAL_MS = 4000

export default function Welcome({ addToCart, onNavigate, onLoginClick, onHeroVisibilityChange, onOpenMenu, onOpenSearch }) {
    const [activeImage, setActiveImage] = useState(0)
    const heroRef = useRef(null)

    // Rota las imágenes del reel. Depende de activeImage para que, al
    // seleccionar una foto manualmente, el temporizador se reinicie y no salte
    // de inmediato a la siguiente.
    useEffect(() => {
        const timer = setTimeout(() => {
            setActiveImage((current) => (current + 1) % showreelImages.length)
        }, REEL_INTERVAL_MS)
        return () => clearTimeout(timer)
    }, [activeImage])

    // Informa a la app cuándo el hero está a la vista para ocultar/mostrar la navbar.
    // Usamos histéresis (dos umbrales distintos para ocultar vs. mostrar) para
    // evitar el parpadeo cuando el usuario se detiene justo en la transición.
    useEffect(() => {
        const node = heroRef.current
        if (!node || typeof onHeroVisibilityChange !== 'function') return

        // Zona muerta: la navbar se oculta mientras el fondo del hero esté por
        // debajo de HIDE_AT, y solo reaparece cuando el hero casi se ha ido
        // (bottom <= SHOW_AT). Entre ambos umbrales se conserva el estado.
        const SHOW_AT = 100
        const HIDE_AT = 320
        // Estado deseado (hero a la vista => navbar oculta). Lo calculamos de
        // forma idempotente y lo empujamos siempre, para sincronizar aunque
        // el contenido bajo el hero cambie de altura (p. ej. si el backend
        // falla y la página queda demasiado corta para hacer scroll).
        let heroInView = true
        let frame = 0

        const evaluate = () => {
            frame = 0
            const { bottom } = node.getBoundingClientRect()
            if (bottom <= SHOW_AT) {
                heroInView = false
            } else if (bottom >= HIDE_AT) {
                heroInView = true
            }
            // Si está entre umbrales, mantiene el valor previo (histéresis).
            onHeroVisibilityChange(heroInView)
        }

        const onScroll = () => {
            if (frame) return
            frame = requestAnimationFrame(evaluate)
        }

        evaluate()
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', onScroll)
        // El contenido bajo el hero puede cambiar de altura tras cargar (o
        // fallar) el backend; observamos el documento para reevaluar entonces.
        const resizeObserver = new ResizeObserver(onScroll)
        resizeObserver.observe(document.documentElement)

        return () => {
            window.removeEventListener('scroll', onScroll)
            window.removeEventListener('resize', onScroll)
            resizeObserver.disconnect()
            if (frame) cancelAnimationFrame(frame)
        }
    }, [onHeroVisibilityChange])

    const go = (page) => {
        if (typeof onNavigate === 'function') onNavigate(page)
    }

    return (
        <>
            <section className="hero" ref={heroRef} aria-label="Bienvenida">
                <div className="hero-controls">
                    <button
                        type="button"
                        className="hero-icon-btn hero-search-btn"
                        aria-label="Buscar"
                        title="Buscar"
                        onClick={() => onOpenSearch?.()}
                    >
                        <img src={searchIcon} alt="" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        className="hero-icon-btn hero-account-btn"
                        aria-label="Mi cuenta"
                        title="Mi cuenta"
                        onClick={() => onLoginClick?.()}
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                            <circle cx="12" cy="7" r="4"></circle>
                        </svg>
                    </button>
                    <button
                        type="button"
                        className="hero-icon-btn hero-menu-btn"
                        aria-label="Abrir menú"
                        title="Abrir menú"
                        onClick={() => onOpenMenu?.()}
                    >
                        <img src={hamburguer} alt="" aria-hidden="true" />
                    </button>
                </div>

                <div className="hero-content">
                    <div className="hero-title-card">
                        <h1>Bienvenidos a ADOS</h1>
                    </div>

                    <div className="hero-copy">
                        <div className="hero-subtitle-card">
                            <p>Encuentra piezas hechas a mano con diseños únicos</p>
                        </div>
                        <nav className="hero-categories" aria-label="Categorías">
                            <button type="button" className="hero-category-btn" onClick={() => go('collares')}>COLLARES</button>
                            <button type="button" className="hero-category-btn" onClick={() => go('manillas')}>MANILLAS</button>
                            <button type="button" className="hero-category-btn" onClick={() => go('aretes')}>ARETES</button>
                        </nav>
                    </div>

                    <div className="hero-reel">
                        {showreelImages.map((image, index) => (
                            <img
                                key={image}
                                src={image}
                                alt=""
                                aria-hidden="true"
                                className={`hero-reel-image ${index === activeImage ? 'is-active' : ''}`}
                            />
                        ))}
                        <div className="hero-reel-dots" role="tablist" aria-label="Seleccionar foto">
                            {showreelImages.map((image, index) => (
                                <button
                                    key={image}
                                    type="button"
                                    role="tab"
                                    aria-selected={index === activeImage}
                                    aria-label={`Ver foto ${index + 1}`}
                                    className={`hero-reel-dot ${index === activeImage ? 'is-active' : ''}`}
                                    onClick={() => setActiveImage(index)}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            <Collares
                products={productCatalog.collares.products}
                onAddToCart={addToCart}
                title={productCatalog.collares.title}
                subtitle={productCatalog.collares.subtitle}
            />
            <Manillas
                products={productCatalog.manillas.products}
                onAddToCart={addToCart}
                title={productCatalog.manillas.title}
                subtitle={productCatalog.manillas.subtitle}
            />
            <Aretes
                products={productCatalog.aretes.products}
                onAddToCart={addToCart}
                title={productCatalog.aretes.title}
                subtitle={productCatalog.aretes.subtitle}
            />
        </>
    );
}
