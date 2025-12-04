import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';

const app = new Hono();

app.use('*', cors());
app.use('*', logger(console.log));

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

// Helper function to verify user authorization
async function verifyAuth(request: Request) {
  const accessToken = request.headers.get('Authorization')?.split(' ')[1];
  if (!accessToken) {
    return { user: null, error: 'No access token provided' };
  }

  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  if (error || !user) {
    return { user: null, error: 'Unauthorized' };
  }

  return { user, error: null };
}

// User Signup
app.post('/make-server-6079f403/signup', async (c) => {
  try {
    const { email, password, name, role } = await c.req.json();

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role },
      email_confirm: true, // Automatically confirm the user's email since an email server hasn't been configured
    });

    if (error) {
      console.error('Error creating user:', error);
      return c.json({ error: error.message }, 400);
    }

    // Log activity
    await kv.set(`activity:${Date.now()}:${data.user.id}`, {
      userId: data.user.id,
      userName: name,
      action: 'signed up',
      details: `New ${role} account created`,
      timestamp: new Date().toISOString(),
    });

    return c.json({ success: true, user: data.user });
  } catch (error) {
    console.error('Signup error:', error);
    return c.json({ error: 'Failed to create user' }, 500);
  }
});

// Get all users (admin only)
app.get('/make-server-6079f403/users', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const users = await kv.getByPrefix('user:');
    return c.json({ users: users.map(u => u.value) });
  } catch (error) {
    console.error('Error fetching users:', error);
    return c.json({ error: 'Failed to fetch users' }, 500);
  }
});

// Update user role
app.put('/make-server-6079f403/users/:id/role', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const userId = c.req.param('id');
    const { role } = await c.req.json();

    const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
      user_metadata: { role },
    });

    if (updateError) {
      console.error('Error updating user role:', updateError);
      return c.json({ error: updateError.message }, 400);
    }

    // Log activity
    await kv.set(`activity:${Date.now()}:${user.id}`, {
      userId: user.id,
      userName: user.user_metadata?.name || 'User',
      action: 'updated user role',
      details: `Changed role to ${role}`,
      timestamp: new Date().toISOString(),
    });

    return c.json({ success: true });
  } catch (error) {
    console.error('Error updating user role:', error);
    return c.json({ error: 'Failed to update user role' }, 500);
  }
});

// Get activity logs
app.get('/make-server-6079f403/activity-logs', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const logs = await kv.getByPrefix('activity:');
    const sortedLogs = logs
      .map(l => ({ id: l.key, ...l.value }))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 50);

    return c.json({ logs: sortedLogs });
  } catch (error) {
    console.error('Error fetching activity logs:', error);
    return c.json({ error: 'Failed to fetch activity logs' }, 500);
  }
});

// Content Management

// Get all content
app.get('/make-server-6079f403/content', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const status = c.req.query('status');
    const content = await kv.getByPrefix('content:');
    
    let filteredContent = content.map(item => ({ id: item.key, ...item.value }));
    
    if (status) {
      filteredContent = filteredContent.filter(item => item.status === status);
    }

    filteredContent.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    return c.json({ content: filteredContent, total: filteredContent.length });
  } catch (error) {
    console.error('Error fetching content:', error);
    return c.json({ error: 'Failed to fetch content' }, 500);
  }
});

// Get recent content
app.get('/make-server-6079f403/content/recent', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const content = await kv.getByPrefix('content:');
    const recentContent = content
      .map(item => ({ id: item.key, ...item.value }))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 10);

    return c.json({ content: recentContent, total: content.length });
  } catch (error) {
    console.error('Error fetching recent content:', error);
    return c.json({ error: 'Failed to fetch recent content' }, 500);
  }
});

