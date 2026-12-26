import { Wifi, WifiOff } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from './Modal';

export function DataSourceBanner() {
  const {
    mode,
    swiggyStatus,
    activities,
    activityPanelOpen,
    setActivityPanelOpen,
    switchMode,
  } = useApp();

  return (
    <Modal
      open={activityPanelOpen}
      onClose={() => setActivityPanelOpen(false)}
      title="Food Service & MCP Integration Activity"
      maxWidthClass="max-w-2xl"
    >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] p-3.5">
              <div className="text-xs font-medium text-[#64748B]">Active Food Service Mode</div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#1C1C28]">
                  {mode === 'mock' ? 'MockFoodService (Sample)' : 'SwiggyFoodService (MCP)'}
                </span>
                <button
                  type="button"
                  onClick={() => void switchMode(mode === 'mock' ? 'swiggy' : 'mock')}
                  className="rounded-lg border border-[#E5E0D8] bg-white px-2.5 py-1 text-xs font-semibold text-[#F26B1D] hover:bg-orange-50"
                >
                  Switch to {mode === 'mock' ? 'Swiggy' : 'Mock'}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] p-3.5">
              <div className="text-xs font-medium text-[#64748B]">Swiggy MCP Connection</div>
              <div className="mt-1 flex items-center gap-2 text-sm font-bold">
                {swiggyStatus?.connected ? (
                  <>
                    <Wifi className="h-4 w-4 text-[#15803D]" />
                    <span className="text-[#15803D]">Connected (OAuth 2.1 PKCE)</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-4 w-4 text-[#64748B]" />
                    <span className="text-[#475569]">Disconnected</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {swiggyStatus?.lastError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <strong>Last MCP Error:</strong> {swiggyStatus.lastError}
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
              Recent Operations
            </h3>
            {activities.length === 0 ? (
              <p className="text-sm text-[#64748B]">No integration events recorded yet.</p>
            ) : (
              <div className="max-h-64 overflow-y-auto divide-y divide-[#E5E0D8] rounded-xl border border-[#E5E0D8]">
                {activities.map((a) => (
                  <div key={a.id} className="p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1C1C28]">
                        [{a.mode.toUpperCase()}] {a.operation}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          a.status === 'success'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : a.status === 'error'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-stone-100 text-[#475569]'
                        }`}
                      >
                        {a.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[#475569]">{a.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>
  );
}
