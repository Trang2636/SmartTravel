import { Heart, MapPin, Plus } from 'lucide-react';
import type { FavoritePlace } from '../types/travel';
import { formatVND } from '../utils/format';

interface FavoritesPageProps {
  favorites: FavoritePlace[];
  onRemoveFavorite: (id: string) => void;
  onAddToActiveTrip: (place: FavoritePlace) => void;
}

export function FavoritesPage({
  favorites,
  onRemoveFavorite,
  onAddToActiveTrip,
}: FavoritesPageProps) {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Địa điểm yêu thích</h1>
        <p className="mt-1 text-sm text-slate-600">
          Lưu lại các điểm đến ấn tượng để thêm nhanh vào lịch trình chuyến đi của bạn.
        </p>
      </div>

      {favorites.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-[#0F172A]">Chưa có địa điểm yêu thích</p>
          <p className="mt-1 text-sm text-slate-500">
            Khám phá thêm điểm đến từ trang Tổng quan để lưu vào danh sách này.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {favorites.map((place) => (
            <div
              key={place.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
            >
              <div className="relative h-44">
                <img
                  src={place.image}
                  alt={place.name}
                  className="h-full w-full object-cover"
                />
                <button
                  onClick={() => onRemoveFavorite(place.id)}
                  className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-rose-500 shadow-sm hover:bg-white"
                  title="Bỏ yêu thích"
                >
                  <Heart className="h-4 w-4 fill-rose-500" />
                </button>
                <span className="absolute bottom-3 left-3 rounded-lg bg-slate-900/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                  {place.category}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-base font-bold text-[#0F172A]">{place.name}</h3>
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-[#EC4899]" />
                  {place.location}
                </p>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">
                  {place.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-sm font-bold text-[#EC4899]">
                    ~{formatVND(place.estimatedCost)}
                  </span>
                  <button
                    onClick={() => onAddToActiveTrip(place)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#FDF2F8] px-3 py-1.5 text-xs font-semibold text-[#EC4899] hover:bg-pink-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm vào lịch trình</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
