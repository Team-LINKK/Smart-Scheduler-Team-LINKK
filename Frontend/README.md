# Agenda Management System - Frontend

This is the frontend application for the Agenda Management System, built with React and Vite. It provides a modern, responsive user interface for managing meetings, schedules, and agenda items.

## About

The frontend is a single-page application (SPA) that communicates with the backend REST API. It's built using:

- **React 19.2.0** - A JavaScript library for building user interfaces
- **Vite 7.3.1** - Next-generation frontend build tool with lightning-fast HMR
- **Tailwind CSS 4.2.1** - Utility-first CSS framework for rapid UI development
- **ESLint** - Code quality and consistency tool

## Prerequisites

Before running the frontend application, ensure you have the following installed:

- **Node.js** version **20.19+** or **22.12+** (required by Vite 7.x)
- **npm** (comes with Node.js)

### Installing Node.js on Linux (Recommended: Using NVM)

**NVM (Node Version Manager)** is the recommended way to install Node.js on Linux as it allows you to:
- Easily switch between Node.js versions
- Install Node.js without requiring sudo privileges
- Manage multiple Node.js versions simultaneously

#### Install NVM

```bash
# Download and install NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Load NVM into your current shell session
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

# Verify NVM installation
nvm --version
```

#### Install Node.js using NVM

```bash
# Install Node.js version 22 (LTS recommended)
nvm install 22

# Set it as the default version
nvm use 22
nvm alias default 22

# Verify installation
node --version  # Should show v22.x.x
npm --version
```

#### Switching Node.js Versions (if needed)

```bash
# List installed versions
nvm ls

# List available versions
nvm ls-remote

# Switch to a specific version
nvm use 20
```

### Alternative: Installing Node.js without NVM (Linux)

If you prefer not to use NVM, you can download Node.js directly:

```bash
# Download Node.js 22 binary
cd /tmp
wget https://nodejs.org/dist/v22.11.0/node-v22.11.0-linux-x64.tar.xz
tar -xf node-v22.11.0-linux-x64.tar.xz

# Move to installation directory
sudo mv node-v22.11.0-linux-x64 /usr/local/nodejs

# Create symbolic links
sudo ln -sf /usr/local/nodejs/bin/node /usr/bin/node
sudo ln -sf /usr/local/nodejs/bin/npm /usr/bin/npm

# Verify installation
node --version
npm --version
```

### Installing Node.js on macOS

#### Option 1: Using NVM (Recommended)

NVM is also the recommended approach for macOS:

```bash
# Install NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# For zsh users (default shell on macOS), add to ~/.zshrc
# For bash users, add to ~/.bash_profile or ~/.bashrc
echo 'export NVM_DIR="$HOME/.nvm"' >> ~/.zshrc
echo '[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"' >> ~/.zshrc

# Reload shell configuration
source ~/.zshrc  # or source ~/.bash_profile

# Install Node.js
nvm install 22
nvm use 22
nvm alias default 22

# Verify installation
node --version
npm --version
```

#### Option 2: Using Homebrew

If you have Homebrew installed:

```bash
# Install Homebrew (if not already installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js
brew install node@22

# Link it (if needed)
brew link node@22

# Verify installation
node --version
npm --version
```

#### Option 3: Official Installer

