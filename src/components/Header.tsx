
import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, User, Search, MapPin, Menu, X, Monitor, LogOut } from 'lucide-react';
import { useMarket } from '../context/MarketContext';
import { useUser } from '../context/UserContext';
import { MegaMenu } from './MegaMenu';

export const Header: React.FC = () => {
    const { cart, searchQuery, setSearchQuery, isDarkMode, toggleTheme } = useMarket();
    const { user, logout } = useUser();
    const navigate = useNavigate();

    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const timeoutRef = useRef<any>(null);

    const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        navigate('/catalog');
    };

    const handleProfileEnter = () => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        setIsProfileOpen(true);
    };

    const handleProfileLeave = () => {
        timeoutRef.current = setTimeout(() => setIsProfileOpen(false), 300);
    };

    return (
        <header className="sticky top-0 z-50 bg-white dark:bg-[#1e1e1e] shadow-md transition-colors duration-300">

            {/* --- TOP BAR (Thin) --- */}
            <div className="bg-[#f5f5f7] dark:bg-[#121212] text-xs py-1.5 border-b border-gray-200 dark:border-white/5">
                <div className="container mx-auto px-4 flex justify-between items-center text-gray-600 dark:text-gray-400">
                    <div className="flex items-center gap-4">
                        <button className="flex items-center gap-1 hover:text-purple-600 transition">
                            <MapPin className="w-3 h-3" />
                            <span>Абхазия</span>
                        </button>
                        <span className="text-gray-300">|</span>
                        <Link to="/about" className="hover:text-purple-600 hidden sm:inline">О компании</Link>
                        <Link to="/delivery" className="hover:text-purple-600 hidden sm:inline">Доставка</Link>
                    </div>
                    <div className="flex items-center gap-4">
                        <Link to="/become-seller" className="text-purple-600 font-medium hover:underline">Продавайте на Горизонте</Link>
                        <button onClick={toggleTheme} className="hover:text-purple-600 flex items-center gap-1">
                            <Monitor className="w-3 h-3" /> {isDarkMode ? 'Светлая' : 'Темная'}
                        </button>
                    </div>
                </div>
            </div>

            {/* --- MAIN BAR (Search & Icons) --- */}
            <div className="py-4 bg-gradient-to-r from-purple-700 via-violet-600 to-purple-800 text-white">
                <div className="container mx-auto px-4 flex items-center gap-4 md:gap-8 justify-between">

                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2 shrink-0 group">
                        <div className="relative w-10 h-10 md:w-12 md:h-12 bg-white rounded-xl flex items-center justify-center shadow-lg transform group-hover:scale-105 transition-transform duration-300">
                            <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-br from-purple-600 to-pink-500">Г</span>
                        </div>
                        <div className="hidden md:flex flex-col">
                            <span className="text-xl font-bold tracking-tight leading-none">ГОРИЗОНТ</span>
                            <span className="text-[10px] tracking-widest opacity-80 uppercase">Маркетплейс</span>
                        </div>
                    </Link>

                    {/* Catalog Button */}
                    <Link
                        to="/categories"
                        className="hidden md:flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg backdrop-blur-sm transition font-semibold shrink-0"
                    >
                        <Menu className="w-5 h-5" />
                        Каталог
                    </Link>

                    {/* Search Bar (Wide) */}
                    <form onSubmit={handleSearch} className="flex-1 max-w-2xl relative">
                        <div className="relative group">
                            <input
                                type="text"
                                placeholder="Искать на Горизонте..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full h-11 pl-5 pr-12 rounded-xl border-2 border-transparent bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:border-pink-400 shadow-inner text-sm md:text-base transition-all"
                            />
                            <button
                                type="submit"
                                className="absolute right-1 top-1 h-9 w-12 bg-purple-600 hover:bg-purple-500 text-white rounded-lg flex items-center justify-center transition-colors"
                            >
                                <Search className="w-5 h-5" />
                            </button>
                        </div>
                    </form>

                    {/* Right Icons */}
                    <div className="hidden md:flex items-center gap-2 lg:gap-6 shrink-0">
                        {/* Auth */}
                        <div className="relative" onMouseEnter={handleProfileEnter} onMouseLeave={handleProfileLeave}>
                            <Link to={user ? "/profile" : "/login"} className="flex flex-col items-center gap-1 group">
                                <User className="w-6 h-6 opacity-90 group-hover:opacity-100 group-hover:scale-110 transition" />
                                <span className="text-[11px] font-medium opacity-90 group-hover:text-white">{user ? user.name?.split(' ')[0] : 'Войти'}</span>
                            </Link>

                            {/* Dropdown */}
                            {user && isProfileOpen && (
                                <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 text-gray-800 dark:text-gray-200">
                                    <div className="px-4 py-3 border-b dark:border-slate-700 bg-gray-50 dark:bg-slate-700/30">
                                        <p className="font-bold text-sm truncate">{user.name}</p>
                                        <p className="text-xs text-gray-500">{user.email}</p>
                                    </div>
                                    <div className="py-1">
                                        <Link to="/profile" className="block px-4 py-2 text-sm hover:bg-purple-50 dark:hover:bg-slate-700 text-purple-600">Мой профиль</Link>
                                        <Link to="/buyer-orders" className="block px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-slate-700">Мои заказы</Link>
                                        {user.role === 'vendor' && <Link to="/vendor" className="block px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-slate-700">Кабинет продавца</Link>}
                                        {user.role === 'admin' && <Link to="/admin" className="block px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-slate-700">Админка</Link>}
                                    </div>
                                    <div className="border-t dark:border-slate-700 mt-1 pt-1">
                                        <button onClick={logout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2">
                                            <LogOut className="w-4 h-4" /> Выйти
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <Link to="/favorites" className="flex flex-col items-center gap-1 group">
                            <Heart className="w-6 h-6 opacity-90 group-hover:opacity-100 group-hover:scale-110 transition" />
                            <span className="text-[11px] font-medium opacity-90 group-hover:text-white">Избранное</span>
                        </Link>

                        <Link to="/cart" className="flex flex-col items-center gap-1 group relative">
                            <div className="relative">
                                <ShoppingCart className="w-6 h-6 opacity-90 group-hover:opacity-100 group-hover:scale-110 transition" />
                                {cartCount > 0 && (
                                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-pink-500 text-white text-[10px] mobile-menu-badge flex items-center justify-center rounded-full border border-purple-800">
                                        {cartCount}
                                    </span>
                                )}
                            </div>
                            <span className="text-[11px] font-medium opacity-90 group-hover:text-white">Корзина</span>
                        </Link>
                    </div>

                </div>
            </div>

            {/* --- MEGA MENU BAR --- */}
            <div className="hidden md:block">
                <MegaMenu />
            </div>
        </header>
    );
};
