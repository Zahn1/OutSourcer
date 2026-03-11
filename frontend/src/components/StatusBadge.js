import React from 'react';
import { JOB_STATUS } from '../constants/config';

function StatusBadge({ status }) {
  const getStatusClass = (status) => {
    switch (Number(status)) {
      case 0:
        return 'status-created';
      case 1:
        return 'status-funded';
      case 2:
        return 'status-submitted';
      case 3:
        return 'status-completed';
      case 4:
        return 'status-cancelled';
      default:
        return 'status-created';
    }
  };

  const getStatusText = (status) => {
    return JOB_STATUS[status] || 'Unknown';
  };

  return (
    <span className={`status-badge ${getStatusClass(status)}`}>
      {getStatusText(status)}
    </span>
  );
}

export default StatusBadge;