
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, ChevronRight } from 'lucide-react';

const CATEGORIES = [
    { id: 'clothing', name: 'Одежда', subs: ['Женская', 'Мужская', 'Детская', 'Обувь', 'Аксессуары'] },
    { id: 'electronics', name: 'Электроника', subs: ['Смартфоны', 'Ноутбуки', 'ТВ', 'Аудио', 'Гаджеты'] },
    { id: 'home', name: 'Для дома', subs: ['Текстиль', 'Декор', 'Кухня', 'Ванная', 'Освещение'] },
    { id: 'kids', name: 'Детям', subs: ['Игрушки', 'Коляски', 'Одежда', 'Школа', 'Питание'] },
    { id: 'beauty', name: 'Красота', subs: ['Косметика', 'Парфюмерия', 'Уход', 'Волосы', 'Макияж'] },
    { id: 'food', name: 'Продукты', subs: ['Бакалея', 'Напитки', 'Сладости', 'Чай/Кофе', 'Здоровое питание'] },
    { id: 'sport', name: 'Спорт', subs: ['Фитнес', 'Туризм', 'Велоспорт', 'Питание', 'Одежда'] },
    { id: 'auto', name: 'Авто', subs: ['Шины', 'Масла', 'Электроника', 'Запчасти', 'Аксессуары'] },
];

export const MegaMenu: React.FC = () => {
    const [activeCategory, setActiveCategory] = useState<string | null>(null);

    return (
        <div className="bg-white dark:bg-[#1e1e1e] border-b dark:border-slate-800 shadow-sm relative">
            <div className="container mx-auto px-4">
                <ul className="flex items-center gap-6 overflow-x-auto no-scrollbar text-sm font-medium">
                    {/* Burger Menu Item */}
                    <li className="group py-3 relative shrink-0">
                        <Link to="/categories" className="flex items-center gap-2 hover:text-purple-600 transition text-gray-700 dark:text-gray-300">
                            <Menu className="w-5 h-5" />
                            <span>Все категории</span>
                        </Link>
                    </li>

                    {/* Dynamic Categories */}
                    {CATEGORIES.map(cat => (
                        <li
                            key={cat.id}
                            className="py-3 shrink-0 relative group"
                            onMouseEnter={() => setActiveCategory(cat.id)}
                            onMouseLeave={() => setActiveCategory(null)}
                        >
                            <Link
                                to={`/catalog?category=${cat.id}`}
                                className="hover:text-purple-600 transition text-gray-700 dark:text-gray-300 py-3 block"
                            >
                                {cat.name}
                            </Link>

                            {/* Dropdown / Mega Menu */}
                            <div className={`absolute top-full left-0 w-64 bg-white dark:bg-slate-800 shadow-xl rounded-b-lg border border-gray-100 dark:border-slate-700 z-50 transition-all duration-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible translate-y-2 group-hover:translate-y-0`}>
                                <ul className="py-2">
                                    {cat.subs.map(sub => (
                                        <li key={sub}>
                                            <Link
                                                to={`/catalog?category=${cat.id}&sub=${sub}`}
                                                className="block px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-purple-600 hover:bg-gray-50 dark:hover:bg-slate-700/50 flex justify-between items-center group/item"
                                            >
                                                {sub}
                                                <ChevronRight className="w-4 h-4 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </li>
                    ))}

                    <li className="ml-auto py-3 shrink-0 text-red-500 font-medium">
                        <Link to="/catalog?sort=discount" className="hover:underline">🔥 Акции</Link>
                    </li>
                </ul>
            </div>
        </div>
    );
};
