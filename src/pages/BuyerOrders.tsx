import React, { useEffect, useState } from 'react';
import { useUser } from '../context/UserContext';
import * as back4app from '../services/back4appRest';
import { OrderDetails as Order, OrderStatus } from '../types';
import { Loader, Package, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export const BuyerOrders: React.FC = () => {
    const { user } = useUser();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user?.objectId) {
            loadOrders();
        }
    }, [user]);

    const loadOrders = async () => {
        setLoading(true);
        try {
            console.log('[BuyerOrders] Loading orders for user:', user?.objectId, user?.username);
            const data = await back4app.getOrdersByUser(user?.objectId || '');
            console.log('[BuyerOrders] Raw data received:', data);

            let results: any[] = [];
            if (Array.isArray(data)) results = data;
            else if (data && Array.isArray((data as any).results)) results = (data as any).results;

            console.log('[BuyerOrders] Parsed results:', results.length, 'orders');

            // Map to Order interface
            const mapped: Order[] = results.map((o: any) => ({
                id: o.objectId || o.id,
                objectId: o.objectId || o.id,
                items: o.items || [],
                total: o.total || 0,
                status: o.status || 'pending',
                createdAt: o.createdAt,
                date: o.createdAt,
                customerName: o.customerName || 'Unknown',
                phone: o.phone || '',
                city: o.city || '',
                address: o.address || '',
                paymentMethod: o.paymentMethod || 'cash'
            }));

            console.log('[BuyerOrders] Mapped orders:', mapped);
            setOrders(mapped);
        } catch (err) {
            console.error('[BuyerOrders] Error loading orders:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = async (orderId: string, items: any[]) => {
        if (!window.confirm('Вы уверены, что хотите отменить этот заказ?')) return;

        try {
            // 1. Update Order Status
            await back4app.updateOrder(orderId, { status: 'cancelled' });

            // 2. Release Reserved Stock
            // We need to iterate items and decrease 'reserved' for each product
            for (const item of items) {
                if (item.productId) {
                    try {
                        // Fetch current product to get fresh 'reserved' count
                        const product = await back4app.getProductById(item.productId);
                        if (product) {
                            const currentReserved = product.reserved || 0;
                            const newReserved = Math.max(0, currentReserved - item.quantity);
                            await back4app.updateProduct(item.productId, { reserved: newReserved });
                        }
                    } catch (e) {
                        console.error('Failed to release stock for item', item.productId, e);
                    }
                }
            }

            alert('Заказ отменен, средства вернутся на ваш счет.');
            loadOrders(); // Reload
        } catch (err) {
            alert('Ошибка при отмене заказа');
            console.error(err);
        }
    };

    if (loading) return <div className="min-h-screen flex center items-center justify-center"><Loader className="animate-spin" /></div>;

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-2xl font-bold mb-6">Мои заказы</h1>

            {orders.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-lg">
                    <Package className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                    <p className="text-gray-500">У вас пока нет заказов</p>
                    <Link to="/" className="text-indigo-600 hover:underline mt-2 inline-block">Перейти к покупкам</Link>
                </div>
            ) : (
                <div className="space-y-4">
                    {orders.map(order => (
                        <div key={order.objectId} className="bg-white border rounded-lg p-4 shadow-sm">
                            <div className="flex justify-between items-start mb-4 border-b pb-2">
                                <div>
                                    <div className="font-bold text-lg">Заказ #{order.objectId.slice(-4)}</div>
                                    <div className="text-sm text-gray-500">от {new Date(order.createdAt).toLocaleDateString()}</div>
                                </div>
                                <div className="text-right">
                                    <div className="font-bold text-xl text-indigo-600">{order.total} ₽</div>
                                    <div className={`text-sm font-medium px-2 py-0.5 rounded inline-block mt-1 
                    ${order.status === 'completed' ? 'bg-green-100 text-green-800' :
                                            order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                                'bg-yellow-100 text-yellow-800'}`}>
                                        {order.status === 'pending' ? 'Новый' :
                                            order.status === 'completed' ? 'Завершен' :
                                                order.status === 'cancelled' ? 'Отменен' :
                                                    order.status === 'shipped' ? 'В доставке' : order.status}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2 mb-4">
                                {order.items.map((item: any, idx: number) => (
                                    <div key={idx} className="flex justify-between text-sm">
                                        <span className="flex items-center gap-2">
                                            <span className="bg-gray-100 px-2 rounded text-xs">x{item.quantity}</span>
                                            {item.title}
                                        </span>
                                        <span>{item.price * item.quantity} ₽</span>
                                    </div>
                                ))}
                            </div>

                            {order.status === 'pending' && (
                                <div className="flex justify-end">
                                    <button
                                        onClick={() => handleCancel(order.objectId, order.items)}
                                        className="px-4 py-2 border border-red-200 text-red-600 rounded hover:bg-red-50 transition text-sm"
                                    >
                                        Отменить заказ
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
