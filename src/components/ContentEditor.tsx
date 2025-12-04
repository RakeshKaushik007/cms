import React, { useState, useEffect } from 'react';
import { User } from '../App';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface ContentEditorProps {
  user: User;
  accessToken: string;
}

interface ContentItem {
  id: string;
  title: string;
  body: string;
  status: 'draft' | 'review' | 'approved' | 'published';
  author: string;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export function ContentEditor({ user, accessToken }: ContentEditorProps) {
  const [contentList, setContentList] = useState<ContentItem[]>([]);
  const [selectedContent, setSelectedContent] = useState<ContentItem | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-6079f403/content`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setContentList(data.content || []);
      } else {
        console.error('Failed to load content:', await response.text());
      }
    } catch (error) {
      console.error('Error loading content:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = () => {
    setSelectedContent(null);
    setTitle('');
    setBody('');
    setIsEditing(true);
  };

  const handleEdit = (content: ContentItem) => {
    setSelectedContent(content);
    setTitle(content.title);
    setBody(content.body);
    setIsEditing(true);
  };

  const handleSave = async (newStatus?: 'draft' | 'review' | 'approved' | 'published') => {
    if (!title.trim()) {
      alert('Please enter a title');
      return;
    }

    setSaving(true);
    try {
      const contentData = {
        title: title.trim(),
        body: body.trim(),
        status: newStatus || selectedContent?.status || 'draft',
        authorId: user.id,
        author: user.name,
      };

      const url = selectedContent
        ? `https://${projectId}.supabase.co/functions/v1/make-server-6079f403/content/${selectedContent.id}`
        : `https://${projectId}.supabase.co/functions/v1/make-server-6079f403/content`;

      const response = await fetch(url, {
        method: selectedContent ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(contentData),
      });

      if (response.ok) {
        await loadContent();
        setIsEditing(false);
        setSelectedContent(null);
        setTitle('');
        setBody('');
      } else {
        const error = await response.text();
        console.error('Failed to save content:', error);
        alert('Failed to save content. Please try again.');
      }
    } catch (error) {
      console.error('Error saving content:', error);
      alert('An error occurred while saving.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this content?')) {
      return;
    }

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-6079f403/content/${id}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        await loadContent();
      } else {
        console.error('Failed to delete content:', await response.text());
        alert('Failed to delete content.');
      }
    } catch (error) {
      console.error('Error deleting content:', error);
      alert('An error occurred while deleting.');
    }
  };

  const canEdit = (content: ContentItem) => {
    return user.role === 'admin' || user.id === content.authorId;
  };

  const canApprove = () => {
    return user.role === 'admin' || user.role === 'editor';
  };

  const canPublish = () => {
    return user.role === 'admin';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading content...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-gray-900">Content Management</h2>
          <p className="text-gray-600 mt-1">Create, edit, and manage your content</p>
        </div>
        <button
          onClick={handleCreateNew}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create New Content
        </button>
      </div>

      {isEditing ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-gray-900">
              {selectedContent ? 'Edit Content' : 'Create New Content'}
            </h3>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm text-gray-700 mb-2">
                Title
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="Enter content title..."
              />
            </div>

            <div>
              <label htmlFor="body" className="block text-sm text-gray-700 mb-2">
                Content Body
              </label>
              <textarea
                id="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={12}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                placeholder="Enter your content here..."
              />
            </div>

            <div className="flex items-center gap-3 pt-4">
              <button
                onClick={() => handleSave('draft')}
                disabled={saving}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save as Draft'}
              </button>
              
              {(user.role === 'editor' || user.role === 'admin') && (
                <button
                  onClick={() => handleSave('review')}
                  disabled={saving}
                  className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Submit for Review'}
                </button>
              )}
              
              {canApprove() && selectedContent?.status === 'review' && (
                <button
                  onClick={() => handleSave('approved')}
                  disabled={saving}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Approve'}
                </button>
              )}
              
              {canPublish() && (selectedContent?.status === 'approved' || selectedContent?.status === 'review') && (
                <button
                  onClick={() => handleSave('published')}
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Publishing...' : 'Publish'}
                </button>
              )}
              
              <button
                onClick={() => {
                  setIsEditing(false);
                  setSelectedContent(null);
                  setTitle('');
                  setBody('');
                }}
                className="px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors"
              >
                Cancel
              </button>
            </div>

            {selectedContent && (
              <div className="pt-4 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  Version {selectedContent.version} • Created by {selectedContent.author} on{' '}
                  {new Date(selectedContent.createdAt).toLocaleDateString()}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-gray-900">All Content</h3>
          </div>
          <div className="divide-y divide-gray-200">
            {contentList.length === 0 ? (
              <div className="text-center py-12">
                <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-gray-600">No content created yet</p>
                <p className="text-sm text-gray-500 mt-1">Click "Create New Content" to get started</p>
              </div>
            ) : (
              contentList.map((content) => (
                <div key={content.id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="text-gray-900">{content.title}</h4>
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${
                            content.status === 'published'
                              ? 'bg-green-100 text-green-700'
                              : content.status === 'approved'
                              ? 'bg-blue-100 text-blue-700'
                              : content.status === 'review'
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {content.status}
                        </span>
                      </div>
                      <p className="text-gray-600 line-clamp-2 mb-3">
                        {content.body || 'No content'}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span>By {content.author}</span>
                        <span>•</span>
                        <span>Version {content.version}</span>
                        <span>•</span>
                        <span>{new Date(content.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      {canEdit(content) && (
                        <button
                          onClick={() => handleEdit(content)}
                          className="px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          Edit
                        </button>
                      )}
                      {canApprove() && content.status === 'review' && (
                        <button
                          onClick={() => {
                            setSelectedContent(content);
                            setTitle(content.title);
                            setBody(content.body);
                            handleSave('approved');
                          }}
                          className="px-3 py-2 text-sm text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        >
                          Approve
                        </button>
                      )}
                      {canPublish() && content.status === 'approved' && (
                        <button
                          onClick={() => {
                            setSelectedContent(content);
                            setTitle(content.title);
                            setBody(content.body);
                            handleSave('published');
                          }}
                          className="px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          Publish
                        </button>
                      )}
                      {(user.role === 'admin' || user.id === content.authorId) && (
                        <button
                          onClick={() => handleDelete(content.id)}
                          className="px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
