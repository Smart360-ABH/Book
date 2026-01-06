import React, { useState } from 'react';
import * as back4app from '../services/back4appRest';
import { useUser } from '../context/UserContext';
import { Package, AlertCircle, CheckCircle } from 'lucide-react';

export const AddProductForm: React.FC<{
  vendorId: string;
  onSuccess?: (product?: any) => void;
  initialData?: any;
}> = ({ vendorId, onSuccess, initialData }) => {
  const isEditing = !!initialData;

  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    author: initialData?.author || '',
    category: initialData?.category || 'clothing',
    price: initialData?.price?.toString() || '',
    cost_price: initialData?.cost_price?.toString() || '',
    retail_price: initialData?.retail_price?.toString() || initialData?.price?.toString() || '',
    description: initialData?.description || '',
    stock: initialData?.stock?.toString() || ''
  });
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialData?.image || initialData?.imageUrl || null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0];
    if (f) {
      setFile(f);
      try {
        const url = URL.createObjectURL(f);
        setPreviewUrl(url);
      } catch (err) {
        setPreviewUrl(null);
      }
    } else {
      setFile(null);
      // Keep old preview if editing
      if (!isEditing) setPreviewUrl(null);
    }
  };

  const { user } = useUser();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!formData.title || !formData.category || (!formData.price && !formData.retail_price) || !formData.stock || !formData.cost_price) {
      setMessage({ type: 'error', text: 'Заполните все обязательные поля (Название, Категория, Розничная цена, Себестоимость, Остаток)' });
      return;
    }

    setLoading(true);
    try {
      if (!back4app.isInitialized()) {
        throw new Error('Back4App не инициализирован');
      }

      let imagePayload: any = undefined;
      if (file) {
        const sessionToken = user?.sessionToken;
        const uploaded = await back4app.uploadFile(file, sessionToken);
        imagePayload = uploaded; // { name, url }
      }

      const productPayload: any = {
        title: formData.title,
        author: formData.author || undefined,
        category: formData.category,
        price: parseFloat(formData.retail_price || formData.price),
        cost_price: parseFloat(formData.cost_price),
        retail_price: parseFloat(formData.retail_price || formData.price),
        description: formData.description,
        vendorId,
        vendorName: vendorId,
        stock: parseInt(formData.stock),
        rating: initialData?.rating || 5,
        status: initialData?.status || 'active',
      };

      if (imagePayload) {
        productPayload.image = imagePayload;
      }

      let result;
      if (isEditing) {
        const updateResult = await back4app.updateProduct(initialData.objectId, productPayload);
        result = { ...initialData, ...productPayload, ...updateResult };
        setMessage({ type: 'success', text: 'Товар успешно обновлен!' });
      } else {
        // For new products, we still want the image if uploaded, or it will be undefined
        result = await back4app.createProduct(productPayload);
        setMessage({ type: 'success', text: 'Товар успешно добавлен!' });
        setFormData({ title: '', author: '', category: 'clothing', price: '', cost_price: '', retail_price: '', description: '', stock: '' });
        setFile(null);
        if (previewUrl) {
          try { URL.revokeObjectURL(previewUrl); } catch { }
        }
        setPreviewUrl(null);
      }

      try {
        if (onSuccess) {
          onSuccess(result);
        }
      } catch { }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Ошибка сохранения товара';
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto p-6 bg-white dark:bg-slate-800 rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-slate-100 flex items-center gap-2">
        <Package size={24} /> {isEditing ? 'Редактировать товар' : 'Добавить товар'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Название *</label>
          <input type="text" name="title" value={formData.title} onChange={handleChange} placeholder="Введите название товара" className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100" />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Автор / Производитель</label>
          <input type="text" name="author" value={formData.author} onChange={handleChange} placeholder="Например: Donald Knuth" className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Категория *</label>
            <select name="category" value={formData.category} onChange={handleChange} className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100">
              <option value="clothing">Одежда</option>
              <option value="shoes">Обувь</option>
              <option value="electronics">Электроника</option>
              <option value="home">Для дома</option>
              <option value="kids">Детям</option>
              <option value="beauty">Красота</option>
              <option value="food">Продукты</option>
              <option value="sport">Спорт</option>
              <option value="auto">Авто</option>
              <option value="books">Книги</option>
              <option value="stationery">Канцелярия</option>
              <option value="other">Другое</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Розничная цена (₽) *</label>
            <input type="number" name="retail_price" value={formData.retail_price} onChange={(e) => {
              handleChange(e);
              setFormData(prev => ({ ...prev, price: e.target.value }));
            }} placeholder="150.00" step="0.01" className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Себестоимость (₽) *</label>
            <input type="number" name="cost_price" value={formData.cost_price} onChange={handleChange} placeholder="100.00" step="0.01" className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Остаток на складе *</label>
            <input type="number" name="stock" value={formData.stock} onChange={handleChange} placeholder="10" className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Количество на складе *</label>
          <input type="number" name="stock" value={formData.stock} onChange={handleChange} placeholder="10" className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100" />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Описание</label>
          <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Подробное описание товара..." rows={4} className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100" />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Фото товара</label>
          <input type="file" accept="image/*" onChange={handleFileChange} />
          {previewUrl && (<img src={previewUrl} alt="preview" className="mt-2 max-h-40 rounded" />)}
        </div>

        {message && (
          <div className={`p-3 rounded flex items-start gap-2 ${message.type === 'success' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-100' : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-100'}`}>
            {message.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
            <span>{message.text}</span>
          </div>
        )}

        <div className="flex gap-4">
          <button type="submit" disabled={loading} className="flex-1 py-2 px-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-semibold rounded transition">
            {loading ? 'Сохранение...' : (isEditing ? 'Обновить товар' : 'Добавить товар')}
          </button>

          {isEditing && (
            <button
              type="button"
              disabled={loading}
              onClick={async () => {
                if (!confirm('Вы уверены, что хотите удалить этот товар?')) return;
                setLoading(true);
                try {
                  await back4app.deleteProduct(initialData.objectId);
                  setMessage({ type: 'success', text: 'Товар удален!' });
                  if (onSuccess) onSuccess(null);
                } catch (err) {
                  console.error(err);
                  setMessage({ type: 'error', text: 'Ошибка удаления' });
                } finally {
                  setLoading(false);
                }
              }}
              className="py-2 px-4 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-semibold rounded transition"
            >
              Удалить
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default AddProductForm;

