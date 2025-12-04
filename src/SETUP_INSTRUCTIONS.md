# RaS Techno CMS - Setup Instructions

## 🚀 Getting Started

Your Content Management Software with Multi-Screen and Multi-User collaboration features has been successfully created!

## 📋 Creating Your First User

Since this is a fresh installation, you'll need to create your first admin user. Here's how:

### Option 1: Using the Supabase Dashboard (Recommended)

1. Open your Supabase project dashboard
2. Go to **Authentication** → **Users**
3. Click **Add User** → **Create new user**
4. Fill in the details:
   - **Email**: admin@example.com (or your preferred email)
   - **Password**: Choose a secure password
   - **Auto Confirm User**: ✓ (Check this box)
5. After creating the user, click on the user in the list
6. Go to **User Metadata** section
7. Click **Edit** and add:
   ```json
   {
     "name": "Admin User",
     "role": "admin"
   }
   ```
8. Save the changes

### Option 2: Using the API

You can also create a user by making a POST request to:
```
https://YOUR_PROJECT_ID.supabase.co/functions/v1/make-server-6079f403/signup
```

With this body:
```json
{
  "email": "admin@example.com",
  "password": "your-secure-password",
  "name": "Admin User",
  "role": "admin"
}
```

## 👥 User Roles

The CMS supports three user roles with different permissions:

### 🔵 Admin
- Full system access
- Can manage users, screens, content, schedules, media, and analytics
- Can approve and publish content
- Can create, edit, and delete all resources

### 🟣 Editor
- Can create and edit content
- Can submit content for review
- Can approve content (but cannot publish)
- Can manage screens and schedules
- Cannot manage users

### 🟢 Author
- Can create and draft content only
- Cannot publish or approve content
- Can view screens and schedules
- Limited access to other features

## 🎯 Key Features

### 1. Multi-Screen Content Management
- Configure multiple display screens
- Assign different content to different screens
- Real-time preview of screen content
- Support for landscape and portrait orientations
- Multiple resolution options (HD, Full HD, 4K)

### 2. Multi-User Collaboration
- Role-based access control
- Activity logs track all user actions
- Conflict prevention (content locking)
- Real-time updates across all users

### 3. Content Workflow
- **Draft** → **Review** → **Approved** → **Published**
- Version control for all content
- Rollback capability
- Rich text editing

### 4. Scheduling System
- Schedule content for specific date/time ranges
- Recurring schedules (daily, weekly, monthly)
- Multiple schedules per screen
- Active/inactive toggle for schedules

### 5. Media Library
- Upload and manage images, videos, and documents
- Search and filter by type
- Metadata tagging
- Automatic file size tracking

### 6. Analytics & Reports
- Track views, clicks, and engagement
- Screen performance metrics
- Content performance analysis
- Export reports to Excel/PDF
- Time-based analytics (weekly, monthly, yearly)

## 🔐 Security Features

- JWT-based authentication
- Role-based permissions
- Activity audit logs
- Secure API endpoints
- Protected routes

## 📱 Using the CMS

1. **Login**: Use your credentials on the login page
2. **Dashboard**: View overview of all screens and content
3. **Content**: Create, edit, and manage content with workflow
4. **Screens**: Configure display screens and assign content
5. **Schedule**: Set up content schedules for automated display
6. **Media Library**: Upload and manage media assets
7. **Analytics**: Track performance and generate reports
8. **Users** (Admin only): Manage team members and permissions

## 💡 Tips

- Always publish content before assigning it to screens
- Use schedules for time-based content rotation
- Check activity logs to monitor team collaboration
- Export analytics regularly for reporting
- Assign appropriate roles to team members based on their responsibilities

## 🆘 Need Help?

If you encounter any issues:
1. Check the browser console for error messages
2. Verify your Supabase connection is active
3. Ensure your user has the correct role in user_metadata
4. Check that the server is running properly

## 🎉 You're Ready!

Log in with your admin credentials and start managing your multi-screen content system!
