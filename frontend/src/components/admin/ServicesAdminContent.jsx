import { useState, useEffect, useCallback } from 'react';
import Card from '../Card';
import Badge from '../Badge';
import { servicesAPI } from '../../api/client';

const CATEGORIES = ['Development', 'Design', 'Infrastructure', 'Consulting'];

const emptyForm = {
    title: '', description: '', category: 'Development',
    icon: '', pricing: '', timeline: '', is_active: true,
};

export default function ServicesAdminContent() {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterCategory, setFilterCategory] = useState('all');

    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selected, setSelected] = useState(null);
    const [addForm, setAddForm] = useState(emptyForm);
    const [editForm, setEditForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState('');

    const fetchServices = useCallback(() => {
        setLoading(true);
        // Admin needs all services including inactive — use a broad fetch
        servicesAPI.list()
            .then(({ data }) => setServices(data.data || []))
            .catch(() => setServices([]))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => { fetchServices(); }, [fetchServices]);

    const filtered = filterCategory === 'all'
        ? services
        : services.filter((s) => s.category === filterCategory);

    const handleAdd = async () => {
        if (!addForm.title) { setFormError('Title is required.'); return; }
        setSaving(true); setFormError('');
        try {
            await servicesAPI.create(addForm);
            setShowAddModal(false);
            setAddForm(emptyForm);
            fetchServices();
        } catch (err) {
            setFormError(err.response?.data?.message || err.response?.data?.errors?.title?.[0] || 'Failed to create service.');
        } finally { setSaving(false); }
    };

    const handleEditOpen = (svc) => {
        setSelected(svc);
        setEditForm({
            title: svc.title,
            description: svc.description || '',
            category: svc.category,
            icon: svc.icon || '',
            pricing: svc.pricing || '',
            timeline: svc.timeline || '',
            is_active: svc.is_active,
        });
        setFormError('');
        setShowEditModal(true);
    };

    const handleEdit = async () => {
        if (!editForm.title) { setFormError('Title is required.'); return; }
        setSaving(true); setFormError('');
        try {
            await servicesAPI.update(selected.id, editForm);
            setShowEditModal(false);
            fetchServices();
        } catch (err) {
            setFormError(err.response?.data?.message || 'Failed to update service.');
        } finally { setSaving(false); }
    };

    const handleDeactivate = async (svc) => {
        if (!window.confirm(`Deactivate "${svc.title}"? It will no longer appear on the booking form.`)) return;
        try {
            await servicesAPI.destroy(svc.id);
            fetchServices();
        } catch { /* ignore */ }
    };

    const handleReactivate = async (svc) => {
        try {
            await servicesAPI.update(svc.id, { is_active: true });
            fetchServices();
        } catch { /* ignore */ }
    };

    const ServiceForm = ({ form, setForm }) => (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm text-text-muted mb-2">Title *</label>
                    <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                        className="input-field" placeholder="e.g. Web Development" />
                </div>
                <div>
                    <label className="block text-sm text-text-muted mb-2">Category *</label>
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            </div>
            <div>
                <label className="block text-sm text-text-muted mb-2">Description</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="input-field resize-none" placeholder="Short description of the service" />
            </div>
            <div className="grid grid-cols-3 gap-4">
                <div>
                    <label className="block text-sm text-text-muted mb-2">Icon (emoji)</label>
                    <input type="text" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}
                        className="input-field" placeholder="🌐" maxLength={4} />
                </div>
                <div>
                    <label className="block text-sm text-text-muted mb-2">Pricing</label>
                    <input type="text" value={form.pricing} onChange={(e) => setForm({ ...form, pricing: e.target.value })}
                        className="input-field" placeholder="Starting at $5,000" />
                </div>
                <div>
                    <label className="block text-sm text-text-muted mb-2">Timeline</label>
                    <input type="text" value={form.timeline} onChange={(e) => setForm({ ...form, timeline: e.target.value })}
                        className="input-field" placeholder="6-12 weeks" />
                </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-bg-card rounded-lg">
                <div>
                    <p className="text-sm font-medium">Active</p>
                    <p className="text-xs text-text-muted mt-0.5">Visible on booking &amp; feedback forms</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={form.is_active}
                        onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="sr-only peer" />
                    <div className="w-11 h-6 bg-bg-surface rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent-blue"></div>
                </label>
            </div>
        </div>
    );

    return (
        <div className="p-6 lg:p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
                <div>
                    <h1 className="font-syne font-bold text-4xl mb-2">Services Management</h1>
                    <p className="text-text-muted">Manage the service catalog used across booking and feedback forms</p>
                </div>
                <button onClick={() => { setAddForm(emptyForm); setFormError(''); setShowAddModal(true); }} className="btn-primary text-sm">
                    + Add Service
                </button>
            </div>

            {/* Category Filter */}
            <div className="flex gap-2 mb-6 flex-wrap">
                {['all', ...CATEGORIES].map((cat) => (
                    <button key={cat} onClick={() => setFilterCategory(cat)}
                        className={`px-4 py-2 rounded-lg text-sm font-jetbrains uppercase transition-all ${filterCategory === cat ? 'bg-accent-blue text-white' : 'bg-bg-card text-text-muted hover:text-white'}`}>
                        {cat === 'all' ? 'All' : cat}
                    </button>
                ))}
            </div>

            {/* Services Table */}
            <Card className="p-6">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-border-color">
                                <th className="text-left py-3 px-4 font-jetbrains text-xs text-text-muted uppercase tracking-wider">Service</th>
                                <th className="text-left py-3 px-4 font-jetbrains text-xs text-text-muted uppercase tracking-wider">Category</th>
                                <th className="text-left py-3 px-4 font-jetbrains text-xs text-text-muted uppercase tracking-wider">Pricing</th>
                                <th className="text-left py-3 px-4 font-jetbrains text-xs text-text-muted uppercase tracking-wider">Status</th>
                                <th className="text-left py-3 px-4 font-jetbrains text-xs text-text-muted uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={5} className="py-12 text-center">
                                    <div className="w-8 h-8 border-4 border-accent-blue border-t-transparent rounded-full animate-spin mx-auto"></div>
                                </td></tr>
                            ) : filtered.length === 0 ? (
                                <tr><td colSpan={5} className="py-12 text-center text-text-muted">No services found.</td></tr>
                            ) : filtered.map((svc) => (
                                <tr key={svc.id} className="border-b border-border-color hover:bg-bg-card transition-colors">
                                    <td className="py-4 px-4">
                                        <div className="flex items-center gap-3">
                                            {svc.icon && <span className="text-2xl">{svc.icon}</span>}
                                            <div>
                                                <p className="font-medium">{svc.title}</p>
                                                {svc.description && <p className="text-xs text-text-muted truncate max-w-xs">{svc.description}</p>}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-4 px-4"><Badge active>{svc.category}</Badge></td>
                                    <td className="py-4 px-4 text-text-muted text-sm">{svc.pricing || '—'}</td>
                                    <td className="py-4 px-4">
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${svc.is_active ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-gray-500/20 text-gray-400 border-gray-500/50'}`}>
                                            {svc.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="py-4 px-4">
                                        <div className="flex gap-3">
                                            <button onClick={() => handleEditOpen(svc)} className="text-accent-blue hover:text-accent-blue-glow transition-colors text-sm font-medium">Edit</button>
                                            {svc.is_active ? (
                                                <button onClick={() => handleDeactivate(svc)} className="text-red-400 hover:text-red-300 transition-colors text-sm font-medium">Deactivate</button>
                                            ) : (
                                                <button onClick={() => handleReactivate(svc)} className="text-green-400 hover:text-green-300 transition-colors text-sm font-medium">Activate</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-bg-surface border border-border-color rounded-lg shadow-2xl max-w-lg w-full p-6">
                        <h2 className="font-syne font-bold text-2xl mb-6">Add Service</h2>
                        <ServiceForm form={addForm} setForm={setAddForm} />
                        {formError && <p className="text-red-400 text-sm mt-3">{formError}</p>}
                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setShowAddModal(false)} className="flex-1 btn-secondary" disabled={saving}>Cancel</button>
                            <button onClick={handleAdd} className="flex-1 btn-primary" disabled={saving}>{saving ? 'Adding...' : 'Add Service'}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {showEditModal && selected && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-bg-surface border border-border-color rounded-lg shadow-2xl max-w-lg w-full p-6">
                        <h2 className="font-syne font-bold text-2xl mb-6">Edit Service</h2>
                        <ServiceForm form={editForm} setForm={setEditForm} />
                        {formError && <p className="text-red-400 text-sm mt-3">{formError}</p>}
                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setShowEditModal(false)} className="flex-1 btn-secondary" disabled={saving}>Cancel</button>
                            <button onClick={handleEdit} className="flex-1 btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
