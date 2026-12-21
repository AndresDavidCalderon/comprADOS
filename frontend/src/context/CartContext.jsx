import { createContext, useState } from 'react'

const cartContext = createContext({
    apiUrl: 'http://localhost:8000',
    checkOutEnabled: true,
    formEnabled: false,
})

export function CartProvider({ children, checkOutEnabled = true, formEnabled = false }) {
    const getCartItemId = (item) => item.variant_id ?? item.id
    const [cartItems, setCartItems] = useState([])
    const addToCart = (product) => {
    if (!checkOutEnabled) return

    setCartItems((prevItems) => {
        const productId = getCartItemId(product)
        const existingItem = prevItems.find((item) => getCartItemId(item) === productId)

        if (existingItem) {
        return prevItems.map((item) =>
            getCartItemId(item) === productId
            ? {
                ...item,
                quantityOnCart: item.quantityOnCart + 1,
                }
            : item,
        )
        }

        return [...prevItems, { ...product, quantityOnCart: 1 }]
    })
    }

    const incrementQuantity = (id) => {
        console.log('Decrementing quantity for item with id:', id);
        const item = cartItems.find(item => getCartItemId(item) === id);
        if (item.quantityOnCart < item.quantity) {
        setCartItems((prevItems) =>
            prevItems.map((item) =>
            getCartItemId(item) === id
                ? {
                    ...item,
                    quantityOnCart: item.quantityOnCart + 1,
                }
                : item,
        ))
        }
        
    }

    const decrementQuantity = (id) => {
        console.log('Decrementing quantity for item with id:', id);
        setCartItems((prevItems) =>
        prevItems
            .map((item) =>
            getCartItemId(item) === id
                ? {
                    ...item,
                    quantityOnCart: Math.max(0, item.quantityOnCart - 1),
                }
                : item,
            )
            .filter((item) => item.quantityOnCart > 0),
        )
    }
    return <cartContext.Provider value={{ cartItems, addToCart, incrementQuantity, decrementQuantity, checkOutEnabled, formEnabled }}>{children}</cartContext.Provider>
}

export default cartContext;