1. Visit [nodejs.org](https://nodejs.org/)
2. Download the macOS Installer (.pkg) for version 22.x LTS
3. Run the installer and follow the prompts
4. Verify installation in Terminal:
   ```bash
   node --version
   npm --version
   ```

### Installing Node.js on Windows

#### Option 1: Using NVM for Windows (Recommended)

NVM for Windows allows version management similar to Unix systems:

1. **Download NVM for Windows:**
   - Visit [nvm-windows releases](https://github.com/coreybutler/nvm-windows/releases)
   - Download `nvm-setup.exe` from the latest release

2. **Install NVM:**
   - Run the installer
   - Follow the installation wizard
   - Restart your terminal/PowerShell

3. **Install Node.js:**
   ```powershell
   # Check NVM installation
   nvm version

   # Install Node.js 22
   nvm install 22

   # Use the installed version
   nvm use 22

   # Verify installation
   node --version
   npm --version
   ```

#### Option 2: Official Installer

1. **Download Node.js:**
   - Visit [nodejs.org](https://nodejs.org/)
   - Download the Windows Installer (.msi) for version 22.x LTS (64-bit)

2. **Run the Installer:**
   - Double-click the downloaded .msi file
   - Follow the installation wizard
   - Make sure "Add to PATH" is checked
   - Complete the installation

3. **Verify Installation:**
   Open Command Prompt or PowerShell:
   ```powershell
   node --version
   npm --version
   ```

#### Option 3: Using Chocolatey

If you have Chocolatey package manager:

```powershell
# Install Chocolatey (if not already installed)
# Run PowerShell as Administrator and execute:
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# Install Node.js
choco install nodejs-lts --version=22.11.0

# Verify installation
node --version
npm --version
```

#### Option 4: Using Winget (Windows Package Manager)

If you have Windows 11 or Windows 10 with winget:

```powershell
# Search for Node.js versions
winget search nodejs

# Install Node.js 22
winget install OpenJS.NodeJS.LTS

# Verify installation
node --version
npm --version
```

## Dependencies

The project uses the following main dependencies:

### Production Dependencies
- **react** (^19.2.0) - Core React library
- **react-dom** (^19.2.0) - React DOM renderer

### Development Dependencies
- **@vitejs/plugin-react** (^5.1.1) - Vite plugin for React with Fast Refresh
- **@tailwindcss/vite** (^4.2.1) - Tailwind CSS integration for Vite
- **tailwindcss** (^4.2.1) - Utility-first CSS framework
- **autoprefixer** (^10.4.27) - PostCSS plugin to parse CSS and add vendor prefixes
- **postcss** (^8.5.6) - Tool for transforming CSS with JavaScript
- **eslint** (^9.39.1) - Linting utility for JavaScript
- **eslint-plugin-react-hooks** (^7.0.1) - ESLint rules for React Hooks
- **eslint-plugin-react-refresh** (^0.4.24) - ESLint plugin for React Fast Refresh
- **vite** (^7.3.1) - Build tool and dev server

## Installation

1. **Navigate to the Frontend directory:**
   ```bash
   cd Frontend
   ```

2. **Install all dependencies:**
   ```bash
   npm install
   ```

   This will install all packages listed in `package.json`. If you encounter issues:
   
   ```bash
   # Clean install (removes node_modules and package-lock.json)
   rm -rf node_modules package-lock.json
   npm install
   ```

## Running the Application

### Development Mode

Start the development server with hot module replacement:

```bash
npm run dev
```

The application will be available at `http://localhost:5173` (default Vite port). The dev server features:
- ⚡️ Lightning-fast HMR (Hot Module Replacement)
- 🔥 Instant server start
- 🛠️ Rich features and optimizations

### Build for Production

Create an optimized production build:

```bash
npm run build
```

The build output will be in the `dist/` directory.

### Preview Production Build

Preview the production build locally:

```bash
npm run preview
```

### Linting

Run ESLint to check code quality:

```bash
npm run lint
```

## Available Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `dev` | `vite` | Start development server |
| `build` | `vite build` | Build for production |
| `preview` | `vite preview` | Preview production build |
| `lint` | `eslint .` | Run ESLint on project files |

## Troubleshooting

### Issue: "vite: not found" or similar errors
**Solution:** Dependencies not installed. Run `npm install`.

### Issue: "Node.js version too old" error
**Solution:** Vite 7.x requires Node.js 20.19+ or 22.12+. Upgrade using NVM:
```bash
nvm install 22
nvm use 22
```

### Issue: Native binding errors with Tailwind CSS
**Solution:** Clean reinstall:
```bash
rm -rf node_modules package-lock.json
npm install
```

### Issue: Port 5173 already in use
**Solution:** Either stop the process using that port or Vite will automatically use the next available port (5174, 5175, etc.).

## Project Structure

```
Frontend/
├── public/              # Static assets
├── src/                 # Source files
│   ├── assets/          # Images, fonts, etc.
│   ├── App.jsx          # Main App component
│   ├── App.css          # App styles
│   ├── main.jsx         # Application entry point
│   └── index.css        # Global styles
├── index.html           # HTML template
├── package.json         # Project dependencies and scripts
├── vite.config.js       # Vite configuration
├── eslint.config.js     # ESLint configuration
└── README.md            # This file
```

## Next Steps

- Ensure the backend server is running on `http://localhost:8080`
- Start the frontend development server: `npm run dev`
- Open `http://localhost:5173` in your browser
- Begin developing your agenda management interface!
