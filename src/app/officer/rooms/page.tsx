'use client';

import React, { useEffect, useState } from 'react';
import {
  DoorOpen,
  Building,
  Search,
  CheckCircle2,
  Tv,
  Wifi,
  Video,
  Monitor,
  RefreshCw,
  Layers,
} from 'lucide-react';

interface RoomItem {
  id: string;
  roomNumber: string;
  building: string;
  floor: number;
  capacity: number;
  equipment: string[];
  isAvailable: boolean;
}

export default function OfficerRoomsPage() {
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('ALL');

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/officer/rooms');
      const json = await res.json();
      if (json.success) {
        setRooms(json.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const buildings = Array.from(new Set(rooms.map((r) => r.building)));

  const filtered = rooms.filter((r) => {
    const matchesSearch =
      r.roomNumber.toLowerCase().includes(search.toLowerCase()) ||
      r.building.toLowerCase().includes(search.toLowerCase()) ||
      r.equipment.some((e) => e.toLowerCase().includes(search.toLowerCase()));
    const matchesBuilding = buildingFilter === 'ALL' || r.building === buildingFilter;
    return matchesSearch && matchesBuilding;
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <DoorOpen className="h-5 w-5 text-teal-400" />
            <span>Campus Interview Rooms & Lab Facilities</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            10 physical interview venues across Academic Blocks with capacity allocation and audiovisual equipment.
          </p>
        </div>

        <button
          onClick={fetchRooms}
          disabled={loading}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search room number, building, or equipment..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
          />
        </div>

        <select
          value={buildingFilter}
          onChange={(e) => setBuildingFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
        >
          <option value="ALL">All Academic Blocks</option>
          {buildings.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((room) => (
          <div
            key={room.id}
            className="p-5 rounded-2xl bg-[#0f172a]/90 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-bold text-white text-base block">{room.roomNumber}</span>
                  <span className="text-xs text-slate-400 flex items-center space-x-1 mt-0.5">
                    <Building className="h-3.5 w-3.5 text-slate-500" />
                    <span>
                      {room.building} • Floor {room.floor}
                    </span>
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-teal-500/20 text-teal-300 border border-teal-500/30 uppercase tracking-wider">
                  Available
                </span>
              </div>

              {/* Equipment Tags */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Equipment & Infrastructure
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {room.equipment.map((eq, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-medium"
                    >
                      {eq}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>Seating Capacity: {room.capacity}</span>
              <span className="text-emerald-400 font-semibold">Active Venue</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
