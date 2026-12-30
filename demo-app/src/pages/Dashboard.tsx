import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useVoiceAction } from '@voice-web/react-agent';

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const { execute: exportData } = useVoiceAction({ actionName: 'export_data', requiresConfirmation: true });
  const { execute: refreshData } = useVoiceAction({ actionName: 'refresh_data' });

  return (
    <div className="page" id="dashboard-page">
      <h2 id="dashboard-title">Dashboard</h2>

      <div className="stats-grid">
        <div className="stat-card" id="stat-revenue">
          <h3>Total Revenue</h3>
          <p className="stat-value">$48,294</p>
          <span className="stat-change positive">+12% from last month</span>
        </div>
        <div className="stat-card" id="stat-orders">
          <h3>Active Orders</h3>
          <p className="stat-value">142</p>
          <span className="stat-change positive">+8% from last month</span>
        </div>
        <div className="stat-card" id="stat-customers">
          <h3>New Customers</h3>
          <p className="stat-value">38</p>
          <span className="stat-change negative">-3% from last month</span>
        </div>
      </div>

      <div className="dashboard-actions">
        <button onClick={() => void refreshData({})}>Refresh Data</button>
        <button onClick={() => void exportData({})}>Export to CSV</button>
        <button onClick={() => navigate('/invoices')}>View Invoices</button>
      </div>

      <div className="recent-activity" id="recent-activity">
        <h3>Recent Activity</h3>
        <ul>
          <li>New order #1234 received</li>
          <li>Payment processed for order #1230</li>
          <li>Customer support ticket resolved</li>
          <li>Inventory updated: 50 units added</li>
        </ul>
      </div>

      <div className="route-indicator" data-testid="route">route: {location.pathname}</div>
    </div>
  );
}