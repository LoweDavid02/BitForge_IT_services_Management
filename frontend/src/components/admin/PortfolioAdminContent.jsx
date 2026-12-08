import { useState, useEffect, useCallback } from 'react';
import Card from '../Card';
import Badge from '../Badge';
import { portfolioAPI } from '../../api/client';

const emptyForm = { name: '', description: '', tags: '', image_url: '', is_active: true };

export default function PortfolioAdminContent() {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selected, setSelected] = useState(null);
    const [addForm, setAddForm] = useState(emptyForm);
    const [editForm, setEditForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [formError, setFormError] = useState('');
    const [imagePreview, setImagePreview] = useState('');

    const fetchProjects = useCallback(() => {
        setLoading(true);
        portfolioAPI.list()
            .then(({ data }) => setProjects(data.data || []))
            .catch(() => setProjects([]))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => { fetchProjects(); }, [fetchProjects]);

    // Parse comma-separated tags string ↔ array
    const tagsToString = (tags) => (Array.isArray(tags) ? tags.join(', ') : tags || '');
    const stringToTags = (str) => str.split(',').map((t) => t.trim()).filter(Boolean);

    const handleImageUpload = (e, setForm, form) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { setFormError('Image must be less than 2MB.'); return; }
        if (!file.type.startsWith('image/')) { setFormError('Please upload an image file.'); return; }
        const reader = new FileReader();
        reader.onloadend = () => {
            setForm({ ...form, image_url: reader.result });
            setImagePreview(reader.result);
        };
        reader.readAsDataURL(file);
    };

    const handleAdd = async () => {
        if (!addForm.name) { setFormError('Name is required.'); return; }
        setSaving(true); setFormError('');
        try {
            await portfolioAPI.create({ ...addForm, tags: stringToTags(addForm.tags) });
            setShowAddModal(false);
            setAddForm(emptyForm);
            setImagePreview('');
            fetchProjects();
        } catch (err) {
            setFormError(err.response?.data?.message || 'Failed to create project.');
        } finally { setSaving(false); }
    };

    const handleEditOpen = (proj) => {
        setSelected(proj);
        const form = {
            name: proj.name,
            description: proj.description || '',
            tags: tagsToString(proj.tags),
            image_url: proj.image_url || '',
            is_active: proj.is_active,
        };
        setEditForm(form);
        setImagePreview(proj.image_url || '');
        setFormError('');
        setShowEditModal(true);
    };

    const handleEdit = async () => {
        if (!editForm.name) { setFormError('Name is required.'); return; }
        setSaving(true); setFormError('');
        try {
            await portfolioAPI.update(selected.id, { ...editForm, tags: stringToTags(editForm.tags) });
            setShowEditModal(false);
            fetchProjects();
        } catch (err) {
            setFormError(err.response?.data?.message || 'Failed to update project.');
        } finally { setSaving(false); }
    };

    const handleDelete = async () => {
        setDeleting(true);
        try {
            await portfolioAPI.destroy(selected.id);
            setShowDeleteModal(false);
            fetchProjects();
        } catch { setShowDeleteModal(false); }
        finally { setDeleting(false); }
    };

    const ProjectForm = ({ form, setForm }) => (
        <div className="space-y-4">
            <div>
                <label className="block text-sm text-text-muted mb-2">Project Name *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input-field" placeholder="e.g. E-Commerce Platform" />
            </div>
            <div>
                <label className="block text-sm text-text-muted mb-2">Description</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="input-field resize-none" placeholder="Short description of the project" />
            </div>
            <div>
                <label className="block text-sm text-text-muted mb-2">Tags <span className="text-xs">(comma-separated)</span></label>
                <input type="text" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    className="input-field" placeholder="React, Node.js, MongoDB" />
            </div>
            {/* Image upload */}
            <div>
                <label className="block text-sm text-text-muted mb-2">Project Image</label>
                <div className="flex items-start gap-4">
                    {imagePreview ? (
                        <div className="relative flex-shrink-0">
                            <img src={imagePreview} alt="Preview" className="w-24 h-16 object-cover rounded-lg border border-border-color" />
                            <button type="button" onClick={() => { setForm({ ...form, image_url: '' }); setImagePreview(''); }}
                                className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    ) : (
                        <div className="w-24 h-16 rounded-lg bg-bg-card border border-dashed border-border-color flex items-center justify-center flex-shrink-0">
                            <svg className="w-6 h-6 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" />
                            </svg>
                        </div>
                    )}
                    <div className="flex-1">
                        <input type="file" accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => handleImageUpload(e, setForm, form)}
                            className="block w-full text-sm text-text-muted file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-accent-blue file:text-white file:cursor-pointer hover:file:bg-accent-blue-deep" />
                        <p className="text-xs text-text-muted mt-1">JPEG, PNG, WebP — max 2MB</p>
                    </div>
                </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-bg-card rounded-lg">
                <div>
                    <p className="text-sm font-medium">Visible on Portfolio page</p>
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
            <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
                <div>
                    <h1 className="font-syne font-bold text-4xl mb-2">Portfolio Management</h1>
                    <p className="text-text-muted">Manage projects shown on the public Portfolio page</p>
                </div>
                <button onClick={() => { setAddForm(emptyForm); setImagePreview(''); setFormError(''); setShowAddModal(true); }} className="btn-primary text-sm">
                    + Add Project
                </button>
            </div>

            {/* Projects Grid */}
            {loading ? (
                <div className="flex justify-center py-20">
                    <div className="w-10 h-10 border-4 border-accent-blue border-t-transparent rounded-full animate-spin"></div>
                </div>
            ) : projects.length === 0 ? (
                <Card className="p-12 text-center">
                    <p className="text-text-muted text-lg mb-4">No portfolio projects yet.</p>
                    <button onClick={() => { setAddForm(emptyForm); setShowAddModal(true); }} className="btn-primary">Add First Project</button>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projects.map((proj) => (
                        <Card key={proj.id} className="overflow-hidden p-0">
                            <div className="aspect-video bg-bg-card overflow-hidden relative">
                                {proj.image_url ? (
                                    <img src={proj.image_url} alt={proj.name} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-text-muted text-4xl">🖼️</div>
                                )}
                                {!proj.is_active && (
                                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                        <span className="text-sm font-jetbrains text-gray-300 uppercase tracking-wider">Hidden</span>
                                    </div>
                                )}
                            </div>
                            <div className="p-4">
                                <h3 className="font-syne font-bold text-lg mb-1">{proj.name}</h3>
                                <p className="text-text-muted text-sm mb-3 line-clamp-2">{proj.description}</p>
                                <div className="flex flex-wrap gap-1 mb-4">
                                    {(proj.tags || []).map((tag, i) => <Badge key={i}>{tag}</Badge>)}
                                </div>
                                <div className="flex gap-2 pt-3 border-t border-border-color">
                                    <button onClick={() => handleEditOpen(proj)}
                                        className="flex-1 text-accent-blue hover:text-accent-blue-glow transition-colors text-sm font-medium">
                                        Edit
                                    </button>
                                    <button onClick={() => { setSelected(proj); setShowDeleteModal(true); }}
                                        className="flex-1 text-red-400 hover:text-red-300 transition-colors text-sm font-medium">
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-bg-surface border border-border-color rounded-lg shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
                        <h2 className="font-syne font-bold text-2xl mb-6">Add Project</h2>
                        <ProjectForm form={addForm} setForm={setAddForm} />
                        {formError && <p className="text-red-400 text-sm mt-3">{formError}</p>}
                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setShowAddModal(false)} className="flex-1 btn-secondary" disabled={saving}>Cancel</button>
                            <button onClick={handleAdd} className="flex-1 btn-primary" disabled={saving}>{saving ? 'Adding...' : 'Add Project'}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {showEditModal && selected && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-bg-surface border border-border-color rounded-lg shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
                        <h2 className="font-syne font-bold text-2xl mb-6">Edit Project</h2>
                        <ProjectForm form={editForm} setForm={setEditForm} />
                        {formError && <p className="text-red-400 text-sm mt-3">{formError}</p>}
                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setShowEditModal(false)} className="flex-1 btn-secondary" disabled={saving}>Cancel</button>
                            <button onClick={handleEdit} className="flex-1 btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Modal */}
            {showDeleteModal && selected && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-bg-surface border border-border-color rounded-lg shadow-2xl max-w-md w-full p-6">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0">
                                <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div>
                                <h2 className="font-syne font-bold text-xl">Delete Project</h2>
                                <p className="text-text-muted text-sm">This action cannot be undone</p>
                            </div>
                        </div>
                        <p className="text-text-muted mb-6">Delete <span className="text-white font-medium">{selected.name}</span>?</p>
                        <div className="flex gap-3">
                            <button onClick={() => setShowDeleteModal(false)} className="flex-1 btn-secondary" disabled={deleting}>Cancel</button>
                            <button onClick={handleDelete} disabled={deleting} className="flex-1 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all font-medium py-3">
                                {deleting ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
