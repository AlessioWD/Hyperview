import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Upload } from 'lucide-react';

interface NoFloorPlanModalProps {
  title?: string;
  message?: string;
}

export const NoFloorPlanModal: React.FC<NoFloorPlanModalProps> = ({
  title = 'Belum Ada Denah',
  message = 'Anda belum membuat denah baru',
}) => {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-xl border border-slate-200">
        <div className="w-14 h-14 rounded-full bg-[#FEF6E7] text-[#D9A030] flex items-center justify-center mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-[#1F3864]">{title}</h2>
        <p className="text-sm text-slate-600">{message}</p>
        <div className="pt-2">
          <Link
            to="/dashboard/building/upload-ai"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-[#1F3864] hover:bg-[#2E5597] text-white font-bold text-sm transition-colors"
          >
            <Upload className="w-4 h-4" /> Unggah Denah Baru
          </Link>
        </div>
      </div>
    </div>
  );
};
