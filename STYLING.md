# 🎨 Mojito Styling Guide

This document outlines the beautiful design system implemented for Mojito using shadcn/ui components and Tailwind CSS.

## 🌟 What's Been Styled

### Color Scheme
- **Primary Colors**: Cyan (#22d3ee) and Blue (#3b82f6) gradients
- **Background**: Deep slate gradient (slate-950 → slate-900)
- **Accent Colors**: Vibrant cyan with glowing shadows
- **Status Colors**:
  - Success: Green (#10b981)
  - Warning: Yellow (#f59e0b)
  - Error: Red (#ef4444)
  - Info: Cyan (#22d3ee)

### UI Components Created

#### Core Components (`src/components/ui/`)
1. **Button** - Multiple variants with beautiful animations
   - `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`, `gradient`
   - Hover effects with scale animations
   - Shadow effects for depth

2. **Card** - Glassmorphic card design
   - Backdrop blur effect
   - Hover shadow animations
   - Organized card sections (Header, Content, Footer, Title, Description)

3. **Badge** - Status indicators
   - Multiple variants for different states
   - Animated pulse effects
   - Rounded pill design

4. **Input** - Form input fields
   - Focus ring animations
   - Glassmorphic background
   - Cyan focus color

5. **Separator** - Divider lines
   - Horizontal and vertical orientations
   - Subtle border styling

6. **Spinner** - Loading indicator
   - Smooth spin animation
   - Multiple sizes (sm, md, lg, xl)
   - Cyan color with glow effect

### Pages Enhanced

#### 1. Home Page (`/`)
- **Hero Section**:
  - Animated gradient background orbs
  - Floating logo animation
  - Gradient text effects
  - Fade-in animations on load
- **Features Grid**:
  - Card hover effects with lift animation
  - Icon glow effects
  - Staggered fade-in animations

#### 2. Terminal Index Page (`/terminal`)
- **Header Section**:
  - Large terminal icon with gradient background
  - Glassmorphic cards
- **Create Session Card**:
  - Gradient button with loading state
  - Live badge indicator
- **Features List**:
  - Animated checkmarks
  - Hover effects on each item

#### 3. Terminal Session Page (`/terminal/:sessionId`)
- **Header Bar**:
  - Connection status badge with pulsing indicator
  - Share button with copy feedback
  - Glassmorphic backdrop
- **Terminal Container**:
  - Custom terminal theme (dark with cyan accents)
  - Rounded corners with shadow
  - Enhanced terminal colors

#### 4. Navigation (Header & Sidebar)
- **Header**:
  - Sticky glassmorphic header
  - Smooth hover transitions
- **Sidebar**:
  - Slide-in animation
  - Backdrop blur overlay
  - Active route highlighting with gradients

### Terminal Enhancements

#### Terminal Component
- **Custom Color Scheme**:
  - Background: Deep black (#0a0a0f)
  - Foreground: Snow white (#e5e9f0)
  - Cursor: Cyan (#22d3ee) with glow
  - 16 vibrant ANSI colors
- **Typography**:
  - Increased letter spacing (0.5)
  - Optimized line height (1.2)
  - Smooth font rendering

#### Terminal Wrapper
- **Loading State**:
  - Spinning cyan loader with glow
  - Fade-in animation
- **Error State**:
  - Alert icon with red glow
  - Glassmorphic error card
- **Status Bar**:
  - Connection indicator with pulsing LED effect
  - Session ID badge
  - Smooth status transitions

## 🎭 Animations

### Keyframes Added
1. **fade-in** - Smooth opacity transition
2. **fade-in-up** - Fade in with upward motion
3. **float** - Gentle vertical floating
4. **gradient** - Animated gradient shifting
5. **scale-in** - Zoom in effect
6. **shimmer** - Subtle shine effect

### Animation Utilities
- `.animate-fade-in` with delay variants (delay-1, delay-2, delay-3)
- `.animate-fade-in-up` with staggered timing
- `.animate-float` for subtle motion
- `.animate-gradient` for color shifting

## 🎨 Custom Styles

### Scrollbars
- Custom webkit scrollbar styling
- Slate background with cyan hover state
- Rounded corners for modern look

### Text Selection
- Cyan highlight color with transparency
- White text for contrast

### Focus Rings
- Cyan ring color
- 2px thickness
- Offset for spacing

## 📱 Responsive Design
- Mobile-first approach
- Responsive grid layouts
- Flexible spacing and typography
- Touch-friendly interactive elements

## 🚀 Performance
- CSS-only animations (no JS)
- Hardware-accelerated transforms
- Optimized backdrop filters
- Efficient class utilities

## 🎯 Design Principles

1. **Glassmorphism**: Frosted glass effects with backdrop blur
2. **Depth**: Layered shadows and elevation
3. **Motion**: Subtle animations for better UX
4. **Glow Effects**: Neon-like accents for tech aesthetic
5. **Dark Theme**: Easy on the eyes with high contrast
6. **Consistency**: Unified design language across all pages

---

Built with ❤️ using shadcn/ui, Tailwind CSS, and TanStack Start
