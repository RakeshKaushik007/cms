import React, { useState, useEffect } from 'react';
import { User } from '../App';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface ScreenManagementProps {
  user: User;
  accessToken: string;
}

interface Screen {
  id: string;
  name: string;
  location: string;
  status: 'active' | 'inactive';
  currentContent?: string;
  currentContentId?: string;
  orientation: 'landscape' | 'portrait';
  resolution: string;
  lastUpdated: string;
}

interface ContentItem {
  id: string;
  title: string;
  status: string;
}

export function ScreenManagement({ user, accessToken }: ScreenManagementProps) {
  const [screens, setScreens] = useState<Screen[]>([]);
  const [contentList, setContentList] = useState<ContentItem[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingScreen, setEditingScreen] = useState<Screen | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    status: 'active' as 'active' | 'inactive',
    orientation: 'landscape' as 'landscape' | 'portrait',
    resolution: '1920x1080',
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load screens
      const screensResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-6079f403/screens`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (screensResponse.ok) {
        const screensData = await screensResponse.json();
        setScreens(screensData.screens || []);
      }

      // Load published content for assignment
      const contentResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-6079f403/content?status=published`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (contentResponse.ok) {
        const contentData = await contentResponse.json();
        setContentList(contentData.content || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setEditingScreen(null);
    setFormData({
      name: '',
      location: '',
      status: 'active',
      orientation: 'landscape',
      resolution: '1920x1080',
    });
    setIsAdding(true);
  };

  const handleEdit = (screen: Screen) => {
    setEditingScreen(screen);
    setFormData({
      name: screen.name,
      location: screen.location,
      status: screen.status,
      orientation: screen.orientation,
      resolution: screen.resolution,
    });
    setIsAdding(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.location.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    setSaving(true);
    try {
      const url = editingScreen
        ? `https://${projectId}.supabase.co/functions/v1/make-server-6079f403/screens/${editingScreen.id}`
        : `https://${projectId}.supabase.co/functions/v1/make-server-6079f403/screens`;

      const response = await fetch(url, {
        method: editingScreen ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        await loadData();
        setIsAdding(false);
        setEditingScreen(null);
      } else {
        const error = await response.text();
        console.error('Failed to save screen:', error);
        alert('Failed to save screen. Please try again.');
      }
    } catch (error) {
      console.error('Error saving screen:', error);
      alert('An error occurred while saving.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this screen?')) {
      return;
    }

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-6079f403/screens/${id}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        await loadData();
      } else {
        console.error('Failed to delete screen:', await response.text());
        alert('Failed to delete screen.');
      }
    } catch (error) {
      console.error('Error deleting screen:', error);
      alert('An error occurred while deleting.');
    }
  };

  const handleAssignContent = async (screenId: string, contentId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-6079f403/screens/${screenId}/assign`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ contentId }),
        }
      );

      if (response.ok) {
        await loadData();
      } else {
        console.error('Failed to assign content:', await response.text());
        alert('Failed to assign content.');
      }
    } catch (error) {
      console.error('Error assigning content:', error);
      alert('An error occurred while assigning content.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading screens...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-gray-900">Screen Management</h2>
          <p className="text-gray-600 mt-1">Configure and manage your display screens</p>
        </div>
        {user.role === 'admin' && (
          <button
            onClick={handleAddNew}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add New Screen
          </button>
        )}
      </div>

      {isAdding ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-gray-900">
              {editingScreen ? 'Edit Screen' : 'Add New Screen'}
            </h3>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="name" className="block text-sm text-gray-700 mb-2">
                  Screen Name *
                </label>
                <input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="e.g., Hotel Lobby Screen"
                />
              </div>

              <div>
                <label htmlFor="location" className="block text-sm text-gray-700 mb-2">
                  Location *
                </label>
                <input
                  id="location"
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="e.g., Building A - Lobby"
                />
              </div>

              <div>
                <label htmlFor="status" className="block text-sm text-gray-700 mb-2">
                  Status
                </label>
                <select
                  id="status"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label htmlFor="orientation" className="block text-sm text-gray-700 mb-2">
                  Orientation
                </label>
                <select
                  id="orientation"
                  value={formData.orientation}
                  onChange={(e) => setFormData({ ...formData, orientation: e.target.value as 'landscape' | 'portrait' })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="landscape">Landscape</option>
                  <option value="portrait">Portrait</option>
                </select>
              </div>

              <div>
                <label htmlFor="resolution" className="block text-sm text-gray-700 mb-2">
                  Resolution
                </label>
                <select
                  id="resolution"
                  value={formData.resolution}
                  onChange={(e) => setFormData({ ...formData, resolution: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="1920x1080">1920x1080 (Full HD)</option>
                  <option value="3840x2160">3840x2160 (4K)</option>
                  <option value="1280x720">1280x720 (HD)</option>
                  <option value="1080x1920">1080x1920 (Portrait Full HD)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-4">
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingScreen ? 'Update Screen' : 'Add Screen'}
              </button>
              <button
                onClick={() => {
                  setIsAdding(false);
                  setEditingScreen(null);
                }}
                className="px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {screens.length === 0 ? (
            <div className="col-span-full bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
              <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-600">No screens configured yet</p>
              <p className="text-sm text-gray-500 mt-1">Click "Add New Screen" to create your first screen</p>
            </div>
          ) : (
            screens.map((screen) => (
              <div key={screen.id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-gray-900">{screen.name}</h3>
                      <p className="text-sm text-gray-600 mt-1">{screen.location}</p>
                    </div>
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        screen.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {screen.status}
                    </span>
                  </div>

                  {/* Screen Preview */}
                  <div
                    className={`bg-gray-900 rounded-lg flex items-center justify-center mb-4 ${
                      screen.orientation === 'landscape' ? 'aspect-video' : 'aspect-[9/16]'
                    }`}
                  >
                    {screen.currentContent ? (
                      <div className="text-white text-center px-4">
                        <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        <p className="text-sm">{screen.currentContent}</p>
                      </div>
                    ) : (
                      <div className="text-gray-500 text-center">
                        <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                        </svg>
                        <p className="text-sm">No content</p>
                      </div>
                    )}
                  </div>

                  {/* Screen Info */}
                  <div className="space-y-2 text-sm text-gray-600 mb-4">
                    <div className="flex items-center justify-between">
                      <span>Orientation:</span>
                      <span className="text-gray-900 capitalize">{screen.orientation}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Resolution:</span>
                      <span className="text-gray-900">{screen.resolution}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Last Updated:</span>
                      <span className="text-gray-900">
                        {new Date(screen.lastUpdated).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Assign Content */}
                  <div className="mb-4">
                    <label className="block text-sm text-gray-700 mb-2">Assign Content</label>
                    <select
                      value={screen.currentContentId || ''}
                      onChange={(e) => handleAssignContent(screen.id, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    >
                      <option value="">No content assigned</option>
                      {contentList.map((content) => (
                        <option key={content.id} value={content.id}>
                          {content.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Actions */}
                  {user.role === 'admin' && (
                    <div className="flex items-center gap-2 pt-4 border-t border-gray-200">
                      <button
                        onClick={() => handleEdit(screen)}
                        className="flex-1 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(screen.id)}
                        className="flex-1 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
