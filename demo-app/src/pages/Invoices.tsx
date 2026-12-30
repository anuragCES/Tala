import React, { useState } from 'react';
import { useVoiceAction } from '@voice-web/react-agent';

interface Invoice {
  id: string;
  customer: string;
  amount: number;
  status: 'paid' | 'pending' | 'overdue';
  date: string;
}

const INITIAL: Invoice[] = [
  { id: 'INV-001', customer: 'Acme Corp', amount: 2400, status: 'paid', date: '2026-12-20' },
  { id: 'INV-002', customer: 'TechStart Inc', amount: 1800, status: 'pending', date: '2026-12-22' },
  { id: 'INV-003', customer: 'Global Ltd', amount: 3200, status: 'overdue', date: '2026-12-10' },
  { id: 'INV-004', customer: 'StartupXYZ', amount: 950, status: 'pending', date: '2026-12-26' },
];

export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>(INITIAL);
  const [filter, setFilter] = useState<'all' | Invoice['status']>('all');

  const { execute: deleteInvoice } = useVoiceAction({ actionName: 'delete_invoice', requiresConfirmation: true });
  const { execute: markPaid } = useVoiceAction({ actionName: 'mark_invoice_paid' });

  const filtered = invoices.filter((inv) => filter === 'all' || inv.status === filter);

  const highlight = (id: string) => {
    const el = document.getElementById(`invoice-${id}`);
    if (!el) return;
    el.classList.add('voice-highlight');
    setTimeout(() => el.classList.remove('voice-highlight'), 1200);
  };

  return (
    <div className="page" id="invoices-page">
      <h2 id="invoices-title">Invoices</h2>

      <div className="filters">
        <select value={filter} onChange={(e) => setFilter(e.target.value as any)} aria-label="Status filter">
          <option value="all">All Status</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      <table className="invoices-table">
        <thead>
          <tr><th>Invoice ID</th><th>Customer</th><th>Amount</th><th>Status</th><th>Date</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {filtered.map((inv) => (
            <tr key={inv.id} id={`invoice-${inv.id}`} onMouseEnter={() => highlight(inv.id)}>
              <td>{inv.id}</td>
              <td>{inv.customer}</td>
              <td>${inv.amount.toLocaleString()}</td>
              <td><span className={`status-badge ${inv.status}`}>{inv.status}</span></td>
              <td>{inv.date}</td>
              <td>
                <button onClick={() => { void markPaid({ invoiceId: inv.id }); setInvoices((prev) => prev.map((x) => x.id === inv.id ? { ...x, status: 'paid' } : x)); }}>
                  Mark Paid
                </button>
                <button onClick={() => { void deleteInvoice({ invoiceId: inv.id }); setInvoices((prev) => prev.filter((x) => x.id !== inv.id)); }}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}