'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { Plus, Search, Filter, Phone, CheckCircle, ArrowRight, AlertCircle, ChevronDown, Check, Trash2, Edit3, X, Save, Calendar } from 'lucide-react';
import { filterByPeriod, formatEntryDate, matchesDateFilter } from '@/lib/dateUtils';

export default function LeadsPage() {
  const { user, isManager } = useApp();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [periodFilter, setPeriodFilter] = useState('ALL'); // 'ALL' | 'TODAY' | 'WEEK' | 'MONTH' | 'LAST_MONTH' | 'YEAR'
  const [customDate, setCustomDate] = useState('');
  const [actionLoading, setActionLoading] = useState({});
  const [successMessage, setSuccessMessage] = useState(null);
  const [leadToDelete, setLeadToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Edit Lead Modal State
  const [editingLead, setEditingLead] = useState(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    phone: '',
    whatsapp: '',
    email: '',
    interest_type: 'Laptop',
    specific_interest: '',
    budget_min: '',
    budget_max: '',
    purpose: 'General use',
    condition_preference: 'Either',
    pain_point: '',
    temperature: 'WARM'
  });
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/leads');
      const data = await res.json();
      if (data.success) {
        setLeads(data.leads || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (lead) => {
    setEditingLead(lead);
    setEditFormData({
      name: lead.name || '',
      phone: lead.phone || '',
      whatsapp: lead.whatsapp || '',
      email: lead.email || '',
      interest_type: lead.interest_type || 'Laptop',
      specific_interest: lead.specific_interest || '',
      budget_min: lead.budget_min || '',
      budget_max: lead.budget_max || '',
      purpose: lead.purpose || 'General use',
      condition_preference: lead.condition_preference || 'Either',
      pain_point: lead.pain_point || '',
      temperature: lead.temperature || 'WARM'
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingLead) return;
    setIsSavingEdit(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user?.user_id || 'SYSTEM'
        },
        body: JSON.stringify({
          leadId: editingLead.lead_id,
          ...editFormData
        })
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Lead ${editingLead.display_id || editingLead.name} updated successfully.`);
        setEditingLead(null);
        await fetchLeads();
      } else {
        alert(data.error || 'Failed to update lead details.');
      }
    } catch (e) {
      console.error(e);
      alert('Network failure saving lead updates.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteLead = async () => {
    if (!leadToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user?.user_id || 'SYSTEM',
          'x-user-role': user?.role_id || ''
        },
        body: JSON.stringify({ leadId: leadToDelete.lead_id })
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Lead ${leadToDelete.display_id || leadToDelete.name} and associated data deleted successfully.`);
        setLeadToDelete(null);
        await fetchLeads();
      } else {
        alert(data.error || 'Failed to delete lead');
      }
    } catch (e) {
      console.error(e);
      alert('Network failure deleting lead.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleQualify = async (leadId) => {
    setActionLoading(prev => ({ ...prev, [leadId]: true }));
    setSuccessMessage(null);
    try {
      const res = await fetch('/api/leads/qualify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user?.user_id || 'SYSTEM'
        },
        body: JSON.stringify({ leadId })
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage('Lead qualified successfully! Customer profile and Opportunity have been created.');
        await fetchLeads(); // Refresh lists
      } else {
        alert(data.error || 'Failed to qualify lead');
      }
    } catch (e) {
      console.error(e);
      alert('Network failure qualifying lead.');
    } finally {
      setActionLoading(prev => ({ ...prev, [leadId]: false }));
    }
  };

  const periodFilteredLeads = filterByPeriod(leads, periodFilter, 'created_at');

  const filteredLeads = periodFilteredLeads.filter(lead => {
    const matchesSearch = 
      (lead.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (lead.phone || '').toLowerCase().includes(search.toLowerCase()) ||
      (lead.display_id || '').toLowerCase().includes(search.toLowerCase());
      
    const matchesStatus = statusFilter === 'ALL' || lead.status === statusFilter;
    const matchesDate = matchesDateFilter(lead.created_at, customDate);
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  return (
    <div>
      <div className="header-bar">
        <div>
          <h1 className="page-title">Leads Registry</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Track walk-ins, WhatsApp queries and referrals.</p>
        </div>
        <Link href="/leads/new" className="btn btn-primary" style={{ gap: 8 }}>
          <Plus size={16} /> New Lead
        </Link>
      </div>

      {successMessage && (
        <div style={{ backgroundColor: 'rgba(52, 199, 89, 0.1)', color: 'var(--color-success)', padding: 14, borderRadius: 8, marginBottom: 20, fontSize: 14, border: '1px solid var(--color-success)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <CheckCircle size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Date Period Filter Bar (Today, Week, Month, Year, All) */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, marginBottom: 12 }}>
        {[
          { key: 'ALL', label: 'All Records' },
          { key: 'TODAY', label: 'Today' },
          { key: 'WEEK', label: 'This Week' },
          { key: 'MONTH', label: 'This Month' },
          { key: 'LAST_MONTH', label: 'Last Month' },
          { key: 'YEAR', label: 'This Year' }
        ].map(p => (
          <button
            key={p.key}
            type="button"
            onClick={() => setPeriodFilter(p.key)}
            className="btn btn-secondary"
            style={{
              height: 32,
              fontSize: 12,
              padding: '0 14px',
              borderRadius: 20,
              backgroundColor: periodFilter === p.key ? 'var(--accent-color)' : 'transparent',
              color: periodFilter === p.key ? '#fff' : 'var(--text-secondary)',
              borderColor: periodFilter === p.key ? 'var(--accent-color)' : 'var(--border-color)',
              fontWeight: periodFilter === p.key ? 700 : 500
            }}
          >
            {p.label}
          </button>
        ))}
        <span style={{ fontSize: 12, color: 'var(--text-secondary)', alignSelf: 'center', marginLeft: 'auto', whiteSpace: 'nowrap' }}>
          Showing <strong>{filteredLeads.length}</strong> lead{filteredLeads.length === 1 ? '' : 's'}
          {(search || statusFilter !== 'ALL' || periodFilter !== 'ALL' || customDate) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('ALL');
                setPeriodFilter('ALL');
                setCustomDate('');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-color)',
                cursor: 'pointer',
                fontSize: 12,
                marginLeft: 8,
                textDecoration: 'underline'
              }}
            >
              Reset
            </button>
          )}
        </span>
      </div>

      {/* Filter and Search Bar */}
      <div className="card" style={{ padding: 12, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 20 }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: 14, color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            className="form-control" 
            placeholder="Search name, phone, lead ID..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 36, height: 40 }}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="date"
            className="form-control"
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
            style={{ width: 155, height: 40, fontSize: 13 }}
            title="Filter by date entered"
            aria-label="Filter leads by date entered"
          />
          {customDate && (
            <button
              type="button"
              onClick={() => setCustomDate('')}
              className="btn btn-secondary"
              style={{ height: 40, padding: '0 10px', fontSize: 12 }}
            >
              Clear
            </button>
          )}
          <select 
            className="form-control" 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 140, height: 40, paddingRight: 8 }}
          >
            <option value="ALL">All Statuses</option>
            <option value="NEW">New</option>
            <option value="QUALIFIED">Qualified</option>
            <option value="CONVERTED">Converted</option>
            <option value="LOST">Lost</option>
          </select>
        </div>
      </div>


      {/* Leads List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>Fetching leads from spreadsheet...</div>
      ) : filteredLeads.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: 12 }}>
          <AlertCircle size={32} style={{ marginBottom: 12, color: 'var(--text-tertiary)' }} />
          <p>No leads found matching criteria.</p>
        </div>
      ) : (
        <div className="grid-1">
          {filteredLeads.map(lead => (
            <div className="card" key={lead.lead_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ flex: 1, minWidth: 260 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>{lead.display_id}</span>
                  <span className={`badge badge-${lead.status.toLowerCase()}`}>{lead.status}</span>
                  <span style={{ 
                    fontSize: 10, 
                    fontWeight: 700, 
                    padding: '2px 6px', 
                    borderRadius: 4, 
                    backgroundColor: lead.temperature === 'HOT' ? '#ffebee' : lead.temperature === 'WARM' ? '#fff3e0' : '#e3f2fd',
                    color: lead.temperature === 'HOT' ? '#c62828' : lead.temperature === 'WARM' ? '#e65100' : '#0d47a1',
                  }}>{lead.temperature}</span>
                </div>
                
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{lead.name}</h3>
                
                <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8, flexWrap: 'wrap' }}>
                  <span>Phone: {lead.phone}</span>
                  {lead.whatsapp && <span>WhatsApp: {lead.whatsapp}</span>}
                  {lead.email && <span>Email: {lead.email}</span>}
                </div>

                <div style={{ backgroundColor: 'var(--bg-primary)', padding: 10, borderRadius: 6, fontSize: 13 }}>
                  <div><strong>Interest:</strong> {lead.interest_type} {lead.specific_interest ? `(${lead.specific_interest})` : ''}</div>
                  {(lead.budget_min || lead.budget_max) && (
                    <div style={{ marginTop: 2, color: 'var(--text-secondary)' }}>
                      <strong>Budget:</strong> ₦{Number(lead.budget_min || 0).toLocaleString()} - ₦{Number(lead.budget_max || 0).toLocaleString()}
                    </div>
                  )}
                  {lead.pain_point && (
                    <div style={{ marginTop: 4, color: 'var(--text-primary)', fontStyle: 'italic' }}>
                      &ldquo;{lead.pain_point}&rdquo;
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                  <Calendar size={13} />
                  <span>Entered: <strong>{formatEntryDate(lead.created_at)}</strong></span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center', alignSelf: 'center', flexWrap: 'wrap' }}>
                {/* Edit Button - available for CRO and Manager */}
                <button
                  type="button"
                  onClick={() => openEditModal(lead)}
                  className="btn btn-secondary"
                  title="Edit lead details"
                  style={{
                    height: 36,
                    padding: '0 12px',
                    fontSize: 12,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <Edit3 size={14} /> Edit
                </button>

                {lead.status === 'NEW' && (
                  <button 
                    onClick={() => handleQualify(lead.lead_id)}
                    className="btn btn-primary"
                    style={{ height: 36, fontSize: 12 }}
                    disabled={actionLoading[lead.lead_id]}
                  >
                    {actionLoading[lead.lead_id] ? 'Qualifying...' : 'Qualify Lead'}
                  </button>
                )}
                
                {lead.status === 'QUALIFIED' && (
                  <div style={{ color: 'var(--color-success)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                    <Check size={16} /> Qualified
                  </div>
                )}
                {lead.status === 'CONVERTED' && (
                  <div style={{ color: 'var(--accent-color)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                    <CheckCircle size={16} /> Converted to Sale
                  </div>
                )}

                {isManager && (
                  <button
                    onClick={() => setLeadToDelete(lead)}
                    className="btn btn-secondary"
                    title="Delete lead and associated records"
                    style={{
                      height: 36,
                      width: 36,
                      padding: 0,
                      color: 'var(--color-danger)',
                      borderColor: 'rgba(255, 59, 48, 0.3)',
                      backgroundColor: 'rgba(255, 59, 48, 0.05)',
                      borderRadius: 8
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Lead Modal */}
      {editingLead && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div className="card" style={{
            maxWidth: 520,
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            margin: 0,
            padding: 24,
            boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid var(--border-color)', paddingBottom: 12 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>Edit Lead Details</h3>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  ID: {editingLead.display_id} • Entered: {formatEntryDate(editingLead.created_at)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                disabled={isSavingEdit}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit}>
              {/* Contact Information */}
              <div style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--accent-color)', marginBottom: 10 }}>
                Customer Contact
              </div>

              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Phone Number *</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={editFormData.phone}
                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">WhatsApp Number</label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="Leave blank if same"
                    value={editFormData.whatsapp}
                    onChange={(e) => setEditFormData({ ...editFormData, whatsapp: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email Address (Optional)</label>
                <input
                  type="email"
                  className="form-control"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                />
              </div>

              {/* Requirement & Product Interest */}
              <div style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--accent-color)', marginTop: 16, marginBottom: 10 }}>
                Interest & Requirements
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-control"
                    value={editFormData.interest_type}
                    onChange={(e) => setEditFormData({ ...editFormData, interest_type: e.target.value })}
                  >
                    <option value="Laptop">Laptop Sales</option>
                    <option value="Desktop">Desktop Sales</option>
                    <option value="Accessories">Accessories & Gadgets</option>
                    <option value="Repair">Computer Repairs</option>
                    <option value="Academy">Gigacademy Training</option>
                    <option value="Workspace">Workspace Services</option>
                    <option value="Other">Other Solutions</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Condition</label>
                  <select
                    className="form-control"
                    value={editFormData.condition_preference}
                    onChange={(e) => setEditFormData({ ...editFormData, condition_preference: e.target.value })}
                  >
                    <option value="New">New</option>
                    <option value="Fairly used">Fairly used</option>
                    <option value="Either">Either</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Specific Model / Specs</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. HP EliteBook Core i5 16GB"
                  value={editFormData.specific_interest}
                  onChange={(e) => setEditFormData({ ...editFormData, specific_interest: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Budget Min (₦)</label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="Min"
                    value={editFormData.budget_min}
                    onChange={(e) => setEditFormData({ ...editFormData, budget_min: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Budget Max (₦)</label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="Max"
                    value={editFormData.budget_max}
                    onChange={(e) => setEditFormData({ ...editFormData, budget_max: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Primary Intended Use</label>
                  <select
                    className="form-control"
                    value={editFormData.purpose}
                    onChange={(e) => setEditFormData({ ...editFormData, purpose: e.target.value })}
                  >
                    <option value="General use">General Office Use</option>
                    <option value="School">School/Academic Work</option>
                    <option value="Programming">Programming / Web Dev</option>
                    <option value="Data Analysis">Data Analysis / Science</option>
                    <option value="Graphics">Graphic Design / AutoCAD</option>
                    <option value="Gaming">Gaming</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Temperature</label>
                  <select
                    className="form-control"
                    value={editFormData.temperature}
                    onChange={(e) => setEditFormData({ ...editFormData, temperature: e.target.value })}
                  >
                    <option value="HOT">HOT (Immediate buy)</option>
                    <option value="WARM">WARM (Deciding soon)</option>
                    <option value="COLD">COLD (Just inquiring)</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Pain Points / Needs / Notes</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="e.g. Needs strong battery and durable keyboard"
                  value={editFormData.pain_point}
                  onChange={(e) => setEditFormData({ ...editFormData, pain_point: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditingLead(null)}
                  disabled={isSavingEdit}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSavingEdit}
                  style={{ gap: 8 }}
                >
                  <Save size={16} /> {isSavingEdit ? 'Saving Changes...' : 'Save Updates'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* Confirmation Modal for Lead Deletion (Manager only) */}
      {leadToDelete && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div className="card" style={{ maxWidth: 400, width: '100%', margin: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 59, 48, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-danger)'
              }}>
                <Trash2 size={20} />
              </div>
              <h3 style={{ fontSize: 17, fontWeight: 700 }}>Delete Lead?</h3>
            </div>

            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.5 }}>
              Are you sure you want to delete lead <strong>{leadToDelete.display_id} ({leadToDelete.name})</strong>?
            </p>

            <div style={{
              backgroundColor: 'rgba(255, 59, 48, 0.08)',
              border: '1px solid rgba(255, 59, 48, 0.2)',
              borderRadius: 8,
              padding: 12,
              marginBottom: 20,
              fontSize: 13,
              color: '#c62828'
            }}>
              <strong>Warning:</strong> All associated data (pipeline opportunities, scheduled follow-ups, and timeline activities) linked to this lead will also be permanently deleted.
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setLeadToDelete(null)}
                disabled={isDeleting}
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDeleteLead}
                disabled={isDeleting}
                style={{ flex: 1.2 }}
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
