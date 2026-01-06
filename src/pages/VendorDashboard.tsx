import React from 'react';
import { Plus, LayoutDashboard, ShoppingBag, ShoppingCart, Settings, Package, Edit2, Trash2, Loader, Upload, ArrowUpDown, CheckSquare, Square, MessageSquare } from 'lucide-react';
import { useUser } from '../context/UserContext';
import AddProductForm from '../components/AddProductForm';
import { CsvUpload } from '../components/CsvUpload';
import { Navigate } from 'react-router-dom';
import * as back4app from '../services/back4appRest';
import { calculateDelivery, formatDeliveryDate } from '../services/logistics';
import { Truck } from 'lucide-react';

import { MessagesTab } from '../components/MessagesTab';

type TabType = 'dashboard' | 'products' | 'warehouse' | 'orders' | 'messages' | 'settings' | 'history';

interface VendorProduct {
  objectId: string;
  title: string;
  price: number;
  stock?: number;
  category?: string;
  description?: string;
  vendorId?: string;

  image?: string;
  imageUrl?: string;
  status?: string;
  cost_price?: number;
  retail_price?: number;
  reserved?: number;
}

interface Order {
  objectId: string;
  items: any[];
  total: number;
  status: string;
  createdAt: string;
  customerName?: string;
  email?: string;
  phone?: string;
  city?: string;
  address?: string;
  shippingAddress?: string;
}

// PII Masking Utilities
const maskName = (name: string = 'Unknown') => {
  return name.charAt(0) + '***';
};


const maskEmail = (email: string = '') => {
  if (!email) return '***@***.com';
  const [user, domain] = email.split('@');
  return user.charAt(0) + '***@' + domain;
};

const maskPhone = (phone: string = '') => {
  if (!phone) return '+7 *** *** ** **';
  return phone.slice(0, 4) + ' *** *** ' + phone.slice(-2);
};

const translateStatus = (status: string) => {
  const map: any = {
    'pending': 'Новый',
    'processing': 'В обработке',
    'confirmed': 'Подтвержден',
    'shipped': 'Отправлен',
    'completed': 'Выполнен',
    'cancelled': 'Отменен',
    'returned': 'Возврат'
  };
  return map[status] || status;
};

const CATEGORY_LABELS: Record<string, string> = {
  clothing: 'Одежда',
  shoes: 'Обувь',
  electronics: 'Электроника',
  home: 'Для дома',
  kids: 'Детям',
  beauty: 'Красота',
  food: 'Продукты',
  sport: 'Спорт',
  auto: 'Авто',
  books: 'Книги',
  stationery: 'Канцелярия',
  other: 'Другое'
};

