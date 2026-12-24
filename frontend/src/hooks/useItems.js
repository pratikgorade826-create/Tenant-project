import { useCallback, useEffect, useRef, useState } from 'react';
import {
    fetchProjects as fetchProjectsApi,
    fetchProjectById,
    createProject,
    updateProject,
    deleteProject,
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
    return error?.response?.data?.message || error?.message || fallbackMessage;
}

export function useItems() {
    const [items, setItems] = useState([]);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 6, totalPages: 0 });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const isMountedRef = useRef(true);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    const fetchItems = useCallback(async (query = {}) => {
        setLoading(true);
        setError(null);

        try {
            const result = await fetchProjectsApi(query);

            if (isMountedRef.current) {
                setItems(result.projects);
                setPagination({
                    total: result.total,
                    page: result.page,
                    limit: result.limit,
                    totalPages: result.totalPages,
                });
            }

            return result;
        } catch (err) {
            const message = getErrorMessage(err, 'Failed to load workspace projects.');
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

    const getProjectDetails = useCallback(async (id) => {
        setError(null);
        try {
            return await fetchProjectById(id);
        } catch (err) {
            const message = getErrorMessage(err, 'Failed to fetch project details.');
            if (isMountedRef.current) {
                setError(message);
            }
            return null;
        }
    }, []);

    const addItem = useCallback(async (payload) => {
        setError(null);

        try {
            const created = await createProject(payload);

            if (created && isMountedRef.current) {
                setItems((prev) => [created, ...prev]);
                setPagination((prev) => ({
                    ...prev,
                    total: prev.total + 1,
                    totalPages: Math.ceil((prev.total + 1) / (prev.limit || 6)),
                }));
            }

            return created;
        } catch (err) {
            const message = getErrorMessage(err, 'Failed to create project.');
            if (isMountedRef.current) {
                setError(message);
            }
            return null;
        }
    }, []);

    const editItem = useCallback(async (id, payload) => {
        setError(null);

        try {
            const updated = await updateProject(id, payload);

            if (updated && isMountedRef.current) {
                setItems((prev) =>
                    prev.map((item) => (getItemId(item) === id ? updated : item))
                );
            }

            return updated;
        } catch (err) {
            const message = getErrorMessage(err, 'Failed to update project.');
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
                    setError('Project not found.');
                }
                return null;
            }

            const nextStatus = getNextStatus(targetItem.status);
            return editItem(id, { status: nextStatus });
        },
        [items, editItem]
    );

    const removeItem = useCallback(async (id) => {
        setError(null);

        try {
            await deleteProject(id);

            if (isMountedRef.current) {
                setItems((prev) => prev.filter((item) => getItemId(item) !== id));
                setPagination((prev) => {
                    const nextTotal = Math.max(0, prev.total - 1);
                    return {
                        ...prev,
                        total: nextTotal,
                        totalPages: Math.ceil(nextTotal / (prev.limit || 6)),
                    };
                });
            }

            return true;
        } catch (err) {
            const message = getErrorMessage(err, 'Failed to delete project.');
            if (isMountedRef.current) {
                setError(message);
            }
            return false;
        }
    }, []);

    return {
        items,
        pagination,
        loading,
        error,
        fetchItems,
        getProjectDetails,
        addItem,
        editItem,
        toggleStatus,
        removeItem,
    };
}
