import React from 'react';
import './NotFoundPage.css';

export function NotFoundPage() {
  return (
    <section className="not-found-section">
      <div className="not-found-container">
        <div className="not-found-bg" aria-hidden="true">
          <h1>404</h1>
        </div>

        <div className="not-found-content">
          <h3>Look like you're lost</h3>
          <p>The page you are looking for is not available!</p>

          <button 
            className="not-found-btn"
            onClick={() => window.location.href = "/"}
          >
            Go to Home
          </button>
        </div>
      </div>
    </section>
  );
}
