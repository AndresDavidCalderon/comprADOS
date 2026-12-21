import { createContext, useEffect, useState } from 'react'

const CART_STORAGE_KEY = 'cartItems'

const loadCartItems = () => {
    try {
        const storedItems = localStorage.getItem(CART_STORAGE_KEY)
        if (storedItems === null) return []

        const parsedItems = JSON.parse(storedItems)
        if (Array.isArray(parsedItems)) return parsedItems

        console.error('Stored cart data is not an array.')
    } catch (error) {
        console.error('Unable to load cart from localStorage:', error)
    }

    return []
}

const cartContext = createContext({
    apiUrl: 'http://localhost:8000',
    checkOutEnabled: true,
    formEnabled: false,
})

export function CartProvider({ children, checkOutEnabled = true, formEnabled = false }) {
    const getCartItemId = (item) => item.variant_id ?? item.id
    const [cartItems, setCartItems] = useState(loadCartItems)

    useEffect(() => {
        try {
            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems))
        } catch (error) {
            console.error('Unable to save cart to localStorage:', error)
        }
    }, [cartItems])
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
    return <cartContext.Provider value={{ cartItems, setCartItems, addToCart, incrementQuantity, decrementQuantity, checkOutEnabled, formEnabled }}>{children}</cartContext.Provider>
}

export default cartContext;