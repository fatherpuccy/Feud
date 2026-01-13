import React from 'react';
import './GetStartedButton.css';

const GetStartedButton = ({ label = "Get started", className = "" }) => {
  return (
    <button className={`get-started-btn ${className}`}>
      {label}
    </button>
  );
};

export default GetStartedButton;
