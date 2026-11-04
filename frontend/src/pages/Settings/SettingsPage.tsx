import { motion } from 'framer-motion';
import { Save, Server, Shield } from 'lucide-react';

export default function SettingsPage() {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-white">System Settings</h1>
        <p className="text-sm text-gray-400 mt-1">Configure global parameters for the distributed system.</p>
      </div>

      <div className="glass-card rounded-xl overflow-hidden divide-y divide-white/5">
        <div className="p-6">
          <h3 className="text-lg font-medium text-white flex items-center gap-2 mb-4"><Server size={18} className="text-blue-500"/> Scheduler Configuration</h3>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Max Retries per Task</label>
              <input type="number" defaultValue={3} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Worker Timeout (ms)</label>
              <input type="number" defaultValue={5000} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" />
            </div>
          </div>
        </div>

        <div className="p-6">
          <h3 className="text-lg font-medium text-white flex items-center gap-2 mb-4"><Shield size={18} className="text-green-500"/> Security & Network</h3>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm text-gray-400 mb-2">TCP Port</label>
              <input type="number" defaultValue={9090} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" />
            </div>
            <div className="flex items-center gap-3 pt-8">
              <input type="checkbox" defaultChecked className="w-4 h-4 rounded bg-black/40 border-white/10 text-blue-500" />
              <span className="text-sm text-gray-300">Require Worker Authentication (TLS)</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-white font-medium transition-colors">
          <Save size={16} /> Save Changes
        </button>
      </div>
    </motion.div>
  );
}
