import React, { useState, useEffect } from 'react';
import { Upload, Search, Edit2, Trash2, X, Save, Loader2 } from 'lucide-react';
import { supabaseDb } from '../services/supabaseService';
import { Customer } from '../types';
import { toast } from './Toast';
import ConfirmDialog from './ConfirmDialog';
import { sanitizeCustomerName, sanitizeEmail, sanitizePhone, sanitizeOrderId } from '../utils/sanitize';

const Customers: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Customer | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; customer: Customer | null }>({
    isOpen: false,
    customer: null,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    const loadCustomers = async () => {
      try {
        setLoading(true);
        const loadedCustomers = await supabaseDb.getCustomers();
        setCustomers(loadedCustomers);
      } catch (error) {
        console.error('Failed to load customers:', error);
        toast.error('Failed to load customers');
      } finally {
        setLoading(false);
      }
    };
    loadCustomers();

    const unsubscribe = supabaseDb.subscribe(async () => {
      const loadedCustomers = await supabaseDb.getCustomers();
      setCustomers(loadedCustomers);
    });
    return unsubscribe;
  }, []);

  const validateCSV = (csvData: string): { valid: boolean; errors: string[]; customers: any[] } => {
    const errors: string[] = [];
    const lines = csvData.split('\n').filter(line => line.trim());
    
    if (lines.length < 2) {
      return { valid: false, errors: ['CSV must have at least a header row and one data row'], customers: [] };
    }

    const header = lines[0].toLowerCase().split(',').map(h => h.trim());
    const requiredHeaders = ['name', 'phone', 'email', 'order id', 'product', 'refund status'];
    const missingHeaders = requiredHeaders.filter(h => !header.some(h2 => h2.includes(h.toLowerCase().split(' ')[0])));
    
    if (missingHeaders.length > 0) {
      errors.push(`Missing required columns: ${missingHeaders.join(', ')}`);
    }

    const customers: any[] = [];
    const nameIndex = header.findIndex(h => h.includes('name'));
    const phoneIndex = header.findIndex(h => h.includes('phone'));
    const emailIndex = header.findIndex(h => h.includes('email'));
    const orderIndex = header.findIndex(h => h.includes('order'));
    const productIndex = header.findIndex(h => h.includes('product'));
    const refundIndex = header.findIndex(h => h.includes('refund'));

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const values = line.split(',').map(v => v.trim());
      const rowErrors: string[] = [];

      if (nameIndex >= 0 && (!values[nameIndex] || values[nameIndex].length < 2)) {
        rowErrors.push(`Row ${i + 1}: Name is required and must be at least 2 characters`);
      }

      if (emailIndex >= 0 && values[emailIndex]) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(values[emailIndex])) {
          rowErrors.push(`Row ${i + 1}: Invalid email format`);
        }
      }

      if (rowErrors.length > 0) {
        errors.push(...rowErrors);
        continue;
      }

      customers.push({
        name: values[nameIndex] || 'Unknown',
        phone: values[phoneIndex] || '',
        email: values[emailIndex] || '',
        order_id: values[orderIndex] || `ORD-${Date.now()}-${i}`,
        product_name: values[productIndex] || 'Imported Item',
        refund_status: values[refundIndex] || 'None',
      });
    }

    return { valid: errors.length === 0, errors, customers };
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      if (!text) {
        setUploading(false);
        return;
      }

      try {
        const validation = validateCSV(text);
        
        if (!validation.valid) {
          toast.error(`CSV validation failed: ${validation.errors.slice(0, 3).join('; ')}${validation.errors.length > 3 ? '...' : ''}`);
          setUploading(false);
          return;
        }

        // Convert to the format expected by uploadCustomerDatabase
        const csvLines = text.split('\n');
        const header = csvLines[0];
        const dataLines = csvLines.slice(1).filter(line => line.trim());
        const csvContent = [header, ...dataLines].join('\n');

        const count = await supabaseDb.uploadCustomerDatabase(csvContent);
        toast.success(`Successfully imported ${count} customers.`);
      } catch (error: any) {
        console.error('Upload error:', error);
        toast.error(error.message || 'Failed to upload CSV file');
      } finally {
        setUploading(false);
        // Reset file input
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleEdit = (customer: Customer) => {
    setEditingId(customer.id);
    setEditData({ ...customer });
  };

  const handleSaveEdit = async () => {
    if (!editData) return;

    try {
      // Sanitize input data
      const sanitizedData: Customer = {
        ...editData,
        name: sanitizeCustomerName(editData.name),
        email: sanitizeEmail(editData.email),
        phone: sanitizePhone(editData.phone),
        orderId: sanitizeOrderId(editData.orderId),
        productName: editData.productName.substring(0, 200), // Limit length
      };

      await supabaseDb.updateCustomer(sanitizedData);
      setEditingId(null);
      setEditData(null);
      toast.success('Customer updated successfully');
    } catch (error: any) {
      console.error('Update error:', error);
      toast.error(error.message || 'Failed to update customer');
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditData(null);
  };

  const handleDeleteClick = (customer: Customer) => {
    setDeleteConfirm({ isOpen: true, customer });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.customer) return;

    try {
      await supabaseDb.deleteCustomer(deleteConfirm.customer.id);
      toast.success('Customer deleted successfully');
      setDeleteConfirm({ isOpen: false, customer: null });
    } catch (error: any) {
      console.error('Delete error:', error);
      toast.error(error.message || 'Failed to delete customer');
    }
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedCustomers = filteredCustomers.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  return (
    <>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 h-full flex flex-col">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Customer Database</h2>
            <p className="text-sm text-slate-500">Manage customer records for AI context lookup.</p>
          </div>
          <div className="flex gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search name, Order ID, or email..."
                className="pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>
            <label className={`cursor-pointer flex items-center gap-2 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              uploading ? 'bg-slate-400 cursor-not-allowed' : 'bg-slate-900 hover:bg-slate-800'
            }`}>
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Upload CSV
                </>
              )}
              <input
                type="file"
                className="hidden"
                onChange={handleFileUpload}
                accept=".csv"
                disabled={uploading}
              />
            </label>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            </div>
          ) : (
            <>
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-slate-900 font-medium sticky top-0">
                  <tr>
                    <th className="p-4 border-b border-slate-200">Name</th>
                    <th className="p-4 border-b border-slate-200">Contact</th>
                    <th className="p-4 border-b border-slate-200">Order ID</th>
                    <th className="p-4 border-b border-slate-200">Product</th>
                    <th className="p-4 border-b border-slate-200">Refund Status</th>
                    <th className="p-4 border-b border-slate-200">Delivery</th>
                    <th className="p-4 border-b border-slate-200">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedCustomers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        {searchTerm ? 'No customers match your search.' : 'No customers found. Try uploading a CSV.'}
                      </td>
                    </tr>
                  )}
                  {paginatedCustomers.map(c => {
                    const isEditing = editingId === c.id;
                    const data = isEditing && editData ? editData : c;

                    return (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="p-4 font-medium text-slate-900 flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs">
                            {data.name.charAt(0)}
                          </div>
                          {isEditing ? (
                            <input
                              type="text"
                              value={editData?.name || ''}
                              onChange={(e) => setEditData({ ...editData!, name: e.target.value })}
                              className="px-2 py-1 border border-slate-300 rounded text-sm w-32"
                            />
                          ) : (
                            data.name
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <div className="space-y-1">
                              <input
                                type="email"
                                value={editData?.email || ''}
                                onChange={(e) => setEditData({ ...editData!, email: e.target.value })}
                                className="px-2 py-1 border border-slate-300 rounded text-sm w-full"
                              />
                              <input
                                type="tel"
                                value={editData?.phone || ''}
                                onChange={(e) => setEditData({ ...editData!, phone: e.target.value })}
                                className="px-2 py-1 border border-slate-300 rounded text-sm w-full"
                              />
                            </div>
                          ) : (
                            <>
                              <div>{data.email}</div>
                              <div className="text-xs text-slate-400">{data.phone}</div>
                            </>
                          )}
                        </td>
                        <td className="p-4 font-mono text-slate-500">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editData?.orderId || ''}
                              onChange={(e) => setEditData({ ...editData!, orderId: e.target.value })}
                              className="px-2 py-1 border border-slate-300 rounded text-sm font-mono w-32"
                            />
                          ) : (
                            data.orderId
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editData?.productName || ''}
                              onChange={(e) => setEditData({ ...editData!, productName: e.target.value })}
                              className="px-2 py-1 border border-slate-300 rounded text-sm w-32"
                            />
                          ) : (
                            data.productName
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <select
                              value={editData?.refundStatus || 'None'}
                              onChange={(e) => setEditData({ ...editData!, refundStatus: e.target.value as any })}
                              className="px-2 py-1 border border-slate-300 rounded text-sm"
                            >
                              <option value="None">None</option>
                              <option value="Pending">Pending</option>
                              <option value="Approved">Approved</option>
                              <option value="Rejected">Rejected</option>
                            </select>
                          ) : (
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              data.refundStatus === 'Approved' ? 'bg-green-100 text-green-700' :
                              data.refundStatus === 'Pending' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {data.refundStatus}
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-xs">
                          {isEditing ? (
                            <select
                              value={editData?.deliveryStatus || 'Processing'}
                              onChange={(e) => setEditData({ ...editData!, deliveryStatus: e.target.value as any })}
                              className="px-2 py-1 border border-slate-300 rounded text-sm"
                            >
                              <option value="Processing">Processing</option>
                              <option value="In Transit">In Transit</option>
                              <option value="Delivered">Delivered</option>
                            </select>
                          ) : (
                            data.deliveryStatus
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <div className="flex gap-2">
                              <button
                                onClick={handleSaveEdit}
                                className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                                title="Save"
                              >
                                <Save className="w-4 h-4" />
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                className="p-1.5 text-slate-600 hover:bg-slate-100 rounded transition-colors"
                                title="Cancel"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleEdit(c)}
                                className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteClick(c)}
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {totalPages > 1 && (
                <div className="p-4 border-t border-slate-200 flex items-center justify-between">
                  <div className="text-sm text-slate-600">
                    Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, filteredCustomers.length)} of {filteredCustomers.length} customers
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1 border border-slate-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
                    >
                      Previous
                    </button>
                    <span className="px-3 py-1 text-sm text-slate-600">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1 border border-slate-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        title="Delete Customer"
        message={`Are you sure you want to delete ${deleteConfirm.customer?.name}? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteConfirm({ isOpen: false, customer: null })}
      />
    </>
  );
};

export default Customers;
