
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, Truck, ShieldCheck, Clock, RotateCcw } from 'lucide-react';
import { useMarket } from '../context/MarketContext';
import { ProductCard } from '../components/ProductCard';
import { HeroSlider } from '../components/HeroSlider';

export const Home: React.FC = () => {
    const { products } = useMarket();

    // Mock selections ensuring we have enough items
    const dealsOfDay = products.length > 0 ? products.slice(0, 6) : [];
    const bestSellers = products.length > 0 ? products.slice(6, 12) : [];
    const newArrivals = products.filter(p => p.isNew).slice(0, 6);

    return (
        <div className="space-y-12 pb-12 overflow-x-hidden">

            {/* 1. HERO MAIN SLIDER */}
            <div className="container mx-auto px-4 mt-6">
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Left: Main Slider */}
                    <div className="flex-1 w-full">
                        <HeroSlider />
                    </div>
                </div>
            </div>

            {/* 2. MINI BANNERS (Quick Actions) */}
            <div className="container mx-auto px-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        { title: 'Скидки до -50%', sub: 'На одежду', color: 'bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300' },
                        { title: 'Новинки недели', sub: 'Уже в каталоге', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300' },
                        { title: 'Быстрая доставка', sub: 'По Сухуму', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' },
                        { title: 'Премиум бренды', sub: 'Оригиналы', color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' },
                    ].map((b, i) => (
                        <Link key={i} to="/catalog" className={`${b.color} p-4 rounded-xl flex flex-col justify-center items-start hover:shadow-md transition transform hover:-translate-y-1`}>
                            <span className="font-bold text-lg leading-tight">{b.title}</span>
                            <span className="text-xs opacity-80 mt-1">{b.sub}</span>
                        </Link>
                    ))}
                </div>
            </div>

            {/* 3. STORIES / BRANDS (Oval UI) - Optional visual filler */}
            <div className="container mx-auto px-4 overflow-x-auto no-scrollbar py-2">
                <div className="flex gap-4">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                        <div key={i} className="flex flex-col items-center gap-2 shrink-0 cursor-pointer group">
                            <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 p-[2px] group-hover:scale-105 transition-transform">
                                <div className="w-full h-full bg-white dark:bg-[#1e1e1e] rounded-full p-1">
                                    <img src={`https://source.unsplash.com/random/100x100?logo,sig=${i}`} alt="Brand" className="w-full h-full rounded-full object-cover" />
                                </div>
                            </div>
                            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Бренд {i}</span>
                        </div>
                    ))}
                </div>
            </div>


            {/* 4. PRODUCT RAIL: Deals of Day */}
            {dealsOfDay.length > 0 && (
                <section className="container mx-auto px-4">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            🔥 Товары дня
                        </h2>
                        <Link to="/catalog" className="text-purple-600 font-medium hover:text-purple-700 flex items-center gap-1">
                            Смотреть все <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                    {/* Horizontal Scroll Rail */}
                    <div className="flex overflow-x-auto gap-4 pb-4 -mx-4 px-4 scroll-smooth no-scrollbar">
                        {dealsOfDay.map(product => (
                            <div key={product.id} className="w-[160px] md:w-[220px] shrink-0">
                                <ProductCard product={product} />
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* 5. POPULAR CATEGORIES TILES */}
            <section className="container mx-auto px-4">
                <h2 className="text-2xl md:text-3xl font-bold mb-6 text-gray-900 dark:text-white">Популярные категории</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {[
                        { name: 'Одежда', img: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=400&q=80', link: '/catalog?category=clothing' },
                        { name: 'Обувь', img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80', link: '/catalog?category=shoes' },
                        { name: 'Электроника', img: 'https://images.unsplash.com/photo-1498049381929-281883069407?auto=format&fit=crop&w=400&q=80', link: '/catalog?category=electronics' },
                        { name: 'Для дома', img: 'https://images.unsplash.com/photo-1484101403633-562f891dc89a?auto=format&fit=crop&w=400&q=80', link: '/catalog?category=home' },
                        { name: 'Красота', img: 'https://images.unsplash.com/photo-1596462502278-27bfdd403eda?auto=format&fit=crop&w=400&q=80', link: '/catalog?category=beauty' },
                        { name: 'Детям', img: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=400&q=80', link: '/catalog?category=kids' },
                    ].map((cat, i) => (
                        <Link key={i} to={cat.link} className="relative h-32 md:h-40 rounded-xl overflow-hidden group">
                            <img src={cat.img} alt={cat.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                            <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors" />
                            <span className="absolute bottom-3 left-3 text-white font-bold text-lg">{cat.name}</span>
                        </Link>
                    ))}
                </div>
            </section>

            {/* 6. PRODUCT RAIL: New Arrivals */}
            {newArrivals.length > 0 && (
                <section className="container mx-auto px-4">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
                            ✨ Новинки
                        </h2>
                        <Link to="/catalog?sort=new" className="text-purple-600 font-medium hover:text-purple-700 flex items-center gap-1">
                            Смотреть все <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                        {newArrivals.map(product => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                </section>
            )}

            {/* 7. SERVICE FEATURES (Trust Badges) */}
            <section className="container mx-auto px-4 py-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-white dark:bg-[#1e1e1e] p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 text-purple-600 rounded-full flex items-center justify-center shrink-0">
                            <Truck className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-900 dark:text-gray-100">Быстрая доставка</h4>
                            <p className="text-xs text-gray-500">По всей Абхазии</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-pink-100 dark:bg-pink-900/30 text-pink-600 rounded-full flex items-center justify-center shrink-0">
                            <ShieldCheck className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-900 dark:text-gray-100">Гарантия качества</h4>
                            <p className="text-xs text-gray-500">Проверенные продавцы</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-full flex items-center justify-center shrink-0">
                            <RotateCcw className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-900 dark:text-gray-100">Легкий возврат</h4>
                            <p className="text-xs text-gray-500">14 дней на раздумья</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-full flex items-center justify-center shrink-0">
                            <Clock className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-900 dark:text-gray-100">Поддержка 24/7</h4>
                            <p className="text-xs text-gray-500">Всегда на связи</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};
