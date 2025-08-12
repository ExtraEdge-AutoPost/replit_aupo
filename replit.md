# Overview

This is a comprehensive Instagram content management and automation platform built with React, Node.js/Express, and PostgreSQL. The application allows users to upload images/videos, generate AI-powered captions using Google's Gemini AI, schedule posts, and manage their Instagram content workflow. Key features include media processing with text overlays, video format conversion, collaborative caption generation, and Instagram API integration for automated posting.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: Combination of Zustand for global state and React Query for server state
- **UI Components**: Radix UI primitives with custom Tailwind CSS styling
- **Internationalization**: i18next with React integration for multi-language support (Korean/English)
- **Build Tool**: Vite with custom configuration for Replit deployment
- **Media Processing**: Client-side FFmpeg WebAssembly for video conversion and Canvas API for image manipulation

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Database ORM**: Drizzle ORM with PostgreSQL
- **File Upload**: Multer for multipart form handling
- **Image Processing**: Sharp library for image optimization and resizing
- **Authentication**: Custom JWT-like session management with user credentials
- **API Structure**: RESTful modular routing with separate router files for different domains

## Data Storage Solutions
- **Primary Database**: PostgreSQL via Neon serverless database
- **File Storage**: Local filesystem with `/uploads` directory for media files
- **Session Storage**: Browser sessionStorage for user authentication state
- **Cache**: localStorage for i18n translations and temporary data

## Authentication and Authorization
- **User Management**: Custom user registration/login system with password validation
- **Session Handling**: Server-side user validation with client-side session persistence
- **Instagram Integration**: OAuth flow with access token management for Instagram Business API
- **Account Linking**: Users can connect multiple Instagram business accounts with token refresh handling

## External Dependencies
- **AI Service**: Google Gemini AI API for caption generation, hashtag suggestions, and content analysis
- **Instagram API**: Instagram Basic Display and Instagram Graph API for post publishing and account management
- **Media Processing**: FFmpeg WebAssembly for client-side video conversion
- **Database**: Neon PostgreSQL serverless database
- **Deployment**: Replit hosting with custom Vite configuration for WebSocket HMR
- **UI Libraries**: Radix UI component primitives, Tailwind CSS, Framer Motion for animations
- **File Upload**: Multer with Sharp for server-side image processing and optimization