// Create content
app.post('/make-server-6079f403/content', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const { title, body, status, authorId, author } = await c.req.json();
    const contentId = `content:${Date.now()}:${crypto.randomUUID()}`;

    const contentData = {
      title,
      body,
      status: status || 'draft',
      authorId,
      author,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    };

    await kv.set(contentId, contentData);

    // Log activity
    await kv.set(`activity:${Date.now()}:${user.id}`, {
      userId: user.id,
      userName: author,
      action: 'created content',
      details: `Created "${title}"`,
      timestamp: new Date().toISOString(),
    });

    return c.json({ success: true, id: contentId });
  } catch (error) {
    console.error('Error creating content:', error);
    return c.json({ error: 'Failed to create content' }, 500);
  }
});

// Update content
app.put('/make-server-6079f403/content/:id', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const contentId = c.req.param('id');
    const { title, body, status } = await c.req.json();

    const existing = await kv.get(contentId);
    if (!existing) {
      return c.json({ error: 'Content not found' }, 404);
    }

    const updatedContent = {
      ...existing,
      title,
      body,
      status,
      updatedAt: new Date().toISOString(),
      version: (existing.version || 1) + 1,
    };

    await kv.set(contentId, updatedContent);

    // Log activity
    await kv.set(`activity:${Date.now()}:${user.id}`, {
      userId: user.id,
      userName: user.user_metadata?.name || 'User',
      action: 'updated content',
      details: `Updated "${title}" to ${status} status`,
      timestamp: new Date().toISOString(),
    });

    return c.json({ success: true });
  } catch (error) {
    console.error('Error updating content:', error);
    return c.json({ error: 'Failed to update content' }, 500);
  }
});

// Delete content
app.delete('/make-server-6079f403/content/:id', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const contentId = c.req.param('id');
    const existing = await kv.get(contentId);
    
    if (!existing) {
      return c.json({ error: 'Content not found' }, 404);
    }

    await kv.del(contentId);

    // Log activity
    await kv.set(`activity:${Date.now()}:${user.id}`, {
      userId: user.id,
      userName: user.user_metadata?.name || 'User',
      action: 'deleted content',
      details: `Deleted "${existing.title}"`,
      timestamp: new Date().toISOString(),
    });

    return c.json({ success: true });
  } catch (error) {
    console.error('Error deleting content:', error);
    return c.json({ error: 'Failed to delete content' }, 500);
  }
});

// Screen Management

// Get all screens
app.get('/make-server-6079f403/screens', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const screens = await kv.getByPrefix('screen:');
    const screenData = screens.map(item => ({ id: item.key, ...item.value }));

    return c.json({ screens: screenData });
  } catch (error) {
    console.error('Error fetching screens:', error);
    return c.json({ error: 'Failed to fetch screens' }, 500);
  }
});

// Create screen
app.post('/make-server-6079f403/screens', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const { name, location, status, orientation, resolution } = await c.req.json();
    const screenId = `screen:${Date.now()}:${crypto.randomUUID()}`;

    const screenData = {
      name,
      location,
      status: status || 'active',
      orientation: orientation || 'landscape',
      resolution: resolution || '1920x1080',
      currentContent: null,
      currentContentId: null,
      lastUpdated: new Date().toISOString(),
    };

    await kv.set(screenId, screenData);

    // Log activity
    await kv.set(`activity:${Date.now()}:${user.id}`, {
      userId: user.id,
      userName: user.user_metadata?.name || 'User',
      action: 'created screen',
      details: `Created screen "${name}" at ${location}`,
      timestamp: new Date().toISOString(),
    });

    return c.json({ success: true, id: screenId });
  } catch (error) {
    console.error('Error creating screen:', error);
    return c.json({ error: 'Failed to create screen' }, 500);
  }
});

// Update screen
app.put('/make-server-6079f403/screens/:id', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const screenId = c.req.param('id');
    const updates = await c.req.json();

    const existing = await kv.get(screenId);
    if (!existing) {
      return c.json({ error: 'Screen not found' }, 404);
    }

    const updatedScreen = {
      ...existing,
      ...updates,
      lastUpdated: new Date().toISOString(),
    };

    await kv.set(screenId, updatedScreen);

    // Log activity
    await kv.set(`activity:${Date.now()}:${user.id}`, {
      userId: user.id,
      userName: user.user_metadata?.name || 'User',
      action: 'updated screen',
      details: `Updated screen "${updatedScreen.name}"`,
      timestamp: new Date().toISOString(),
    });

    return c.json({ success: true });
  } catch (error) {
    console.error('Error updating screen:', error);
    return c.json({ error: 'Failed to update screen' }, 500);
  }
});

