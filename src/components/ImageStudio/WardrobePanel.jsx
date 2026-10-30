import React from 'react';
import { useApp } from '../../context/AppContext';
import { Shirt, Sparkles } from 'lucide-react';

export default function WardrobePanel() {
  const {
    selectedOutfit,
    setSelectedOutfit,
    selectedOutfitColor,
    setSelectedOutfitColor,
    selectedOutfitFabric,
    setSelectedOutfitFabric
  } = useApp();

  const outfits = [
    { name: 'Business Suit', icon: '👔', outfit: 'Tailored Italian business suit with crisp white dress shirt and silk tie' },
    { name: 'Cyberpunk Jacket', icon: '🧥', outfit: 'Futuristic cyberpunk leather jacket with high collar and neon glowing trim' },
    { name: 'Summer Dress', icon: '👗', outfit: 'Flowy lightweight floral summer sundress with delicate straps' },
    { name: 'Streetwear Hoodie', icon: '🦺', outfit: 'Oversized casual black streetwear hoodie with designer dark wash denim jeans' },
    { name: 'Evening Gown', icon: '💃', outfit: 'Glamorous luxury satin red carpet evening dress with gold embroidery' },
    { name: 'Silk Kimono', icon: '👘', outfit: 'Authentic Japanese silk kimono with sakura flower patterns and golden obi belt' },
    { name: 'Doctor Coat', icon: '🥼', outfit: 'Professional clean white medical doctor lab coat with stethoscope around neck' },
    { name: 'Spacesuit', icon: '🧑‍🚀', outfit: 'Detailed NASA astronaut space suit with metallic helmet and mission patches' },
    { name: 'Knight Armor', icon: '🛡️', outfit: 'Medieval fantasy knight steel plate armor with engraved ornaments and velvet cloak' },
    { name: '70s Vintage', icon: '🕺', outfit: 'Retro 70s vintage corduroy jacket with wide collar and patterned flared trousers' },
  ];

  const colors = [
    { label: 'Auto', value: '', bg: 'transparent' },
    { label: 'Black', value: 'Black', bg: '#111827' },
    { label: 'White', value: 'Crisp White', bg: '#ffffff' },
    { label: 'Navy Blue', value: 'Navy Blue', bg: '#1e3a8a' },
    { label: 'Crimson Red', value: 'Crimson Red', bg: '#dc2626' },
    { label: 'Emerald Green', value: 'Emerald Green', bg: '#059669' },
    { label: 'Royal Gold', value: 'Royal Gold', bg: '#d97706' },
    { label: 'Pastel Pink', value: 'Pastel Pink', bg: '#f472b6' },
  ];

  const fabrics = [
    { label: 'Default', value: '' },
    { label: 'Silk', value: 'Silk' },
    { label: 'Leather', value: 'Leather' },
    { label: 'Denim', value: 'Denim' },
    { label: 'Linen', value: 'Linen' },
    { label: 'Velvet', value: 'Velvet' },
    { label: 'Satin', value: 'Satin' },
    { label: 'Wool', value: 'Wool' },
  ];

  return (
    <div className="bg-[#111218] border border-purple-800/60 rounded-xl p-3 shadow-lg select-none space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shirt className="w-4 h-4 text-purple-400" />
          <span className="text-xs font-semibold text-white">Virtual Wardrobe & Outfit Swap</span>
        </div>
        <span className="text-[11px] text-gray-400 hidden sm:inline">
          Select an outfit or customize color & fabric:
        </span>
      </div>

      {/* Outfits Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-10 gap-1.5">
        {outfits.map(item => {
          const isActive = selectedOutfit === item.outfit;
          return (
            <button
              key={item.name}
              type="button"
              onClick={() => setSelectedOutfit(item.outfit)}
              className={`p-2 rounded-lg flex flex-col items-center justify-center gap-1 border transition-all text-center ${
                isActive
                  ? 'bg-purple-950/60 border-purple-500 text-white shadow-md'
                  : 'bg-ide-card border-ide-border text-gray-400 hover:text-white hover:bg-ide-subpanel'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-[10px] font-medium leading-tight truncate w-full">{item.name}</span>
            </button>
          );
        })}
      </div>

      {/* Colors & Fabrics Sub-row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-ide-border text-xs">
        {/* Colors */}
        <div className="flex items-center gap-1.5">
          <span className="text-gray-400 text-[11px]">Color:</span>
          <div className="flex items-center gap-1">
            {colors.map(c => {
              const isActive = selectedOutfitColor === c.value;
              return (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => setSelectedOutfitColor(c.value)}
                  style={{ backgroundColor: c.bg }}
                  className={`w-5 h-5 rounded-full border transition-transform ${
                    isActive
                      ? 'ring-2 ring-purple-400 scale-110 border-white'
                      : 'border-ide-border hover:scale-105'
                  } ${c.value === '' ? 'flex items-center justify-center text-[9px] text-gray-400 font-mono' : ''}`}
                  title={c.label}
                >
                  {c.value === '' && 'A'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Fabrics */}
        <div className="flex items-center gap-1.5">
          <span className="text-gray-400 text-[11px]">Fabric:</span>
          <div className="flex items-center gap-1 overflow-x-auto">
            {fabrics.map(f => {
              const isActive = selectedOutfitFabric === f.value;
              return (
                <button
                  key={f.label}
                  type="button"
                  onClick={() => setSelectedOutfitFabric(f.value)}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                    isActive
                      ? 'bg-purple-600 text-white'
                      : 'bg-ide-card text-gray-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