export const VendorDashboard: React.FC = () => {
  const { user, logout, isLoading: userLoading } = useUser();
  const [activeTab, setActiveTab] = React.useState<TabType>('dashboard');
  const [vendorProducts, setVendorProducts] = React.useState<VendorProduct[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [showAdd, setShowAdd] = React.useState(false);
  const [showCsv, setShowCsv] = React.useState(false);
  const [editingProduct, setEditingProduct] = React.useState<VendorProduct | null>(null);

  // New features state
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [sortConfig, setSortConfig] = React.useState({ key: 'title', direction: 'asc' });
  const [selectedCategory, setSelectedCategory] = React.useState<string>('all');

  // Orders State
  const [vendorOrders, setVendorOrders] = React.useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = React.useState(false);

  const handleStatusChange = async (order: Order, newStatus: string) => {
    try {
      const oldStatus = order.status;
      if (oldStatus === newStatus) return;

      const updates: { [productId: string]: { stockAdj: number; reservedAdj: number } } = {};
      order.items.forEach(item => {
        const pid = item.productId;
        if (!updates[pid]) updates[pid] = { stockAdj: 0, reservedAdj: 0 };
        if ((oldStatus === 'cancelled') && (newStatus === 'pending' || newStatus === 'processing' || newStatus === 'confirmed')) {
          updates[pid].reservedAdj += item.quantity;
        }
        if ((oldStatus === 'pending' || oldStatus === 'processing' || oldStatus === 'confirmed') && (newStatus === 'shipped' || newStatus === 'completed')) {
          updates[pid].stockAdj -= item.quantity;
          updates[pid].reservedAdj -= item.quantity;
        }
        if ((oldStatus === 'pending' || oldStatus === 'processing' || oldStatus === 'confirmed') && (newStatus === 'cancelled')) {
          updates[pid].reservedAdj -= item.quantity;
        }
        if ((oldStatus === 'shipped' || oldStatus === 'completed') && (newStatus === 'returned')) {
          updates[pid].stockAdj += item.quantity;
        }
      });

      await back4app.updateOrder(order.objectId, { status: newStatus });
      setVendorOrders(prev => prev.map(o => o.objectId === order.objectId ? { ...o, status: newStatus } : o));

      // CRITICAL: Call Cloud Function for stock deduction when completing order
      if ((oldStatus === 'pending' || oldStatus === 'processing' || oldStatus === 'confirmed') &&
        (newStatus === 'completed' || newStatus === 'shipped')) {
        try {
          console.log(`[VendorDashboard] Calling deductStockByOrder for order ${order.objectId}`);
          const result = await back4app.deductStockByOrder(order.objectId);
          console.log('[VendorDashboard] Stock deduction result:', result);

          if (result && !result.success) {
            console.warn('[VendorDashboard] Stock already deducted (idempotent):', result.message);
          }
        } catch (cloudErr) {
          console.error('[VendorDashboard] Cloud Function error:', cloudErr);
          // Don't fail the entire operation if Cloud Function fails
          // The local stock update below will still happen
        }
      }

      for (const [pid, adj] of Object.entries(updates)) {
        const product = vendorProducts.find(p => p.objectId === pid);
        if (product) {
          const newPhysical = Math.max(0, (product.stock || 0) + adj.stockAdj);
          const newReserved = Math.max(0, (product.reserved || 0) + adj.reservedAdj);
          await back4app.updateProduct(pid, { stock: newPhysical, reserved: newReserved });
          setVendorProducts(prev => prev.map(p => p.objectId === pid ? { ...p, stock: newPhysical, reserved: newReserved } : p));
        }
      }
    } catch (err) {
      console.error(err);
      alert('Ошибка при смене статуса');
    }
  };

  const handleItemReturn = async (order: Order, itemIndex: number) => {
    if (!window.confirm('Оформить возврат для этого товара?')) return;
    try {
      const item = order.items[itemIndex];
      // 1. Update Product Stock (Return to shelf)
      if (item.productId) {
        try {
          const product = await back4app.getProductById(item.productId);
          if (product) {
            const newStock = (product.stock || 0) + item.quantity;
            await back4app.updateProduct(item.productId, { stock: newStock });
            // Update local product state
            setVendorProducts(prev => prev.map(p => p.objectId === item.productId ? { ...p, stock: newStock } : p));
          }
        } catch (e) { console.error('Stock update failed', e); }
      }

      // 2. Update Item Status in Order
      const newItems = [...order.items];
      newItems[itemIndex] = { ...item, status: 'returned' };

      await back4app.updateOrder(order.objectId, { items: newItems });

      // Update local order state
      setVendorOrders(prev => prev.map(o => o.objectId === order.objectId ? { ...o, items: newItems } : o));
      alert('Возврат оформлен: товар вернулся на склад.');
    } catch (err) {
      console.error(err);
      alert('Ошибка при оформлении возврата');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm('Вы уверены, что хотите удалить этот заказ? Это действие необратимо.')) return;
    try {
      await back4app.deleteOrder(orderId);
      setVendorOrders(prev => prev.filter(o => o.objectId !== orderId));
      alert('Заказ удален');
    } catch (err) {
      console.error(err);
      alert('Ошибка при удалении заказа');
    }
  };

  // Sorting and Filtering Logic
  const sortedProducts = React.useMemo(() => {
    let sortable = [...vendorProducts];

    // Filter by Category
    if (selectedCategory !== 'all') {
      sortable = sortable.filter(p => p.category === selectedCategory);
    }

    if (sortConfig.key) {
      sortable.sort((a: any, b: any) => {
        if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
        if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortable;
  }, [vendorProducts, sortConfig, selectedCategory]);

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const toggleAll = () => {
    if (selectedIds.size === vendorProducts.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(vendorProducts.map(p => p.objectId)));
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Удалить выбранные товары (${selectedIds.size})?`)) return;
    setLoading(true);
    let successCount = 0;
    let failCount = 0;
    let lastError = '';

    const ids = Array.from(selectedIds);
    try {
      // Process sequentially to avoid rate limiting
      for (const id of ids) {
        try {
          await back4app.deleteProduct(String(id));
          setVendorProducts(prev => prev.filter(p => p.objectId !== id));
          // Remove from selection as we go (optional, but good visual feedback if we updated state here)
          // But we'll verify connection first. Better to update local state optimistically or after loop.
          successCount++;
        } catch (e: any) {
          console.error(`Failed to delete ${id}`, e);
          failCount++;
          lastError = e.message || String(e);
        }
      }

      // Update selection to remove deleted items
      const newSet = new Set(selectedIds);
      // We are simpler: we re-filter vendorProducts based on success
      // Actually we've been filtering vendorProducts iteratively above? 
      // No, setVendorProducts above relies on functional update, that works.

      // Re-cleanup selection for deleted items
      setVendorProducts(current => {
        const survivors = current.map(p => p.objectId);
        setSelectedIds(prev => {
          const next = new Set(prev);
          ids.forEach(id => { if (!survivors.includes(id)) next.delete(id); });
          return next;
        });
        return current;
      });

      if (failCount > 0) {
        alert(`Удалено: ${successCount}. Ошибок: ${failCount}.\nПоследняя ошибка: ${lastError}`);
      } else {
        // If all success, clear selection fully
        setSelectedIds(new Set());
      }

    } catch (err: any) {
      alert('Критическая ошибка при удалении: ' + (err.message || err));
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    const load = async () => {
      if (!user?.objectId) return;
      setLoading(true);
      try {
        const all = await back4app.getProducts(200);
        const list = Array.isArray(all) ? all : (all && Array.isArray((all as any).results) ? (all as any).results : []);
        // Map raw parse objects to VendorProduct
        const mapped = (list || []).filter((p: any) => {
          const vId = p.vendorId || (p.get && p.get('vendorId')) || (p.attributes && p.attributes.vendorId);
          return vId === user.objectId;
        }).map((p: any) => {
          // If p is a Parse Object, it might have attributes/get/id
          const attrs = p.attributes || p;
          const objectId = p.objectId || p.id;

          return {
            objectId: objectId,
            title: attrs.title,
            price: attrs.price,
            stock: attrs.stock,
            category: attrs.category,
            description: attrs.description,
            vendorId: attrs.vendorId,
            image: attrs.image ? (attrs.image.url || attrs.image) : undefined,
            imageUrl: attrs.imageUrl,
            status: attrs.status,
            cost_price: attrs.cost_price,
            retail_price: attrs.retail_price || attrs.price,
            reserved: attrs.reserved || 0
          };
        });
        console.log('📦 VendorDashboard: Mapped products:', mapped.length, mapped.map(p => p.objectId));
        setVendorProducts(mapped);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  // Load Orders
  React.useEffect(() => {
    if (activeTab === 'orders' && user?.objectId) {
      const loadOrders = async () => {
        setOrdersLoading(true);
        try {
          // Fetch real orders for this vendor
          const data = await back4app.getOrdersForVendor(user.objectId);

          let results: any[] = [];
          if (Array.isArray(data)) results = data;
          else if (data && Array.isArray((data as any).results)) results = (data as any).results;

          // Map to Order interface
          const mappedOrders: Order[] = results.map((o: any) => ({
            objectId: o.objectId || o.id,
            items: o.items || [],
            total: o.total || 0,
            status: o.status || 'pending',
            createdAt: o.createdAt,
            customerName: o.customerName,
            email: o.email,
            phone: o.phone,
            city: o.city,
            address: o.address,
            shippingAddress: o.shippingAddress
          }));

          setVendorOrders(mappedOrders);
        } catch (e) {
          console.error('Failed to load vendor orders', e);
        } finally {
          setOrdersLoading(false);
        }
      };
      loadOrders();
    }
  }, [activeTab, user]);

  if (userLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader className="animate-spin text-indigo-600" size={48} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'vendor') {
    return <Navigate to="/login" replace />;
  }

  const handleDelete = (id: string) => {
    if (window.confirm('Удалить этот товар?')) {
      back4app.deleteProduct(id)
        .then(() => {
          setVendorProducts(prev => prev.filter(p => p.objectId !== id));
        })
        .catch(err => alert('Ошибка при удалении: ' + err.message));
    }
  };

  // Mobile Menu State
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-6">
        {/* Mobile Header */}
        <div className="md:hidden flex justify-between items-center mb-4">
          <div className="font-bold text-lg">Панель продавца</div>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 border rounded">
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>

        {/* Sidebar - Hidden on mobile unless toggled */}
        <aside className={`w-full md:w-64 ${mobileMenuOpen ? 'block' : 'hidden'} md:block mb-6 md:mb-0`}>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-lg border dark:border-slate-800 space-y-2">
            <div className="font-bold text-lg">Панель продавца</div>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full text-left px-3 py-2 rounded ${activeTab === 'dashboard' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100'}`}
            >
              <LayoutDashboard className="inline mr-2" /> Dashboard
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`w-full text-left px-3 py-2 rounded ${activeTab === 'products' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100'}`}
            >
              <ShoppingBag className="inline mr-2" /> Товары
            </button>
            <button
              onClick={() => setActiveTab('warehouse')}
              className={`w-full text-left px-3 py-2 rounded ${activeTab === 'warehouse' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100'}`}
            >
              <Package className="inline mr-2" /> Склад
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`w-full text-left px-3 py-2 rounded ${activeTab === 'orders' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100'}`}
            >
              <ShoppingCart className="inline mr-2" /> Заказы
            </button>
            <button
              onClick={() => setActiveTab('messages')}
              className={`w-full text-left px-3 py-2 rounded ${activeTab === 'messages' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100'}`}
            >
              <MessageSquare className="inline mr-2" /> Сообщения
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full text-left px-3 py-2 rounded ${activeTab === 'settings' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100'}`}
            >
              <Settings className="inline mr-2" /> Настройки
            </button>
            <div className="border-t pt-2 mt-2">
              <button onClick={logout} className="w-full text-left px-3 py-2 rounded text-red-600">Выйти</button>
            </div>
          </div>
        </aside>

        <main className="flex-1">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Dashboard</h1>
                <div className="text-sm text-gray-500">{vendorProducts.length} товаров</div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-800 p-4 rounded shadow">
                  <h3 className="font-bold mb-2">Краткая статистика</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-3 bg-slate-50 rounded">
                      Товары
                      <div className="font-bold mt-1">{vendorProducts.length}</div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded">
                      Заказы
                      <div className="font-bold mt-1">—</div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded">
                      Доход
                      <div className="font-bold mt-1">—</div>
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-4 rounded shadow">
                  <h3 className="font-bold mb-2">Последние действия</h3>
                  <div className="text-sm text-gray-500">Здесь будут показаны последние заказы и уведомления.</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'products' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Мои товары</h2>
                <div className="flex items-center gap-2">
                  {/* Bulk Actions */}
                  {selectedIds.size > 0 && (
                    <button
                      onClick={handleBulkDelete}
                      className="px-3 py-2 bg-red-100 text-red-700 rounded flex items-center gap-2 mr-4 animate-in fade-in"
                    >
                      <Trash2 size={18} /> Удалить ({selectedIds.size})
                    </button>
                  )}

                  {/* Sort Dropdown */}
                  <div className="flex border rounded overflow-hidden mr-2">
                    <button
                      onClick={() => setSortConfig({ key: 'price', direction: sortConfig.direction === 'asc' ? 'desc' : 'asc' })}
                      className={`px-3 py-2 text-sm flex items-center gap-1 ${sortConfig.key === 'price' ? 'bg-slate-100 font-bold' : ''}`}
                    >
                      Цена <ArrowUpDown size={14} />
                    </button>
                    <button
                      onClick={() => setSortConfig({ key: 'title', direction: sortConfig.direction === 'asc' ? 'desc' : 'asc' })}
                      className={`px-3 py-2 text-sm flex items-center gap-1 border-l ${sortConfig.key === 'title' ? 'bg-slate-100 font-bold' : ''}`}
                    >
                      Название <ArrowUpDown size={14} />
                    </button>
                  </div>

                  {/* Category Filter */}
                  <div className="mr-4">
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="px-3 py-2 text-sm border rounded bg-white dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="all">Все категории</option>
                      {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={() => setShowAdd(true)}
                    className="px-3 py-2 bg-indigo-600 text-white rounded flex items-center gap-2"
                  >
                    <Plus /> Добавить
                  </button>
                  <button
                    onClick={() => setShowCsv(true)}
                    className="px-3 py-2 bg-green-600 text-white rounded flex items-center gap-2"
                  >
                    <Upload size={20} /> Импорт CSV
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="py-20 text-center">
                  <Loader className="animate-spin mx-auto" />
                </div>
              ) : vendorProducts.length === 0 ? (
                <div className="py-12 text-center bg-white dark:bg-slate-800 rounded p-6">
                  Товары не найдены
                </div>
              ) : (
                <div className="grid gap-3">
                  <div className="flex items-center gap-2 mb-2 px-2 text-sm text-gray-500">
                    <button onClick={toggleAll} className="flex items-center gap-2 hover:text-indigo-600">
                      {selectedIds.size === vendorProducts.length && vendorProducts.length > 0 ? <CheckSquare size={18} /> : <Square size={18} />}
                      Выбрать все
                    </button>
                  </div>

                  {sortedProducts.map(p => (
                    <div
                      key={p.objectId}
                      className={`p-4 rounded shadow flex items-center justify-between transition-colors ${selectedIds.has(p.objectId) ? 'bg-indigo-50 border border-indigo-200' : 'bg-white dark:bg-slate-800'}`}
                    >
                      <div className="flex items-center gap-4">
                        <button onClick={() => toggleSelection(p.objectId)} className="text-gray-400 hover:text-indigo-600">
                          {selectedIds.has(p.objectId) ? <CheckSquare /> : <Square />}
                        </button>
                        <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden flex items-center justify-center">
                          {p.image || p.imageUrl ? (
                            <img src={p.image || p.imageUrl} className="w-full h-full object-cover" />
                          ) : (
                            <Package />
                          )}
                        </div>
                        <div>
                          <div className="font-bold">{p.title}</div>
                          <div className="text-sm text-gray-500">
                            <span className="inline-block px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-xs mr-2">
                              {CATEGORY_LABELS[p.category || 'other'] || p.category}
                            </span>
                            {p.price} ₽
                          </div>
                          <div className="mt-1">
                            {p.status === 'pending' ? (
                              <span className="px-2 py-0.5 text-xs rounded bg-yellow-100 text-yellow-800">На проверке</span>
                            ) : (
                              <span className="px-2 py-0.5 text-xs rounded bg-green-100 text-green-800">Активен</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 mt-2 text-xs text-gray-400">
                            <Truck size={12} />
                            <span>Доставка в мск: {calculateDelivery('Saint-Petersburg').daysMin}-{calculateDelivery('Saint-Petersburg').daysMax} дн.</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditingProduct(p)}
                          className="px-2 py-1 rounded border hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                        >
                          <Edit2 size={20} />
                        </button>
                        <button
                          onClick={() => handleDelete(p.objectId)}
                          className="px-2 py-1 rounded border text-red-600"
                        >
                          <Trash2 />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}


              {showAdd && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                  <div className="bg-white dark:bg-slate-800 rounded-lg w-full max-w-2xl p-6">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-xl font-bold">Добавить товар</h3>
                      <button onClick={() => setShowAdd(false)} className="text-gray-500">✕</button>
                    </div>
                    <AddProductForm vendorId={user.objectId} onSuccess={(created) => {
                      try {
                        const p = created && created.objectId ? created : null;
                        if (p) {
                          const mapped: VendorProduct = {
                            objectId: p.objectId,
                            title: p.title,
                            price: p.price || 0,
                            stock: p.stock,
                            category: p.category,
                            description: p.description,
                            vendorId: p.vendorId,

                            image: p.image ? (typeof p.image === 'string' ? p.image : p.image.url || (p.image && p.image.url)) : undefined,
                            imageUrl: p.imageUrl,
                            status: p.status || 'pending'
                          };
                          setVendorProducts(prev => [mapped, ...prev]);
                        }
                      } catch (err) {
                        console.error('onSuccess mapping failed', err);
                      }
                      setShowAdd(false);
                    }} />
                    <div className="mt-4 flex justify-end">
                      <button onClick={() => setShowAdd(false)} className="px-4 py-2 bg-indigo-600 text-white rounded">Готово</button>
                    </div>
                  </div>
                </div>
              )}

              {showCsv && (
                <CsvUpload
                  vendorId={user.objectId}
                  onClose={() => setShowCsv(false)}
                  onSuccess={(count, err) => {
                    setShowCsv(false);
                    if (err) {
                      alert(`Загружено: ${count} товаров. \nОшибки: ${err}`);
                    } else {
                      alert(`Успешно загружено товаров: ${count}`);
                    }
                    window.location.reload();
                  }}
                />
              )}

              {editingProduct && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                  <div className="bg-white dark:bg-slate-800 rounded-lg w-full max-w-2xl p-6 relative overflow-y-auto max-h-[90vh]">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-xl font-bold">Редактировать товар</h3>
                      <button onClick={() => setEditingProduct(null)} className="text-gray-500 hover:text-gray-700">✕</button>
                    </div>
                    <AddProductForm
                      vendorId={user.objectId}
                      initialData={editingProduct}
                      onSuccess={(updated) => {
                        if (updated) {
                          const p = updated.objectId ? updated : (updated.attributes ? { ...updated.attributes, objectId: updated.id } : updated);
                          const mapped: VendorProduct = {
                            objectId: p.objectId || p.id,
                            title: p.title,
                            price: p.price || 0,
                            stock: p.stock,
                            category: p.category,
                            description: p.description,
                            vendorId: p.vendorId,
                            image: p.image?.url || p.image || p.imageUrl,
                            imageUrl: p.imageUrl,
                            status: p.status
                          };

                          if (mapped.objectId) {
                            setVendorProducts(prev => {
                              const exists = prev.some(item => item.objectId === mapped.objectId);
                              if (exists) {
                                return prev.map(item => item.objectId === mapped.objectId ? mapped : item);
                              } else {
                                return [mapped, ...prev];
                              }
                            });
                          }
                        } else if (updated === null && editingProduct) {
                          // Handle deletion
                          const deletedId = editingProduct.objectId;
                          setVendorProducts(prev => prev.filter(p => p.objectId !== deletedId));
                        }
                        setEditingProduct(null);
                      }}
                    />
                    <div className="mt-4 flex justify-end">
                      <button onClick={() => setEditingProduct(null)} className="px-4 py-2 border rounded hover:bg-gray-100">Закрыть</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">Заказы</h2>
              {ordersLoading ? (
                <div className="py-20 text-center"><Loader className="animate-spin mx-auto" /></div>
              ) : vendorOrders.length === 0 ? (
                <div className="bg-white dark:bg-slate-800 p-6 rounded shadow text-center">Нет активных заказов</div>
              ) : (
                <div className="space-y-4">
                  {vendorOrders.map((order) => (
                    <div key={order.objectId} className="bg-white dark:bg-slate-800 p-4 rounded shadow border border-gray-100 dark:border-gray-700">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className="font-bold text-lg">Заказ #{order.objectId.slice(-4)}</span>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <div className="text-right text-sm text-gray-500">
                            <div>{new Date(order.createdAt).toLocaleDateString()}</div>
                            <div className="font-bold text-indigo-600">{order.total} ₽</div>
                          </div>
                          <select
                            value={order.status}
                            onChange={(e) => handleStatusChange(order, e.target.value)}
                            className="text-xs border rounded px-2 py-1 bg-white dark:bg-slate-800"
                          >
                            <option value="pending">Новый</option>
                            <option value="processing">В обработке</option>
                            <option value="confirmed">Подтвержден</option>
                            <option value="shipped">Отправлен</option>
                            <option value="completed">Выполнен</option>
                            <option value="cancelled">Отменен</option>
                            <option value="returned">Возврат</option>
                          </select>
                          <button
                            onClick={() => handleDeleteOrder(order.objectId)}
                            className="text-xs text-red-500 hover:text-red-700 underline pt-1"
                          >
                            Удалить
                          </button>
                        </div>
                      </div>

                      {/* ORDER DETAILS: VISIBLE TO VENDOR */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm bg-slate-50 dark:bg-slate-900 p-3 rounded mb-3">
                        <div>
                          <div className="text-gray-400 text-xs uppercase mb-1">Покупатель</div>
                          <div className="font-medium flex items-center gap-2 mb-1">
                            <div className="w-2 h-2 rounded-full bg-slate-400"></div>
                            {order.customerName || 'Без имени'}
                          </div>
                          <div className="text-gray-600">
                            {order.city && <span className="block">г. {order.city}</span>}
                            {order.address && <span className="block">{order.address}</span>}
                            {!order.city && !order.address && order.shippingAddress && <span className="block">{order.shippingAddress}</span>}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-400 text-xs uppercase mb-1">Контакты</div>
                          <div className="font-mono text-sm text-gray-800 dark:text-gray-200">
                            {order.phone && <div className="font-bold mb-1">{order.phone}</div>}
                            {order.email && <div>{order.email}</div>}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        {order.items.map((item: any, idx: number) => {
                          const profit = item.purchase_retail && item.purchase_cost
                            ? (item.purchase_retail - item.purchase_cost) * item.quantity
                            : (item.price - (item.cost_price || 0)) * item.quantity;

                          return (
                            <div key={idx} className="flex flex-col border-b border-gray-100 last:border-0 py-2">
                              <div className="flex justify-between text-sm mb-1">
                                <span className="font-medium">{item.title} x {item.quantity}</span>
                                <span>{item.price * item.quantity} ₽</span>
                              </div>
                              <div className="flex justify-between text-[10px] text-gray-400 italic">
                                <span>Себестоимость: {item.purchase_cost || '?'} ₽</span>
                                <span className={profit >= 0 ? 'text-green-500' : 'text-red-500'}>
                                  Прибыль: {profit.toLocaleString()} ₽
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">История продаж и возвратов</h2>
              <div className="overflow-x-auto bg-white dark:bg-slate-800 rounded-lg shadow border border-gray-100 dark:border-gray-700">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 dark:bg-slate-700 uppercase font-bold text-xs text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Дата</th>
                      <th className="px-4 py-3">Заказ</th>
                      <th className="px-4 py-3">Товар</th>
                      <th className="px-4 py-3">Тип</th>
                      <th className="px-4 py-3">Склад</th>
                      <th className="px-4 py-3">Финансы</th>
                      <th className="px-4 py-3">Прибыль</th>
                      <th className="px-4 py-3">Действия</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {vendorOrders.flatMap(order =>
                      order.items.map((item: any, idx: number) => {
                        const isReturned = item.status === 'returned';
                        const isCancelled = order.status === 'cancelled'; // Whole order cancelled
                        // If generic order is confirmed/completed, but item not returned -> Sale
                        // If order cancelled -> Cancel

                        let type = 'Продажа';
                        if (isReturned) type = 'Возврат';
                        else if (isCancelled) type = 'Отмена';
                        else if (order.status === 'pending') type = 'Ожидание';

                        const profit = item.purchase_retail && item.purchase_cost
                          ? (item.purchase_retail - item.purchase_cost) * item.quantity
                          : (item.price - (item.cost_price || 0)) * item.quantity;

                        const finalProfit = (type === 'Возврат' || type === 'Отмена') ? 0 : profit;
                        const stockChange = type === 'Возврат' ? `+${item.quantity}` : (type === 'Продажа' && (order.status === 'shipped' || order.status === 'completed')) ? `-${item.quantity}` : '0';

                        return { order, item, idx, type, finalProfit, stockChange };
                      })
                    ).sort((a, b) => new Date(b.order.createdAt).getTime() - new Date(a.order.createdAt).getTime())
                      .map((row, i) => (
                        <tr key={i} className={`hover:bg-gray-50 dark:hover:bg-slate-700 ${row.type === 'Возврат' ? 'bg-red-50 dark:bg-red-900/10' : ''}`}>
                          <td className="px-4 py-3">{new Date(row.order.createdAt).toLocaleDateString()}</td>
                          <td className="px-4 py-3">#{row.order.objectId.slice(-4)}</td>
                          <td className="px-4 py-3">
                            <div>{row.item.title}</div>
                            <div className="text-xs text-gray-400">x{row.item.quantity}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs font-bold 
                              ${row.type === 'Возврат' ? 'text-red-600 bg-red-100' :
                                (row.order.status === 'completed' ? 'text-green-600 bg-green-100' : 'text-blue-600 bg-blue-100')}`}>
                              {row.type}
                            </span>

                          </td>
                          <td className="px-4 py-3 font-mono">{row.stockChange}</td>
                          <td className="px-4 py-3">
                            {row.type === 'Возврат' ? (
                              <span className="text-red-500">-{row.item.price * row.item.quantity} ₽</span>
                            ) : (
                              <span>{row.item.price * row.item.quantity} ₽</span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-bold">
                            {row.type === 'Возврат' ? (
                              <span className="text-red-500 line-through">0 ₽</span> /* Logic: profit reversed */
                            ) : (
                              <span className={row.finalProfit > 0 ? 'text-green-600' : 'text-gray-400'}>{row.finalProfit} ₽</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {row.order.status === 'completed' && row.type !== 'Возврат' && (
                              <button
                                onClick={() => handleItemReturn(row.order, row.idx)}
                                className="text-xs text-red-600 hover:underline border border-red-200 px-2 py-1 rounded hover:bg-red-50"
                              >
                                Оформить возврат
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'warehouse' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Складской учет</h2>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md overflow-hidden border border-gray-100 dark:border-gray-700">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-gray-50 dark:bg-slate-700 text-slate-700 dark:text-slate-200 uppercase text-xs font-semibold">
                      <tr>
                        <th className="px-6 py-4">Товар</th>
                        <th className="px-6 py-4">На полке</th>
                        <th className="px-6 py-4">Резерв</th>
                        <th className="px-6 py-4">Доступно</th>
                        <th className="px-6 py-4">Себестоимость</th>
                        <th className="px-6 py-4">Маржа</th>
                        <th className="px-6 py-4">Действия</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                      {vendorProducts.map((p) => {
                        const margin = (p.retail_price || p.price) - (p.cost_price || 0);
                        const marginPercent = p.retail_price ? Math.round((margin / p.retail_price) * 100) : 0;
                        const available = (p.stock || 0) - (p.reserved || 0);
                        const isLowStock = available <= 2;

                        return (
                          <tr key={p.objectId} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition">
                            <td className="px-6 py-4">
                              <div className="font-medium text-slate-900 dark:text-slate-100">{p.title}</div>
                              <div className="text-xs text-gray-400">{p.category}</div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  className="w-16 px-2 py-1 border rounded dark:bg-slate-700 dark:border-slate-600 text-sm"
                                  defaultValue={p.stock}
                                  onBlur={async (e) => {
                                    const newStock = parseInt(e.target.value);
                                    if (newStock !== p.stock && !isNaN(newStock)) {
                                      try {
                                        await back4app.updateProduct(p.objectId, { stock: newStock });
                                        setVendorProducts(prev => prev.map(item =>
                                          item.objectId === p.objectId ? { ...item, stock: newStock } : item
                                        ));
                                      } catch (err) {
                                        alert('Ошибка обновления остатков');
                                      }
                                    }
                                  }}
                                />
                                <span className="text-xs text-gray-400">шт.</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-gray-500 font-mono text-sm">
                              {p.reserved || 0}
                            </td>
                            <td className="px-6 py-4">
                              <span className={`font-bold ${isLowStock ? 'text-orange-500 animate-pulse' : 'text-slate-900 dark:text-slate-100'}`}>
                                {available}
                              </span>
                              {isLowStock && (
                                <div className="text-[9px] text-orange-600 font-bold uppercase mt-1">S.O.S</div>
                              )}
                            </td>
                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                              {p.cost_price || 0} ₽
                            </td>
                            <td className="px-6 py-4">
                              <div className={`font-semibold ${margin > 0 ? 'text-green-600' : 'text-red-500'}`}>
                                {margin} ₽
                              </div>
                              <div className="text-[10px] text-gray-400">{marginPercent}%</div>
                            </td>
                            <td className="px-6 py-4">
                              <button
                                onClick={() => setEditingProduct(p)}
                                className="text-indigo-600 hover:text-indigo-800 p-1 rounded hover:bg-indigo-50 transition"
                              >
                                <Edit2 size={16} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    {vendorProducts.length > 0 && (
                      <tfoot className="bg-slate-50 dark:bg-slate-700/50 font-bold border-t-2 border-slate-200 dark:border-slate-600">
                        <tr>
                          <td className="px-6 py-4 text-slate-900 dark:text-slate-100 uppercase text-xs tracking-wider">Итого</td>
                          <td className="px-6 py-4 text-slate-900 dark:text-slate-100">
                            {vendorProducts.reduce((sum, p) => sum + (p.stock || 0), 0)}
                          </td>
                          <td className="px-6 py-4 text-gray-500">
                            {vendorProducts.reduce((sum, p) => sum + (p.reserved || 0), 0)}
                          </td>
                          <td className="px-6 py-4 text-slate-900 dark:text-slate-100">
                            {vendorProducts.reduce((sum, p) => sum + ((p.stock || 0) - (p.reserved || 0)), 0)}
                          </td>
                          <td className="px-6 py-4 text-slate-900 dark:text-slate-100">
                            {vendorProducts.reduce((sum, p) => sum + ((p.cost_price || 0) * (p.stock || 0)), 0).toLocaleString()} ₽
                          </td>
                          <td colSpan={2} className="px-6 py-4 text-green-600 dark:text-green-400">
                            {(
                              vendorProducts.reduce((sum, p) => sum + ((p.retail_price || p.price) * (p.stock || 0)), 0) -
                              vendorProducts.reduce((sum, p) => sum + ((p.cost_price || 0) * (p.stock || 0)), 0)
                            ).toLocaleString()} ₽
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
                {vendorProducts.length === 0 && (
                  <div className="py-12 text-center text-gray-500">Товары не найдены</div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'messages' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">Сообщения</h2>
              <MessagesTab />
            </div>
          )}
          {activeTab === 'settings' && (
            <div className="bg-white dark:bg-slate-800 p-6 rounded shadow">
              Настройки магазина
            </div>
          )}
        </main>
      </div >
    </div >
  );
};

export default VendorDashboard;
