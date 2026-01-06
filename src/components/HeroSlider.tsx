
import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Product } from '../types';

interface HeroSliderProps {
    products?: Product[];
}

const STATIC_SLIDES = [
    {
        id: 1,
        image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1200&q=80',
        title: 'Зимняя распродажа',
        subtitle: 'Скидки до 70% на одежду и обувь',
        link: '/catalog?category=clothing',
        color: 'bg-purple-600'
    },
    {
        id: 2,
        image: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=1200&q=80',
        title: 'Электроника 2024',
        subtitle: 'Новинки гаджетов уже в наличии',
        link: '/catalog?category=electronics',
        color: 'bg-blue-600'
    },
    {
        id: 3,
        image: 'https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?auto=format&fit=crop&w=1200&q=80',
        title: 'Все для дома',
        subtitle: 'Создайте уют своими руками',
        link: '/catalog?category=home',
        color: 'bg-green-600'
    }
];



export const HeroSlider: React.FC<HeroSliderProps> = ({ products = [] }) => {
    const [current, setCurrent] = useState(0);

    const slides = products.length > 0 ? products.map(p => ({
        id: p.id,
        image: p.image,
        title: p.title,
        subtitle: `${p.price} ₽`,
        link: `/product/${p.id}`,
        color: 'bg-indigo-600' // Default color for products
    })) : STATIC_SLIDES;

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrent(prev => (prev + 1) % slides.length);
        }, 5000);
        return () => clearInterval(timer);
    }, [slides.length]);

    const next = () => setCurrent(prev => (prev + 1) % slides.length);
    const prev = () => setCurrent(prev => (prev - 1 + slides.length) % slides.length);

    return (
        <div className="relative w-full h-[300px] md:h-[400px] rounded-2xl overflow-hidden shadow-lg group">
            {slides.map((slide, index) => (
                <div
                    key={slide.id}
                    className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${index === current ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
                >
                    {/* Background Image */}
                    <div
                        className="absolute inset-0 bg-cover bg-center"
                        style={{ backgroundImage: `url(${slide.image})` }}
                    />
                    {/* Overlay Gradient */}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent flex items-center">
                        <div className="container mx-auto px-8 md:px-16 text-white max-w-xl">
                            <span className={`inline-block px-3 py-1 mb-4 text-xs font-bold uppercase tracking-wider rounded ${slide.color}`}>
                                Акция
                            </span>
                            <h2 className="text-3xl md:text-5xl font-bold mb-4 leading-tight">
                                {slide.title}
                            </h2>
                            <p className="text-lg md:text-xl text-gray-200 mb-8">
                                {slide.subtitle}
                            </p>
                            <Link
                                to={slide.link}
                                className="inline-block px-8 py-3 bg-white text-gray-900 font-bold rounded-lg hover:bg-gray-100 transition shadow-lg transform hover:-translate-y-1"
                            >
                                Перейти к покупкам
                            </Link>
                        </div>
                    </div>
                </div>
            ))}

            {/* Navigation Arrows (visible on hover) */}
            <button
                onClick={prev}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-white/20 hover:bg-white/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition opacity-0 group-hover:opacity-100"
            >
                <ChevronLeft className="w-6 h-6" />
            </button>
            <button
                onClick={next}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-white/20 hover:bg-white/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition opacity-0 group-hover:opacity-100"
            >
                <ChevronRight className="w-6 h-6" />
            </button>

            {/* Dots */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
                {slides.map((_, index) => (
                    <button
                        key={index}
                        onClick={() => setCurrent(index)}
                        className={`w-2 h-2 rounded-full transition-all ${index === current ? 'bg-white w-6' : 'bg-white/50 hover:bg-white/80'}`}
                    />
                ))}
            </div>
        </div>
    );
};
