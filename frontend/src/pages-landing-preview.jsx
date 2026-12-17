// ============================================================
//  LANDING PAGE PREVIEW ROUTE
//  Standalone /preview/:pageId for previewing unpublished pages
// ============================================================

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

export default function LandingPreviewPage() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const [page, setPage] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewport, setViewport] = useState('desktop');
  const [error, setError] = useState('');

  useEffect(() => {
    if (pageId) loadPage();
  }, [pageId]);

  async function loadPage() {
    try {
      const res = await fetch(`/api/pages/${pageId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('bookme_token')}` },
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Page not found');
        setLoading(false);
        return;
      }
      const data = await res.json();
      setPage(data.page);
      setSections(data.sections || []);
    } catch (e) {
      setError('Failed to load page');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading preview...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md text-center">
          <div className="text-4xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Preview Unavailable</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <button onClick={() => navigate('/pages')} className="px-4 py-2 bg-blue-600 text-white rounded-lg">
            Back to Pages
          </button>
        </div>
      </div>
    );
  }

  const viewportClass = {
    desktop: 'w-full',
    tablet: 'w-[768px] mx-auto',
    mobile: 'w-[375px] mx-auto',
  }[viewport];

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Preview toolbar */}
      <div className="bg-white border-b shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(`/pages/${pageId}`)} className="text-sm text-gray-600 hover:text-gray-900">
              ← Back to Editor
            </button>
            <span className="text-gray-300">|</span>
            <span className="text-sm text-gray-700">
              <strong>{page?.title}</strong> Preview
            </span>
            <span className="text-xs px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded">
              {page?.is_published ? 'Published' : 'Draft'}
            </span>
          </div>

          {/* Viewport switcher */}
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewport('desktop')}
              className={`px-3 py-1.5 text-sm rounded ${viewport === 'desktop' ? 'bg-white shadow' : ''}`}
            >
              🖥️ Desktop
            </button>
            <button
              onClick={() => setViewport('tablet')}
              className={`px-3 py-1.5 text-sm rounded ${viewport === 'tablet' ? 'bg-white shadow' : ''}`}
            >
              📱 Tablet
            </button>
            <button
              onClick={() => setViewport('mobile')}
              className={`px-3 py-1.5 text-sm rounded ${viewport === 'mobile' ? 'bg-white shadow' : ''}`}
            >
              📱 Mobile
            </button>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => window.open(`/book/${page?.slug || pageId}`, '_blank')}
              className="px-3 py-1.5 text-sm bg-blue-50 text-blue-700 rounded hover:bg-blue-100"
            >
              Open Public Booking →
            </button>
          </div>
        </div>
      </div>

      {/* Preview content */}
      <div className="p-4 lg:p-8">
        <div className={`${viewportClass} bg-white rounded-xl shadow-2xl overflow-hidden transition-all duration-300`}>
          <iframe
            src={`/book/${page?.slug || pageId}`}
            className="w-full"
            style={{ height: 'calc(100vh - 140px)', minHeight: '600px', border: 'none' }}
            title="Page Preview"
          />
        </div>
      </div>
    </div>
  );
}