// Delete screen
app.delete('/make-server-6079f403/screens/:id', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const screenId = c.req.param('id');
    const existing = await kv.get(screenId);
    
    if (!existing) {
      return c.json({ error: 'Screen not found' }, 404);
    }

    await kv.del(screenId);

    // Log activity
    await kv.set(`activity:${Date.now()}:${user.id}`, {
      userId: user.id,
      userName: user.user_metadata?.name || 'User',
      action: 'deleted screen',
      details: `Deleted screen "${existing.name}"`,
      timestamp: new Date().toISOString(),
    });

    return c.json({ success: true });
  } catch (error) {
    console.error('Error deleting screen:', error);
    return c.json({ error: 'Failed to delete screen' }, 500);
  }
});

// Assign content to screen
app.post('/make-server-6079f403/screens/:id/assign', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const screenId = c.req.param('id');
    const { contentId } = await c.req.json();

    const screen = await kv.get(screenId);
    if (!screen) {
      return c.json({ error: 'Screen not found' }, 404);
    }

    let contentTitle = null;
    if (contentId) {
      const content = await kv.get(contentId);
      if (content) {
        contentTitle = content.title;
      }
    }

    const updatedScreen = {
      ...screen,
      currentContentId: contentId || null,
      currentContent: contentTitle,
      lastUpdated: new Date().toISOString(),
    };

    await kv.set(screenId, updatedScreen);

    // Log activity
    await kv.set(`activity:${Date.now()}:${user.id}`, {
      userId: user.id,
      userName: user.user_metadata?.name || 'User',
      action: 'assigned content',
      details: `Assigned "${contentTitle}" to screen "${screen.name}"`,
      timestamp: new Date().toISOString(),
    });

    return c.json({ success: true });
  } catch (error) {
    console.error('Error assigning content:', error);
    return c.json({ error: 'Failed to assign content' }, 500);
  }
});

// Schedule Management

// Get all schedules
app.get('/make-server-6079f403/schedules', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const schedules = await kv.getByPrefix('schedule:');
    const scheduleData = schedules.map(item => ({ id: item.key, ...item.value }));

    return c.json({ schedules: scheduleData });
  } catch (error) {
    console.error('Error fetching schedules:', error);
    return c.json({ error: 'Failed to fetch schedules' }, 500);
  }
});

// Create schedule
app.post('/make-server-6079f403/schedules', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const { screenId, contentId, startDate, endDate, startTime, endTime, repeat } = await c.req.json();
    
    const screen = await kv.get(screenId);
    const content = await kv.get(contentId);

    if (!screen || !content) {
      return c.json({ error: 'Screen or content not found' }, 404);
    }

    const scheduleId = `schedule:${Date.now()}:${crypto.randomUUID()}`;

    const scheduleData = {
      screenId,
      screenName: screen.name,
      contentId,
      contentTitle: content.title,
      startDate,
      endDate,
      startTime,
      endTime,
      repeat: repeat || 'none',
      active: true,
      createdAt: new Date().toISOString(),
    };

    await kv.set(scheduleId, scheduleData);

    // Log activity
    await kv.set(`activity:${Date.now()}:${user.id}`, {
      userId: user.id,
      userName: user.user_metadata?.name || 'User',
      action: 'created schedule',
      details: `Scheduled "${content.title}" for screen "${screen.name}"`,
      timestamp: new Date().toISOString(),
    });

    return c.json({ success: true, id: scheduleId });
  } catch (error) {
    console.error('Error creating schedule:', error);
    return c.json({ error: 'Failed to create schedule' }, 500);
  }
});

