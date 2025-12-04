import React, { useState, useEffect } from 'react';
import { User } from '../App';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface DashboardProps {
  user: User;
  accessToken: string;
}

interface Screen {
  id: string;
  name: string;
  location: string;
  status: 'active' | 'inactive';
  currentContent?: string;
  lastUpdated: string;
}

interface ContentItem {
  id: string;
  title: string;
  status: 'draft' | 'review' | 'approved' | 'published';
  author: string;
  lastModified: string;
}

export function Dashboard({ user, accessToken }: DashboardProps) {
  const [screens, setScreens] = useState<Screen[]>([]);
  const [recentContent, setRecentContent] = useState<ContentItem[]>([]);
  const [stats, setStats] = useState({
    totalScreens: 0,
    activeScreens: 0,
    totalContent: 0,
    pendingApprovals: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // Fetch screens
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
        setStats((prev) => ({
          ...prev,
          totalScreens: screensData.screens?.length || 0,
          activeScreens: screensData.screens?.filter((s: Screen) => s.status === 'active').length || 0,
        }));
      }

      // Fetch recent content
      const contentResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-6079f403/content/recent`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (contentResponse.ok) {
        const contentData = await contentResponse.json();
        setRecentContent(contentData.content || []);
        setStats((prev) => ({
          ...prev,
          totalContent: contentData.total || 0,
          pendingApprovals: contentData.content?.filter((c: ContentItem) => c.status === 'review').length || 0,
        }));
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h2 className="text-gray-900">Welcome, {user.name}!</h2>
        <p className="text-gray-600 mt-1">Manage your multi-screen content from this dashboard</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Screens</p>
              <p className="text-gray-900 mt-1">{stats.totalScreens}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Screens</p>
              <p className="text-gray-900 mt-1">{stats.activeScreens}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Content</p>
              <p className="text-gray-900 mt-1">{stats.totalContent}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending Approvals</p>
              <p className="text-gray-900 mt-1">{stats.pendingApprovals}</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Screens Overview */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-gray-900">Active Screens</h3>
          <p className="text-sm text-gray-600 mt-1">Real-time status of all connected screens</p>
        </div>
        <div className="p-6">
          {screens.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-600">No screens configured yet</p>
              <p className="text-sm text-gray-500 mt-1">Go to Screens tab to add your first screen</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {screens.map((screen) => (
                <div
                  key={screen.id}
                  className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h4 className="text-gray-900">{screen.name}</h4>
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
                  <div className="bg-gray-900 rounded-lg aspect-video flex items-center justify-center mb-3">
                    {screen.currentContent ? (
                      <p className="text-white text-sm px-4 text-center">{screen.currentContent}</p>
                    ) : (
                      <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                      </svg>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    Last updated: {new Date(screen.lastUpdated).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Content Activity */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-gray-900">Recent Content Activity</h3>
          <p className="text-sm text-gray-600 mt-1">Latest content updates and submissions</p>
        </div>
        <div className="p-6">
          {recentContent.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-gray-600">No content created yet</p>
              <p className="text-sm text-gray-500 mt-1">Go to Content tab to create your first content</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentContent.slice(0, 5).map((content) => (
                <div
                  key={content.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors"
                >
                  <div className="flex-1">
                    <h4 className="text-gray-900">{content.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      By {content.author} • {new Date(content.lastModified).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 text-sm rounded-full ${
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
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
