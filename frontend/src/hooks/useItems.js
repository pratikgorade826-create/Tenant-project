import { useCallback, useEffect, useRef, useState } from 'react';
import {
    fetchItems as fetchItemsApi,
    createItem,
    updateItem,
    deleteItem,
} from '../services/itemService';

const STATUS_ORDER = ['todo', 'in-progress', 'done'];

function getNextStatus(currentStatus) {
    const currentIndex = STATUS_ORDER.indexOf(currentStatus);
    if (currentIndex === -1) {
        return STATUS_ORDER[0];
    }
    return STATUS_ORDER[(currentIndex + 1) % STATUS_ORDER.length];
}

function getItemId(item) {
    return item?._id ?? item?.id;
}

function getErrorMessage(error, fallbackMessage) {
    return (
        error?.response?.data?.message ||
        error?.message ||
        fallbackMessage
    );
}

export function useItems() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const isMountedRef = useRef(true);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    const fetchItems = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const fetched = await fetchItemsApi();
            const normalized = Array.isArray(fetched) ? fetched : [];

            if (isMountedRef.current) {
                setItems(normalized);
            }

            return normalized;
        } catch (err) {
            const message = getErrorMessage(err, 'Failed to load workspace items.');
            if (isMountedRef.current) {
                setError(message);
            }
            return null;
        } finally {
            if (isMountedRef.current) {
                setLoading(false);
            }
        }
    }, []);

    const addItem = useCallback(async (payload) => {
        setError(null);

        try {
            const created = await createItem(payload);

            if (created && isMountedRef.current) {
                setItems((prev) => [...prev, created]);
            }

            return created;
        } catch (err) {
            const message = getErrorMessage(err, 'Failed to create item.');
            if (isMountedRef.current) {
                setError(message);
            }
            return null;
        }
    }, []);

    const toggleStatus = useCallback(
        async (id) => {
            const targetItem = items.find((item) => getItemId(item) === id);

            if (!targetItem) {
                if (isMountedRef.current) {
                    setError('Item not found.');
                }
                return null;
            }

            const nextStatus = getNextStatus(targetItem.status);
            setError(null);

            try {
                const updated = await updateItem(id, { status: nextStatus });

                if (isMountedRef.current) {
                    setItems((prev) =>
                        prev.map((item) =>
                            getItemId(item) === id
                                ? { ...item, ...(updated || { status: nextStatus }) }
                                : item
                        )
                    );
                }

                return updated;
            } catch (err) {
                const message = getErrorMessage(err, 'Failed to update item status.');
                if (isMountedRef.current) {
                    setError(message);
                }
                return null;
            }
        },
        [items]
    );

    const removeItem = useCallback(async (id) => {
        setError(null);

        try {
            await deleteItem(id);

            if (isMountedRef.current) {
                setItems((prev) => prev.filter((item) => getItemId(item) !== id));
            }

            return true;
        } catch (err) {
            const message = getErrorMessage(err, 'Failed to delete item.');
            if (isMountedRef.current) {
                setError(message);
            }
            return false;
        }
    }, []);

    return {
        items,
        loading,
        error,
        fetchItems,
        addItem,
        toggleStatus,
        removeItem,
    };
}
