
import React, { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingCart, Heart, User as UserIcon, Search, Home } from 'lucide-react';
import { useMarket } from '../context/MarketContext';
import { useUser } from '../context/UserContext';
import { AIAssistant } from './AIAssistant';
import * as back4app from '../services/back4appRest';
import { Header } from './Header';
import { Footer } from './Footer';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { cart } = useMarket();
  const { user } = useUser();
  const location = useLocation();

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  // Helper to check active route for bottom nav
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen flex flex-col font-sans bg-slate-50 dark:bg-slate-900 transition-colors duration-300">

      {/* Back4App initialization warning banner */}
      {!back4app.isInitialized() && (
        <div className="w-full bg-yellow-50 border-t border-b border-yellow-200 text-yellow-900 py-2 text-center text-sm z-[60]">
          Back4App не инициализирован. Проверьте env переменные.
        </div>
      )}

      {/* NEW HEADER */}
      <Header />

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 bg-slate-50 dark:bg-[#121212] transition-colors duration-300 pb-[70px] md:pb-0">
        {children}
      </main>

      {/* NEW FOOTER */}
      <Footer />

      {/* --- MOBILE BOTTOM NAVIGATION BAR (Preserved) --- */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-[#1e1e1e] border-t dark:border-slate-700 shadow-[0_-5px_10px_rgba(0,0,0,0.05)] z-50 px-2 pb-safe safe-area-bottom">
        <nav className="flex justify-between items-center h-[60px]">

          <Link to="/" className={`flex-1 flex flex-col items-center justify-center gap-1 h-full ${isActive('/') ? 'text-purple-600' : 'text-gray-400 dark:text-gray-500'}`}>
            <Home className={`w-6 h-6 ${isActive('/') ? 'fill-current' : ''}`} strokeWidth={isActive('/') ? 0 : 2} />
            <span className="text-[10px] font-medium">Главная</span>
          </Link>

          <Link to="/categories" className={`flex-1 flex flex-col items-center justify-center gap-1 h-full ${isActive('/categories') || isActive('/catalog') ? 'text-purple-600' : 'text-gray-400 dark:text-gray-500'}`}>
            <Search className="w-6 h-6" strokeWidth={2.5} />
            <span className="text-[10px] font-medium">Каталог</span>
          </Link>

          <Link to="/cart" className={`flex-1 flex flex-col items-center justify-center gap-1 h-full relative ${isActive('/cart') ? 'text-purple-600' : 'text-gray-400 dark:text-gray-500'}`}>
            <div className="relative">
              <ShoppingCart className={`w-6 h-6 ${isActive('/cart') ? 'fill-current' : ''}`} strokeWidth={isActive('/cart') ? 0 : 2} />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-pink-500 text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full border-2 border-white dark:border-[#1e1e1e]">
                  {cartCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-medium">Корзина</span>
          </Link>

          <Link to="/favorites" className={`flex-1 flex flex-col items-center justify-center gap-1 h-full ${isActive('/favorites') ? 'text-purple-600' : 'text-gray-400 dark:text-gray-500'}`}>
            <Heart className={`w-6 h-6 ${isActive('/favorites') ? 'fill-current' : ''}`} strokeWidth={isActive('/favorites') ? 0 : 2} />
            <span className="text-[10px] font-medium">Избранное</span>
          </Link>

          <Link to={user ? "/profile" : "/login"} className={`flex-1 flex flex-col items-center justify-center gap-1 h-full ${isActive('/profile') || isActive('/login') ? 'text-purple-600' : 'text-gray-400 dark:text-gray-500'}`}>
            <UserIcon className={`w-6 h-6 ${isActive('/profile') || isActive('/login') ? 'fill-current' : ''}`} strokeWidth={isActive('/profile') || isActive('/login') ? 0 : 2} />
            <span className="text-[10px] font-medium">Профиль</span>
          </Link>

        </nav>
      </div>

      <AIAssistant />
    </div>
  );
};