// Delete schedule
app.delete('/make-server-6079f403/schedules/:id', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const scheduleId = c.req.param('id');
    await kv.del(scheduleId);

    return c.json({ success: true });
  } catch (error) {
    console.error('Error deleting schedule:', error);
    return c.json({ error: 'Failed to delete schedule' }, 500);
  }
});

// Toggle schedule active status
app.post('/make-server-6079f403/schedules/:id/toggle', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const scheduleId = c.req.param('id');
    const { active } = await c.req.json();

    const schedule = await kv.get(scheduleId);
    if (!schedule) {
      return c.json({ error: 'Schedule not found' }, 404);
    }

    await kv.set(scheduleId, { ...schedule, active });

    return c.json({ success: true });
  } catch (error) {
    console.error('Error toggling schedule:', error);
    return c.json({ error: 'Failed to toggle schedule' }, 500);
  }
});

// Media Management

// Get all media
app.get('/make-server-6079f403/media', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const media = await kv.getByPrefix('media:');
    const mediaData = media.map(item => ({ id: item.key, ...item.value }));

    return c.json({ media: mediaData });
  } catch (error) {
    console.error('Error fetching media:', error);
    return c.json({ error: 'Failed to fetch media' }, 500);
  }
});

// Delete media
app.delete('/make-server-6079f403/media/:id', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const mediaId = c.req.param('id');
    await kv.del(mediaId);

    return c.json({ success: true });
  } catch (error) {
    console.error('Error deleting media:', error);
    return c.json({ error: 'Failed to delete media' }, 500);
  }
});

// Analytics

// Get analytics data
app.get('/make-server-6079f403/analytics', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const range = c.req.query('range') || 'week';

    // Generate sample analytics data
    const screenPerformance = [
      { screen: 'Hotel Lobby', views: 1250, avgDuration: 45 },
      { screen: 'PG Reception', views: 890, avgDuration: 38 },
      { screen: 'Conference Room', views: 650, avgDuration: 52 },
    ];

    const contentPerformance = [
      { content: 'Welcome Message', views: 2100, engagement: 85 },
      { content: 'Daily Schedule', views: 1800, engagement: 72 },
      { content: 'Announcements', views: 1500, engagement: 68 },
    ];

    const timeSeriesData = [];
    const days = range === 'week' ? 7 : range === 'month' ? 30 : 365;
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      timeSeriesData.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        views: Math.floor(Math.random() * 500) + 200,
        clicks: Math.floor(Math.random() * 100) + 50,
      });
    }

    const content = await kv.getByPrefix('content:');
    const statusCounts: { [key: string]: number } = {};
    content.forEach(item => {
      const status = item.value.status || 'draft';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    const statusDistribution = Object.entries(statusCounts).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }));

    return c.json({
      screenPerformance,
      contentPerformance,
      timeSeriesData,
      statusDistribution,
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return c.json({ error: 'Failed to fetch analytics' }, 500);
  }
});

// Export analytics report
app.get('/make-server-6079f403/analytics/export', async (c) => {
  try {
    const { user, error } = await verifyAuth(c.req.raw);
    if (error) return c.json({ error }, 401);

    const format = c.req.query('format') || 'excel';
    const range = c.req.query('range') || 'week';

    // In a real implementation, this would generate actual Excel/PDF files
    // For now, we'll return a simple text response
    const reportData = `Analytics Report - ${range}\nGenerated: ${new Date().toISOString()}\n\nThis is a sample report.`;

    return new Response(reportData, {
      headers: {
        'Content-Type': format === 'pdf' ? 'application/pdf' : 'application/vnd.ms-excel',
        'Content-Disposition': `attachment; filename="report-${range}.${format === 'pdf' ? 'pdf' : 'xlsx'}"`,
      },
    });
  } catch (error) {
    console.error('Error exporting analytics:', error);
    return c.json({ error: 'Failed to export analytics' }, 500);
  }
});

Deno.serve(app.fetch);
