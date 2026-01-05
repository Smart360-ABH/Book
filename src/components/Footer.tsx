
import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Send, Smartphone } from 'lucide-react';

export const Footer: React.FC = () => {
    return (
        <footer className="bg-[#2d2d2d] text-gray-300 pt-12 pb-8 mt-auto hidden md:block border-t border-gray-700">
            <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">

                <div className="lg:col-span-2">
                    <Link to="/" className="flex items-center gap-2 mb-6">
                        <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center">
                            <span className="text-2xl font-black text-white">Г</span>
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold text-white leading-none">ГОРИЗОНТ</h3>
                            <p className="text-xs text-gray-400 uppercase tracking-widest">Маркетплейс</p>
                        </div>
                    </Link>
                    <p className="text-sm text-gray-400 mb-6 max-w-sm">
                        Первый маркетплейс Абхазии. Мы объединяем продавцов и покупателей, предоставляя удобный сервис, быструю доставку и гарантию качества.
                    </p>
                    <div className="flex gap-4">
                        <a href="#" className="w-10 h-10 bg-white/10 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors text-white">
                            <Instagram size={20} />
                        </a>
                        <a href="#" className="w-10 h-10 bg-white/10 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors text-white">
                            <Facebook size={20} />
                        </a>
                        <a href="#" className="w-10 h-10 bg-white/10 hover:bg-purple-600 rounded-full flex items-center justify-center transition-colors text-white">
                            <Send size={20} />
                        </a>
                    </div>
                </div>

                <div>
                    <h4 className="text-white font-bold mb-6">Покупателям</h4>
                    <ul className="space-y-3 text-sm">
                        <li><Link to="/how-to-order" className="hover:text-purple-400 transition">Как сделать заказ</Link></li>
                        <li><Link to="/delivery" className="hover:text-purple-400 transition">Способы доставки</Link></li>
                        <li><Link to="/payment" className="hover:text-purple-400 transition">Оплата</Link></li>
                        <li><Link to="/return" className="hover:text-purple-400 transition">Возврат товара</Link></li>
                        <li><Link to="/faq" className="hover:text-purple-400 transition">Вопросы и ответы</Link></li>
                    </ul>
                </div>

                <div>
                    <h4 className="text-white font-bold mb-6">Партнерам</h4>
                    <ul className="space-y-3 text-sm">
                        <li><Link to="/become-seller" className="hover:text-purple-400 transition">Стать продавцом</Link></li>
                        <li><Link to="/login" className="hover:text-purple-400 transition">Вход для продавцов</Link></li>
                        <li><Link to="/rules" className="hover:text-purple-400 transition">Правила площадки</Link></li>
                        <li><Link to="/open-point" className="hover:text-purple-400 transition">Открыть пункт выдачи</Link></li>
                    </ul>
                </div>

                <div>
                    <h4 className="text-white font-bold mb-6">Компания</h4>
                    <ul className="space-y-3 text-sm">
                        <li><Link to="/about" className="hover:text-purple-400 transition">О нас</Link></li>
                        <li><Link to="/contacts" className="hover:text-purple-400 transition">Контакты</Link></li>
                        <li><Link to="/vacancies" className="hover:text-purple-400 transition">Вакансии</Link></li>
                        <li><Link to="/press" className="hover:text-purple-400 transition">Пресс-центр</Link></li>
                    </ul>
                </div>
            </div>

            <div className="container mx-auto px-4 border-t border-gray-700 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
                <p className="text-sm text-gray-500">
                    © 2024 Горизонт Маркет. Все права защищены.
                </p>
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2 text-gray-400 hover:text-white cursor-pointer transition">
                        <Smartphone size={20} />
                        <span className="text-sm font-medium">Мобильное приложение</span>
                    </div>
                </div>
            </div>
        </footer>
    );
};
