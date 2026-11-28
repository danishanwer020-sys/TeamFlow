# 🚀 TeamFlow - Project & Task Management System

TeamFlow is a modern, responsive project and task management
application designed to help users organize projects, manage
tasks, track deadlines, and improve productivity.

Built using React, Vite, and Supabase, TeamFlow provides
authentication, cloud-based data storage, and an interactive
dashboard.

## 🛠️ Technology Stack

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)

## ✨ Key Features

### 📊 Interactive Dashboard

- Total projects and tasks
- Pending and completed task statistics
- Task completion progress
- Upcoming deadlines
- Overdue task tracking
- Visual analytics and charts

### 📁 Project Management

- Create new projects
- Edit project details
- Delete projects
- Manage project descriptions

### 📝 Task Management

- Create, update, and delete tasks
- Assign tasks to team members
- Set task priorities
- Set task deadlines
- Add task labels
- Mark tasks as completed
- Search, filter, and sort tasks
- Manage subtasks
- Add, edit, and delete comments
- View task activity history

### 👥 Team Member Management

- Add team member contacts
- Manage member names and email addresses
- Assign tasks to members
- Remove team members

### 🔐 Authentication

- User registration
- User login and logout
- Email verification support
- Forgot password
- Password reset
- Password visibility toggle
- Protected application access
- User-specific workspace data

### ☁️ Cloud Database

- Supabase PostgreSQL database
- Persistent cloud data storage
- User-specific database records
- Row Level Security (RLS)
- Cloud-based CRUD operations

### ⚙️ Settings

- Update profile name
- Light and dark themes
- Deadline reminder preferences
- Download workspace backup
- Restore workspace backup
- Reset workspace data

### 📱 Responsive Design

- Modern and professional interface
- Responsive desktop and mobile layouts
- Interactive buttons and animations
- Independent authentication panel scrolling
- Keyboard accessibility

## 🏗️ Application Architecture

```text
User
  |
  v
React Frontend
  |
  v
Supabase Client
  |
  +---- Supabase Authentication
  |
  +---- PostgreSQL Database
          |
          +---- Projects
          +---- Tasks
          +---- Members
```

## 📂 Project Structure

```text
TeamFlow/
|
|-- public/
|   |-- favicon.svg
|   |-- icons.svg
|
|-- src/
|   |-- assets/
|   |-- App.jsx
|   |-- App.css
|   |-- Auth.jsx
|   |-- Auth.css
|   |-- AuthGuard.jsx
|   |-- ResetPassword.jsx
|   |-- database.js
|   |-- supabase.js
|   |-- index.css
|   |-- main.jsx
|
|-- .gitignore
|-- index.html
|-- package.json
|-- package-lock.json
|-- vite.config.js
|-- README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- Git
- Supabase account

### 1. Clone the Repository

```bash
git clone https://github.com/danishanwer020-sys/TeamFlow.git
```

### 2. Navigate to the Project

```bash
cd TeamFlow
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory.

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Configure the required projects, tasks, and members tables,
authentication settings, Row Level Security policies, and
workspace restore function in your Supabase project.

Never expose Supabase secret or service role keys in
frontend code.

### 5. Start the Development Server

```bash
npm run dev
```

Open the application at:

http://localhost:5173

### 6. Build for Production

```bash
npm run build
```

## 📸 Application Screenshots

### 🔐 Login Page
![Login Page](screenshots/LoginPage.png)

### 📝 Signup Page
![Signup Page](screenshots/SignUpPage.png)

### 📊 Dashboard — Dark Mode
![Dark Dashboard](screenshots/dashboard.png)

### ☀️ Dashboard — Light Mode
![Light Dashboard](screenshots/light_mode.png)

### 📁 Project Management
![Projects](screenshots/Projects.png)

### 📋 Task Management
![Tasks](screenshots/Tasks.png)

### 👥 Team Members
![Team Members](screenshots/Members.png)

### ⚙️ Settings
![Settings](screenshots/Setting.png)

## 🌐 Live Demo

🚀 [Launch TeamFlow](https://team-flow-seven-gules.vercel.app/)

Create a free account to explore the application.

### Explore the Features

- Interactive dashboard with task analytics
- Project and task management
- Team member management
- Task comments and activity history
- Subtasks and deadline tracking
- Light and Dark Mode
- Cloud backup and restore
- User authentication and password recovery

## 🎯 Project Objectives

This project was developed to gain practical experience in:

- React component development
- React Hooks and state management
- CRUD operations
- Database integration
- User authentication
- Cloud-based application development
- Responsive web design
- Git and GitHub version control

## 🔮 Future Enhancements

- Real-time multi-user collaboration
- Role-based access control
- Project-specific task organization
- Email and push notifications
- Drag-and-drop Kanban board
- Calendar integration
- File attachments
- Advanced reporting

## 👨‍💻 Developer

**MD Danish Anwar**

MCA Student | Aspiring Web Developer

- Interested in frontend and full-stack development
- Passionate about building practical web applications
- Continuously learning modern development technologies

GitHub: [danishanwer020-sys](https://github.com/danishanwer020-sys)

## ⭐ Support

If you find this project useful, consider giving it a star
on GitHub.

---

**TeamFlow — Plan smarter. Work better. Achieve more.**