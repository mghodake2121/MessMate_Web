# MessMate_Web

## Project Overview

MessMate is a full-stack web-based Mess Management System developed to simplify food menu management and student mess services. It provides separate functionalities for students and administrators.

Students can view weekly food menus, check meal details, download menus and submit food feedback. Administrators can manage food menus and review student feedback.

## Project Objectives

- Digitize mess management operations.
- Provide easy access to weekly food menus.
- Reduce manual menu management.
- Collect student feedback.
- Provide secure student and administrator access.

## Features

### Student Module

- Student registration and login
- Forgot password
- Student profile
- Weekly food menu
- Meal details and pricing
- Search and filter menus
- Food rating and feedback
- Weekly menu download
- Local JSON file reading
- Live weather information

### Admin Module

- Admin registration and login
- Admin dashboard
- Add food menus
- View food menus
- Update food menus
- Delete food menus
- Search and filter menus
- View student feedback
- Average food rating
- Role-based access control

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling and responsive design |
| JavaScript | Frontend functionality and DOM manipulation |
| Node.js | Backend runtime environment |
| Express.js | Backend framework and REST APIs |
| Firebase Authentication | User authentication |
| Firebase Cloud Firestore | Cloud database |
| Open-Meteo API | Live weather information |
| Git and GitHub | Version control and source code management |

## External API Integrations

1. Firebase Authentication API – User registration, login and password recovery.
2. Firebase Cloud Firestore API – Database storage and CRUD operations.
3. Open-Meteo Weather API – Temperature, humidity and wind speed information.

## CRUD Operations

| Operation | Functionality |
|---|---|
| Create | Add new food menus |
| Read | View food menus and meal details |
| Update | Modify existing food menus |
| Delete | Remove food menus |
| Search | Find menus using search and filters |

## Project Structure

```
MessMate_Web/
│
├── config/
│   └── firebase.js
│
├── controllers/
│   └── controller.js
│
├── public/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── firebase-client.js
│   │   └── script.js
│   ├── index.html
│   ├── student.html
│   └── admin.html
│
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

## System Architecture

```
Student / Administrator
          |
          v
HTML, CSS and JavaScript
          |
          v
Node.js and Express.js
          |
          v
Firebase Cloud Firestore
```

Firebase Authentication manages user authentication, while the Open-Meteo API provides weather information on the homepage.

## Installation and Setup

### Prerequisites

- Node.js
- npm
- Git
- Firebase project
- Firebase service account credentials
- Internet connection

### Step 1: Clone the repository

```bash
git clone https://github.com/mghodake2121/MessMate_Web.git
```

### Step 2: Open the project directory

```bash
cd MessMate_Web
```

### Step 3: Install dependencies

```bash
npm ci
```

### Step 4: Configure Firebase

- Create or configure a Firebase project.
- Enable Email/Password Authentication.
- Configure Cloud Firestore Database.
- Update the Firebase web configuration in `public/js/firebase-client.js` if using a different Firebase project.
- Create a `secrets` folder in the project directory.
- Place the authorized Firebase service account JSON file inside the folder using the filename expected by `config/firebase.js`.

The Firebase service account credentials are not included in this repository for security reasons.

### Step 5: Start the server

```bash
node server.js
```

### Step 6: Open the application

```
http://localhost:3000/
```

## Security Features

- Firebase user authentication
- Token verification
- Role-based authorization
- Protected administrator operations
- Input validation
- Error and exception handling
- Private credentials excluded using `.gitignore`

## Concepts Implemented

- JavaScript functions
- Arrow functions
- Anonymous functions
- Callback functions
- Async and Await
- DOM manipulation
- Event handling
- Form validation
- REST APIs
- CRUD operations
- Cloud database connectivity
- Local file handling
- Exception handling
- Responsive web design

## Learning Outcomes

Through this project, I learned full-stack web development, frontend and backend integration, database connectivity, authentication, API integration, DOM manipulation, CRUD operations, local file handling, debugging and version control using Git and GitHub.

## Academic Information

- Course: Master of Computer Applications (MCA)
- Subject: Web Technology
- University: Somaiya Vidyavihar University
- Project Name: MessMate_Web
- Project Type: Full Stack Web Application

## Developed By

**Mahesh Ghodake**

GitHub: https://github.com/mghodake2121

## Conclusion

MessMate provides a simple and user-friendly platform for managing mess services. It improves communication between students and administrators through digital menu management and food feedback.

This project was developed for academic and educational purposes.