import { useState, useContext, useEffect, useRef } from 'react'
import Navbar from './components/navbar/Navbar'
import Login from './components/login/Login'
import './App.css'
import AdvertsManager from './components/pages/administrador-anuncios/AdvertsManager'
import AuthContext from './context/AuthContext'
import ApiContext from './context/ApiContext'
import CartDrawer from './components/cart/CartDrawer'
import Checkout from './components/cart/Checkout'
import NotiManager from './components/pages/administrador-notificaciones/NotiManager'
import Detalles from './components/detalles-producto/Detalles'
import WhatsAppButton from './components/WhatsAppButton/WhatsAppButton'
import { WHATSAPP_NUMBER } from './utils/whatsapp'
import Welcome from '@/components/pages/welcome/Welcome'
import cartContext from './context/CartContext.jsx'
import Collares from './components/collares/Collares'
import Manillas from './components/manillas/Manillas'
import Aretes from './components/aretes/Aretes'
import Search from '@/components/pages/search/Search'
import { productCatalog } from './data/products'
import { closestSpanishColorName } from './utils/colors'
import Footer from './components/footer/Footer'

function App() {
  const [currentPage, setCurrentPage] = useState('home')
  const [showLogin, setShowLogin] = useState(false)
  const [isCartOpen, setIsCartOpen] = useState(false)
  // Arranca en true: la app inicia en 'home' con el hero arriba, así evitamos
  // que la navbar parpadee y empuje el layout antes de que el observer dispare.
  const [heroVisible, setHeroVisible] = useState(true)
  const [menuOpenSignal, setMenuOpenSignal] = useState(0)
  const [searchOpenSignal, setSearchOpenSignal] = useState(0)
  const previousCartAmount = useRef(0)
  const { apiUrl } = useContext(ApiContext)
  const { cartItems, setCartItems, addToCart, incrementQuantity, decrementQuantity, checkOutEnabled, formEnabled } = useContext(cartContext)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('payment');
    const sessionId = params.get('session_id');

    if (paymentStatus === 'success' && sessionId) {
      window.history.replaceState({}, document.title, window.location.pathname);

      fetch(`${apiUrl}/carrito/confirmar-pago`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId })
      })
        .then((res) => {
          if (!res.ok) throw new Error('Error al confirmar pago');
          return res.json();
        })
        .then((data) => {
          setCartItems([]);
          alert(`¡Pago exitoso! Pedido #${data.pedido_id} creado.`);
        })
        .catch((err) => {
          console.error(err);
          setCartItems([]);
          alert('¡Pago exitoso!');
        });
    } else if (paymentStatus === 'cancel') {
      window.history.replaceState({}, document.title, window.location.pathname);
      alert('El pago fue cancelado.');
    }
  }, [apiUrl]);


  const finalizarCompra = async (datosCliente, metodoPago) => {

  const venta = {
    cliente: datosCliente,
    productos: cartItems,
    metodoPago,
    fecha: new Date().toISOString(),
    total: cartItems.reduce(
      (acc, item) => acc + item.price * item.quantityOnCart,
      0
    )
  };

  console.log("Venta creada:", venta);

    /*
    //Después aquí irá el fetch al backend para el POST de la venta
    //Sería algo así
    await fetch("http://localhost:8000/ventas", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(venta)
    });
    */

    setCartItems([]);
    setIsCartOpen(false);
    setCurrentPage('checkout');
    alert("¡Compra realizada con éxito!");
  };

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantityOnCart, 0)
  const auth = useContext(AuthContext)

  if ((!auth.isAuthenticated) && (currentPage === 'adverts' || currentPage === 'notice')) {
    setCurrentPage('home')
  }

  const searchProducts = (term) => {
    setSearchTerm(term);
    setCurrentPage('search');
  }

  const renderPage = () => {
    switch(currentPage) {
      case 'collares':
        return (
          <Collares
            products={productCatalog.collares.products}
            onAddToCart={addToCart}
            title={productCatalog.collares.title}
            subtitle={productCatalog.collares.subtitle}
          />
        )
      case 'manillas':
        return (
          <Manillas
            products={productCatalog.manillas.products}
            onAddToCart={addToCart}
            title={productCatalog.manillas.title}
            subtitle={productCatalog.manillas.subtitle}
          />
        )
      case 'aretes':
        return (
          <Aretes
            products={productCatalog.aretes.products}
            onAddToCart={addToCart}
            title={productCatalog.aretes.title}
            subtitle={productCatalog.aretes.subtitle}
          />
        )
      case 'checkout':
        return (
          <Checkout
            items={cartItems}
            onSuccess={() => { setCartItems([]); setCurrentPage('home') }}
            onCancel={() => setCurrentPage('home')}
          />
        )
      case 'notice':
        return <NotiManager />
      case 'adverts':
        return <AdvertsManager />
        case 'search':
          return <Search term={searchTerm} />
      default:
        return (
          <Welcome
            addToCart={addToCart}
            onNavigate={setCurrentPage}
            onLoginClick={() => setShowLogin(true)}
            onHeroVisibilityChange={setHeroVisible}
            onOpenMenu={() => setMenuOpenSignal((count) => count + 1)}
            onOpenSearch={() => setSearchOpenSignal((count) => count + 1)}
          />
        )
    }
  }

  const irACheckout = () => {
    setIsCartOpen(false);
    setCurrentPage('checkout');
  };

  const continuarPorWhatsApp = () => {
    const productsMessage = cartItems.map((item) => {
      const variants = Array.isArray(item.variants) ? item.variants : []
      const variantIndex = variants.findIndex(
        (variant) => String(variant.id) === String(item.variant_id),
      )
      const variant = item.variant_id != null
        ? variants[variantIndex] ?? item
        : null
      const variantName = typeof variant?.name === 'string' ? variant.name.trim() : ''
      const variantColors = item.variant_kind === 'color' && Array.isArray(variant?.color_data)
        ? variant.color_data.map(closestSpanishColorName).filter(Boolean)
        : []
      const variantDetails = [
        variantName ? `Variante: ${variantName}` : null,
        variantColors.length > 0 ? `Colores: ${variantColors.join(', ')}` : null,
      ].filter(Boolean)
      const variantLine = variantDetails.length > 0
        ? `  ${variantDetails.join(' · ')}`
        : variants.length > 1 && variant
          ? `  Variante: ${variantIndex >= 0 ? `Variante ${variantIndex + 1}` : 'Variante seleccionada'}`
          : null

      return [
        `- Producto: ${item.name}`,
        variantLine,
        `  Cantidad: ${item.quantityOnCart}`,
      ].filter(Boolean).join('\n')
    }).join('\n\n')
    const message = `¡Hola! Quiero realizar este pedido:\n${productsMessage}`
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const newCartCount = cartItems.reduce((acc, item) => acc + item.quantityOnCart, 0);
  if (newCartCount > previousCartAmount.current) {
    previousCartAmount.current = newCartCount;
    setIsCartOpen(true);
  }

  previousCartAmount.current = newCartCount;

  const search = (term) => {
    setSearchTerm(term);
    setCurrentPage('search');
  }

  return (
    <div className="app-shell">
      <Navbar
        onLoginClick={() => setShowLogin(true)}
        onNavigate={setCurrentPage}
        onCartClick={() => setIsCartOpen((prev) => !prev)}
        cartCount={cartCount}
        search={search}
        currentPage={currentPage}
        hidden={currentPage === 'home' && heroVisible}
        openMenuSignal={menuOpenSignal}
        openSearchSignal={searchOpenSignal}
      />
      <main className="app-content">{renderPage()}</main>
      <Footer />
      {checkOutEnabled && (
        <CartDrawer
          isOpen={isCartOpen}
          items={cartItems}
          onClose={() => setIsCartOpen(false)}
          onIncrement={incrementQuantity}
          onDecrement={decrementQuantity}
          onCheckout={irACheckout}
          formEnabled={formEnabled}
          onWhatsApp={()=>{continuarPorWhatsApp(); setCartItems([]); setIsCartOpen(false)}}
        />
      )}
      <Detalles />
      <WhatsAppButton />
      {showLogin && <Login onClose={() => setShowLogin(false)} onNavigate={setCurrentPage}  />}
    </div>
  )
}

export default App
